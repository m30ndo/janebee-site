import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import Stripe from "stripe";
import { adminClient } from "@/lib/supabase/server";
import { sendTemplate } from "@/lib/email-templates";
import { orderItemsBlock } from "@/lib/email-render";

/**
 * Stripe → orders. On a paid checkout (instant, or a delayed method once it clears):
 * record the order, mark originals "Sold — the story stays", take print stock down.
 * Events: checkout.session.completed, .async_payment_succeeded, .async_payment_failed, .expired.
 * Needs STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and SUPABASE_SECRET_KEY.
 */
export async function POST(request: NextRequest) {
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) return new NextResponse("Stripe not configured", { status: 500 });

  const stripe = new Stripe(key);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new NextResponse("Bad signature", { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const hold = session.metadata?.hold ?? null;

  switch (event.type) {
    case "checkout.session.expired":
      if (hold) await adminClient().rpc("set_hold_expiry", { p_hold: hold, p_until: new Date().toISOString() });
      return basketFromExpired(stripe, session);
    case "checkout.session.async_payment_failed":
      // e.g. a bank payment that bounced: let the work go back on sale
      if (hold) await adminClient().rpc("set_hold_expiry", { p_hold: hold, p_until: new Date().toISOString() });
      return NextResponse.json({ released: true });
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      break;
    default:
      return NextResponse.json({ ignored: event.type });
  }

  if (session.payment_status === "unpaid") {
    // delayed payment method: keep the work held until the bank confirms (async_payment_succeeded / _failed)
    if (hold) await adminClient().rpc("set_hold_expiry", { p_hold: hold, p_until: new Date(Date.now() + 14 * 864e5).toISOString() });
    return NextResponse.json({ waiting: true });
  }
  return fulfil(stripe, session, hold);
}

async function fulfil(stripe: Stripe, session: Stripe.Checkout.Session, hold: string | null) {
  const db = adminClient();
  const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 50 });
  const refs = JSON.parse(session.metadata?.refs ?? "[]") as [string, string, number][];
  const shipping =
    (session as unknown as { collected_information?: { shipping_details?: unknown } }).collected_information?.shipping_details ??
    (session as unknown as { shipping_details?: unknown }).shipping_details ??
    null;

  const { error } = await db.from("orders").insert({
    stripe_session_id: session.id,
    member_id: session.client_reference_id || null,
    email: session.customer_details?.email ?? session.customer_email,
    status: "paid",
    amount_pence: session.amount_total,
    items: lineItems.data.map((li) => ({ name: li.description, quantity: li.quantity ?? 1, amount_pence: li.amount_total })),
    shipping,
  });
  // 23505 = already recorded (Stripe retries are safe)
  if (error && error.code !== "23505") return new NextResponse(error.message, { status: 500 });
  if (error?.code === "23505") return NextResponse.json({ duplicate: true });

  // originals → sold, print stock down, hold released: one atomic step in the database
  const { data: conflicts } = await db.rpc("fulfil_order", { p_hold: hold, p_refs: refs });
  if ((conflicts as string[] | null)?.length) {
    // shouldn't happen with holds, but if it does Jane sees it in Studio → Orders and can refund
    await db.from("orders").update({ problem: `Needs attention: ${(conflicts as string[]).join("; ")}` }).eq("stripe_session_id", session.id);
  }

  // they bought: no "you left something" email
  const buyer = (session.customer_details?.email ?? session.customer_email ?? "").toLowerCase();
  if (session.client_reference_id) await db.from("baskets").update({ status: "recovered", items: [], updated_at: new Date().toISOString() }).eq("member_id", session.client_reference_id);
  if (buyer) await db.from("baskets").update({ status: "recovered" }).eq("email", buyer).in("status", ["open", "reminded"]);

  revalidateTag("gallery", { expire: 0 });

  // the buyer's confirmation (Studio → Automatic emails → Painting / print bought)
  if (buyer) {
    const gbp = (p: number | null | undefined) => new Intl.NumberFormat("en-GB", { style: "currency", currency: (session.currency ?? "gbp").toUpperCase() }).format((p ?? 0) / 100);
    const items = orderItemsBlock(lineItems.data.map((li) => ({ name: li.description ?? "Artwork", quantity: li.quantity ?? 1, amount: gbp(li.amount_total) })));
    await sendTemplate(
      "order",
      buyer,
      {
        first_name: session.customer_details?.name?.split(" ")[0] ?? "",
        order_number: `JB-${session.id.slice(-6).toUpperCase()}`,
        order_total: gbp(session.amount_total),
        shipping_address: formatAddress(shipping),
        order_items__text: items.text,
      },
      { order_items: items.html },
    );
  }
  return NextResponse.json({ ok: true });
}

function formatAddress(s: unknown): string {
  const sd = s as { name?: string | null; address?: Record<string, string | null> | null } | null;
  if (!sd?.address) return "Collected in person / digital";
  const a = sd.address;
  return [sd.name, a.line1, a.line2, a.city, a.state, a.postal_code, a.country === "GB" ? null : a.country].filter(Boolean).join("\n");
}

/**
 * Checkout left unpaid. Keep it for one reminder only if the buyer agreed to
 * updates in Stripe's checkout, or is a signed-in member (their basket is on
 * file already; this adds Stripe's one-click recovery link).
 */
async function basketFromExpired(stripe: Stripe, session: Stripe.Checkout.Session) {
  const email = (session.customer_details?.email ?? session.customer_email ?? "").toLowerCase();
  const recovery = session.after_expiration?.recovery?.url ?? null;
  const member = session.client_reference_id || null;
  const consented = session.consent?.promotions === "opt_in";
  if (!email || (!consented && !member)) return NextResponse.json({ skipped: "no consent" });

  const db = adminClient();
  if (member) {
    await db.from("baskets").update({ recovery_url: recovery, updated_at: new Date().toISOString() }).eq("member_id", member);
    return NextResponse.json({ ok: "member" });
  }
  const lines = await stripe.checkout.sessions.listLineItems(session.id, { limit: 20 });
  const items = lines.data.map((li) => ({ label: li.description, qty: li.quantity ?? 1, pricePence: li.price?.unit_amount ?? 0 }));
  await db.from("baskets").upsert(
    {
      stripe_session_id: session.id,
      email,
      first_name: session.customer_details?.name?.split(" ")[0] ?? null,
      items,
      total_pence: session.amount_subtotal ?? 0,
      recovery_url: recovery,
      status: "open",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_session_id" },
  );
  return NextResponse.json({ ok: "kept" });
}

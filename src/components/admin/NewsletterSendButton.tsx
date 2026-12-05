"use client";

/** Save + send to the chosen audience, after one last check with the real number of people. */
export function NewsletterSendButton({ counts }: { counts: Record<string, number> }) {
  return (
    <button
      name="send"
      value="1"
      onClick={(e) => {
        const form = e.currentTarget.form;
        const audience = (form?.elements.namedItem("audience") as RadioNodeList | null)?.value || "everyone";
        const n = counts[audience] ?? 0;
        if (n === 0) { e.preventDefault(); alert("Nobody on that list yet."); return; }
        if (!confirm(`Send this to ${n} ${n === 1 ? "person" : "people"} now? It can't be unsent.`)) e.preventDefault();
      }}
      className="rounded-full bg-honey px-8 py-3 font-medium text-black hover:bg-white"
    >
      Send now →
    </button>
  );
}

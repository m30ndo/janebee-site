import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPostForViewer, getPostsForViewer } from "@/lib/data";
import { PostView } from "@/components/views/JournalViews";
import { articleLd, getPublicPost, ldJson, pageMeta, snippet } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;
  const post = await getPublicPost(slug);
  // members-only (or not yet published) posts stay out of search
  if (!post) return { title: "Journal", robots: { index: false, follow: true } };
  return pageMeta({ path: `/journal/${slug}`, title: post.title, description: snippet(post.excerpt ?? post.body), image: post.cover, type: "article" });
}

async function PostLd({ slug }: { slug: string }) {
  const post = await getPublicPost(slug);
  return post ? <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(articleLd(post))} /> : null;
}

async function Post({ params }: { params: PageProps<"/journal/[slug]">["params"] }) {
  const slug = (await params).slug;
  const [post, more] = await Promise.all([getPostForViewer(slug), getPostsForViewer()]);
  if (!post) notFound();
  return <><PostLd slug={slug} /><PostView post={post} more={more} /></>;
}

export default function PostPage({ params }: PageProps<"/journal/[slug]">) {
  return (
    <div className="px-6 py-10 md:px-12 md:py-16">
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Post params={params} />
      </Suspense>
    </div>
  );
}

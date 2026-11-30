import type { Metadata } from "next";

import { PostPage, postMetadata } from "../../_post/post-page";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return postMetadata((await params).id);
}

export default async function Page({ params }: Props) {
  return <PostPage id={(await params).id} kind="project" />;
}

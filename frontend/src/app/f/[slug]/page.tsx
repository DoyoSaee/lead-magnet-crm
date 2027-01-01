import type { Metadata } from "next";
import { getFromBackend } from "@/lib/backend";
import { formatDay } from "@/lib/format";
import { PublicForm } from "./public-form";

type Props = PageProps<"/f/[slug]">;

const getForm = (slug: string) =>
  getFromBackend<{
    pageId: string;
    title: string;
    closed: boolean;
    /** 아직 모집 전이면 시작일(YYYY-MM-DD) */
    opensOn: string | null;
  }>(`/public/forms/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title } = await getForm((await params).slug);
  return { title, description: null };
}

export default async function PublicFormPage({ params }: Props) {
  const { slug } = await params;
  const { pageId, title, closed, opensOn } = await getForm(slug);
  if (closed || opensOn) {
    return (
      <main className="grid min-h-dvh place-content-center gap-2 p-6 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {opensOn && !closed ? `${formatDay(opensOn)}부터 신청할 수 있어요` : "모집이 끝났어요"}
        </h1>
        <p className="text-muted-foreground">{title}</p>
      </main>
    );
  }
  return <PublicForm key={pageId} slug={slug} pageId={pageId} />;
}

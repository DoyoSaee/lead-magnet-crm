import { getFromBackend, requestBackend } from "@/lib/backend";
import type { HtmlFile, HtmlFilePage } from "@/lib/html-file";
import { FlowHeader } from "../flow-header";
import { PageStep } from "../page-step";

export default async function NewCampaignPage({ searchParams }: PageProps<"/admin/campaigns/new">) {
  const { htmlFileId } = await searchParams;
  const { items: files } = await getFromBackend<HtmlFilePage>("/html-files");
  // 보관함에 있는 페이지만 미리 고른다. 없어졌으면 다시 고르게 한다.
  const response =
    typeof htmlFileId === "string" &&
    (await requestBackend(`/html-files/${encodeURIComponent(htmlFileId)}`));
  const initialFile = response && response.ok ? ((await response.json()) as HtmlFile) : null;

  return (
    <div className="mx-auto max-w-132">
      <FlowHeader step="page" />
      <PageStep files={files} initialFile={initialFile} />
    </div>
  );
}

import { getFromBackend, requestBackend } from "@/lib/backend";
import type { HtmlFile, HtmlFileListItem } from "@/lib/html-file";
import { FlowHeader } from "../flow-header";
import { PageStep } from "../page-step";

export default async function NewCampaignPage({ searchParams }: PageProps<"/admin/campaigns/new">) {
  const { htmlFileId } = await searchParams;
  const files = await getFromBackend<HtmlFileListItem[]>("/html-files");
  // 보관함에 있는 페이지만 미리 고른다. 없어졌으면 다시 고르게 한다.
  const known = files.find((file) => file.id === htmlFileId);
  const response = known && (await requestBackend(`/html-files/${known.id}`));
  const initialFile = response?.ok ? ((await response.json()) as HtmlFile) : null;

  return (
    <div className="mx-auto max-w-132">
      <FlowHeader step="page" />
      <PageStep files={files} initialFile={initialFile} />
    </div>
  );
}

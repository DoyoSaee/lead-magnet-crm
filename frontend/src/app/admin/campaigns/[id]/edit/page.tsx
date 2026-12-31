import { BackLink } from "@/components/back-link";
import { getFromBackend } from "@/lib/backend";
import type { Campaign } from "@/lib/campaign";
import { MAX_PASTED_HTML } from "@/lib/edit-request";
import { EditForm } from "./edit-form";

/** 공개하기 전에도, 공개한 뒤에도 같은 화면에서 고친다. */
export default async function EditPage({ params }: PageProps<"/admin/campaigns/[id]/edit">) {
  const { id } = await params;
  const campaign = await getFromBackend<Campaign>(`/campaigns/${id}`);
  const { content } = await getFromBackend<{ content: string }>(
    `/html-files/${campaign.htmlFile.id}/content`,
  );
  return (
    <div className="mx-auto max-w-132">
      <BackLink href={`/admin/campaigns/${id}`}>돌아가기</BackLink>
      <EditForm campaign={campaign} html={content.length > MAX_PASTED_HTML ? null : content} />
    </div>
  );
}

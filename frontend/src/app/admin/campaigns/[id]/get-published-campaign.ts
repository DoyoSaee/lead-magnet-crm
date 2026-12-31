import "server-only";
import { redirect } from "next/navigation";
import { getFromBackend } from "@/lib/backend";
import type { Campaign } from "@/lib/campaign";

/** 배포한 캠페인만 돌려준다. 작성 중이면 작성 화면으로 보낸다. */
export async function getPublishedCampaign(id: string): Promise<Campaign> {
  const campaign = await getFromBackend<Campaign>(`/campaigns/${id}`);
  if (!campaign.publishedAt) redirect(`/admin/campaigns/${id}`);
  return campaign;
}

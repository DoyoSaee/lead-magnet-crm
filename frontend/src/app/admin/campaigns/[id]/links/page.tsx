import { Check } from "lucide-react";
import { CampaignHeader } from "../campaign-header";
import { ChannelLinks } from "../channel-links";
import { getPublishedCampaign } from "../get-published-campaign";

export default async function LinksPage({
  params,
  searchParams,
}: PageProps<"/admin/campaigns/[id]/links">) {
  const campaign = await getPublishedCampaign((await params).id);
  const justPublished = (await searchParams).published === "1";
  return (
    <>
      <CampaignHeader campaign={campaign} tab="links" />
      {justPublished && (
        <p
          role="status"
          className="mt-6 flex max-w-2xl items-center gap-2 rounded-2xl bg-secondary p-4 font-bold"
        >
          <Check className="size-5 text-primary" aria-hidden />
          신청 페이지를 공개했어요. 이제 링크를 올려 보세요!
        </p>
      )}
      <ChannelLinks links={campaign.links} pageName={campaign.htmlFile.name} />
    </>
  );
}

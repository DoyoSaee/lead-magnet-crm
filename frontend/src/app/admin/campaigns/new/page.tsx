import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import type { HtmlFileSummary } from "@/lib/html-file";
import { cn } from "@/lib/utils";
import { BasicsForm } from "../basics-form";

export default async function NewCampaignPage() {
  const files = await getFromBackend<HtmlFileSummary[]>("/html-files");
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">캠페인 만들기</h1>
      <div className="mt-6">
        {files.length > 0 ? (
          <BasicsForm files={files} />
        ) : (
          <div className="grid gap-4">
            <p className="text-sm text-muted-foreground">
              캠페인을 만들려면 먼저 신청 페이지를 올려야 해요.
            </p>
            <Link href="/admin/html/new" className={cn(buttonVariants(), "h-11 w-full sm:w-fit")}>
              신청 페이지 올리러 가기
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

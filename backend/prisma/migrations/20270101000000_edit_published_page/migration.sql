-- AlterTable
ALTER TABLE "forms" ADD COLUMN     "page_changed_at" TIMESTAMPTZ(3);

-- 지금까지의 방문은 모두 캠페인의 현재 페이지를 봤다.
ALTER TABLE "visits" ADD COLUMN     "html_file_id" UUID;
UPDATE "visits" v
SET "html_file_id" = f."html_file_id"
FROM "channel_links" l
JOIN "forms" f ON f."campaign_id" = l."campaign_id"
WHERE l."id" = v."channel_link_id";
ALTER TABLE "visits" ALTER COLUMN "html_file_id" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_html_file_id_fkey" FOREIGN KEY ("html_file_id") REFERENCES "html_files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

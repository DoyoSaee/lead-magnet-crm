-- AlterTable
ALTER TABLE "forms" ADD COLUMN     "deadline" DATE;

-- 지금까지는 마감일도 closed_at에 그날 밤 12시로 저장했다.
UPDATE "forms"
SET "deadline" = ("closed_at" AT TIME ZONE 'Asia/Seoul')::date - 1,
    "closed_at" = NULL
WHERE ("closed_at" AT TIME ZONE 'Asia/Seoul')::time = '00:00:00';

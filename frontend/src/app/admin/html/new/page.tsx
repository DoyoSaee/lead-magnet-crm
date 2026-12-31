import { CopyPrompt } from "@/components/copy-prompt";
import { CREATE_PROMPT } from "@/lib/html-file";
import { UploadForm } from "./upload-form";

export default function NewHtmlPage() {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">HTML 등록</h1>
      <section className="mt-6 grid gap-3">
        <h2 className="text-lg font-bold">1. AI로 신청 페이지 만들기</h2>
        <p className="text-sm text-muted-foreground">
          요청문을 복사해 ChatGPT나 Claude 같은 AI에 붙여 넣고, [ ] 안을 바꿔 주세요. 이미 HTML이
          있으면 바로 2번으로 가세요.
        </p>
        <CopyPrompt text={CREATE_PROMPT} />
        <p className="text-sm text-muted-foreground">
          AI가 쓴 개인정보 동의 문구는 수집 항목과 보관 기간이 맞는지 직접 확인해 주세요.
        </p>
      </section>
      <section className="mt-8 grid gap-3">
        <h2 className="text-lg font-bold">2. 만든 HTML 파일 올리기</h2>
        <UploadForm />
      </section>
    </>
  );
}

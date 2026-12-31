export type HtmlField = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options?: { value: string; label: string }[];
  suggestion: "NAME" | "PHONE" | "EMAIL" | null;
};

export type HtmlIssue = { code: string; message: string; fix: string };

export type HtmlFileSummary = { id: string; name: string; createdAt: string };

export type HtmlFileListItem = HtmlFileSummary & { warningCount: number };

export type HtmlFile = HtmlFileSummary & {
  fields: HtmlField[];
  warnings: HtmlIssue[];
};

export const TARGET_LABELS = { NAME: "이름", PHONE: "연락처", EMAIL: "이메일" };

export const CREATE_PROMPT = `아래 내용으로 신청 페이지를 HTML 파일 하나로 만들어줘.

- 주제: [예: 4주 다이어트 식단표 무료 배포]
- 받을 정보: [예: 이름, 휴대폰 번호, 목표 체중]

꼭 지켜줘:
- 스마트폰 화면(가로 360px)에서 가로 스크롤 없이 보기 좋게 만들기
- <form>은 하나만 쓰고, 입력칸과 <button type="submit"> 신청 버튼을 그 안에 넣기
- 입력칸마다 <label>과 name을 붙이고, 휴대폰 번호는 한 칸으로 받기
- 개인정보 수집·이용 동의 문구와 필수 체크박스 넣기
- CSS와 JavaScript는 모두 HTML 파일 안에 넣기
- 이미지는 https:// 주소만 쓰기
- 입력값을 다른 곳으로 보내거나 저장하는 코드는 넣지 않기
- 파일 첨부와 비밀번호 입력칸은 넣지 않기`;

export const buildFixPrompt = (issues: HtmlIssue[]) =>
  `이 신청 페이지 HTML에서 아래 내용만 고쳐줘.

${issues.map((issue) => `- ${issue.fix}`).join("\n")}

나머지 디자인과 내용은 그대로 두고, 고친 HTML 파일 전체를 다시 줘.`;

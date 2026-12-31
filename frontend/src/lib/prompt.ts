import type { HtmlIssue } from "./html-file";

export const FIELD_CHOICES = ["이름", "휴대폰 번호", "이메일"];
export const MOOD_CHOICES = ["귀여운", "깔끔한", "고급스러운", "활기찬"];

export type Art = "draw" | "photo" | "none";

export type PromptAnswers = {
  topic: string;
  fields: string[];
  extraFields: string;
  mood: string;
  art: Art;
  /** 그릴 것이나 사진 주소 */
  artDetail: string;
  purpose: string;
  retention: string;
};

export const INITIAL_ANSWERS: PromptAnswers = {
  topic: "",
  fields: ["이름", "휴대폰 번호"],
  extraFields: "",
  mood: "깔끔한",
  art: "draw",
  artDetail: "",
  purpose: "",
  retention: "",
};

/** AI별 예시를 만들 때 쓴 답 */
export const EXAMPLE_ANSWERS: PromptAnswers = {
  topic: "딸기 홈카페 레시피북 무료 나눔",
  fields: ["이름", "이메일"],
  extraFields: "좋아하는 음료(딸기라테, 딸기에이드, 딸기스무디 중 선택)",
  mood: "귀여운",
  art: "draw",
  artDetail: "딸기 음료가 담긴 유리컵과 딸기",
  purpose: "신청 확인과 레시피북 이메일 발송",
  retention: "신청일부터 3개월",
};

/** 연락처나 이메일이 없으면 배포할 수 없다. */
export const hasContact = ({ fields }: PromptAnswers) =>
  fields.includes("휴대폰 번호") || fields.includes("이메일");

function describeArt({ art, artDetail }: PromptAnswers): string {
  const detail = artDetail.trim();
  if (art === "none") return "넣지 않기";
  if (art === "photo") {
    return detail
      ? `이 주소의 사진을 맨 위에 넣기 ${detail}`
      : "사진 자리를 만들지 말고 색과 글자로만 꾸미기";
  }
  return `맨 위에 SVG 코드로 직접 그려 넣기 (그릴 것: ${detail || "주제에 어울리는 그림"})`;
}

/** 운영자의 답에 앱이 필요로 하는 조건을 붙여 AI 요청문을 만든다. */
export function buildCreatePrompt(answers: PromptAnswers): string {
  const extra = answers.extraFields.trim();
  const fields = [...answers.fields, ...(extra ? [extra] : [])].join(", ");
  const askFirst = "정하지 않았으니 만들기 전에 나에게 물어봐줘";
  const phoneRule = answers.fields.includes("휴대폰 번호")
    ? "\n- 휴대폰 번호는 나누지 말고 한 칸으로 받기"
    : "";

  return `신청 페이지를 HTML 파일 하나로 만들어줘.

[내용]
- 나눠주는 것: ${answers.topic.trim() || "(무엇을 나눠주는지 적어 주세요)"}
- 받을 정보: ${fields}
- 분위기: ${answers.mood} 느낌
- 그림: ${describeArt(answers)}
- 받은 정보를 쓰는 목적: ${answers.purpose.trim() || askFirst}
- 받은 정보를 보관하는 기간: ${answers.retention.trim() || askFirst}

[첨부한 자료가 있으면]
- 글, 로고, 브랜드 색은 그대로 활용해줘.
- 다른 페이지 캡처는 분위기만 참고하고 글이나 그림을 베끼지 마.
- 첨부한 이미지는 파일 이름만 적으면 보이지 않아. HTML 안에 데이터로 넣고, 넣을 수 없으면 빼고 알려줘.

[꼭 지켜줘]
- 스마트폰 화면(가로 360px)을 먼저 맞추고, 가로 스크롤이 없게 만들기
- <form>은 하나만 쓰고, 입력칸과 <button type="submit"> 신청 버튼을 그 안에 넣기
- 입력칸마다 <label>과 name을 붙이기${phoneRule}
- 신청 버튼 위에 개인정보 수집·이용 동의 문구와 필수 체크박스 넣기. 문구에는 받는 정보, 쓰는 목적, 보관 기간 적기
- CSS와 JavaScript는 모두 HTML 파일 안에 넣기
- 이미지는 https:// 주소나 HTML 안에 넣은 그림만 쓰기
- 신청을 저장하거나 보내는 코드, 신청 완료 화면은 만들지 않기. 내가 쓰는 신청 관리 앱이 처리해
- 파일 첨부와 비밀번호 입력칸은 넣지 않기
- 내가 말하지 않은 후기, 숫자, 혜택은 지어내지 않기`;
}

export const buildFixPrompt = (issues: HtmlIssue[]) =>
  `이 신청 페이지 HTML에서 아래 내용만 고쳐줘.

${issues.map((issue) => `- ${issue.fix}`).join("\n")}

나머지 디자인과 내용은 그대로 두고, 고친 HTML 파일 전체를 다시 줘.`;

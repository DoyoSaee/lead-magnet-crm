import type { HtmlIssue } from "./html-file";
import { longDay, type Period, periodTags, periodText } from "./period";

/** 요청문에서 운영자가 채우는 빈칸. 화면과 복사할 글이 같은 순서를 쓴다. */
export const BLANKS = [
  { key: "topic", label: "나눠주는 것", placeholder: "예: 딸기 홈카페 레시피북 무료 나눔" },
  { key: "fields", label: "받을 정보", placeholder: "예: 이름, 휴대폰 번호" },
  { key: "mood", label: "분위기", placeholder: "예: 귀여운 느낌" },
  { key: "art", label: "맨 위 그림", placeholder: "예: 딸기 음료가 담긴 유리컵" },
] as const;

export type PromptAnswers = Record<(typeof BLANKS)[number]["key"] | keyof Period, string>;

export const INITIAL_ANSWERS: PromptAnswers = {
  topic: "",
  fields: "이름, 휴대폰 번호",
  mood: "깔끔한 느낌",
  art: "주제에 어울리는 그림",
  startDate: "",
  deadline: "",
};

export const PROMPT_START = `신청 페이지를 HTML 파일 하나로 만들어줘.

[내용]`;

export const PROMPT_END = `[그림]
- 그림은 SVG 코드로 직접 그려줘. 사진 주소를 적었으면 그 사진을 쓰고, "없음"이라고 적었으면 넣지 마.

[첨부한 자료가 있으면]
- 글, 로고, 브랜드 색은 그대로 활용해줘.
- 다른 페이지 캡처는 분위기만 참고하고 글이나 그림을 베끼지 마.
- 첨부한 이미지는 파일 이름만 적으면 보이지 않아. HTML 안에 데이터로 넣고, 넣을 수 없으면 빼고 알려줘.

[꼭 지켜줘]
- 스마트폰 화면(가로 360px)을 먼저 맞추고, 가로 스크롤이 없게 만들기
- <form>은 하나만 쓰고, 입력칸과 <button type="submit"> 신청 버튼을 그 안에 넣기
- 입력칸마다 <label>과 name을 붙이기
- 휴대폰 번호나 이메일 중 하나는 꼭 받기. 받을 정보에 둘 다 없으면 만들기 전에 나에게 물어보기
- 휴대폰 번호를 받는다면 나누지 말고 한 칸으로 받기
- 신청 버튼 위에 개인정보 수집·이용 동의 문구와 필수 체크박스 넣기. 문구에는 받는 정보, 쓰는 목적(신청 확인과 자료 전달), 보관 기간(목적을 이룰 때까지) 적기
- CSS와 JavaScript는 모두 HTML 파일 안에 넣기
- 이미지는 https:// 주소나 HTML 안에 넣은 그림만 쓰기
- 신청을 저장하거나 보내는 코드, 신청 완료 화면은 만들지 않기. 내가 쓰는 신청 관리 앱이 처리해
- 파일 첨부와 비밀번호 입력칸은 넣지 않기
- 내가 말하지 않은 후기, 숫자, 혜택은 지어내지 않기`;

/** 모집 기간은 페이지에 보여주면서, 앱이 읽을 수 있게 head에도 적게 한다. */
function periodLine(period: Period): string {
  const tags = periodTags(period);
  if (!tags) return "- 모집 기간: 없음. 기간이나 마감일을 지어내지 마";
  return `- 모집 기간: ${periodText(period, longDay)}. 페이지에 잘 보이게 적고, <head>에 ${tags}도 그대로 넣기`;
}

/** 비운 칸은 AI가 먼저 물어보게 해서 언제든 복사할 수 있다. */
export function buildCreatePrompt(answers: PromptAnswers): string {
  const lines = BLANKS.map(({ key, label }) => {
    const answer = answers[key].trim().replace(/\s+/g, " ");
    return `- ${label}: ${answer || "정하지 않았으니 만들기 전에 나에게 물어봐줘"}`;
  });
  lines.push(
    periodLine({ startDate: answers.startDate || null, deadline: answers.deadline || null }),
  );
  return `${PROMPT_START}\n${lines.join("\n")}\n\n${PROMPT_END}`;
}

export const buildFixPrompt = (issues: HtmlIssue[]) =>
  `이 신청 페이지 HTML에서 아래 내용만 고쳐줘.

${issues.map((issue) => `- ${issue.fix}`).join("\n")}

나머지 디자인과 내용은 그대로 두고, 고친 HTML 파일 전체를 다시 줘.`;

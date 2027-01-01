import { type HtmlFile, type HtmlField, isRequiredCheck } from "./html-file";
import { longDay, type Period, periodTags, periodText, samePeriod } from "./period";

export type Answer = "TEXT" | "DATE" | "ONE" | "MANY";

export type EditRequest =
  | { kind: "ADD"; label: string; answer: Answer; choices: string[]; required: boolean }
  | { kind: "REMOVE"; key: string }
  | { kind: "STYLE"; text: string };

type Page = Pick<HtmlFile, "fields" | keyof Period>;

/** 이보다 긴 HTML은 글로 붙여 넣기 어려워서 파일을 첨부하게 한다. */
export const MAX_PASTED_HTML = 60_000;

const TYPES: Record<Answer, string[]> = {
  TEXT: ["text", "textarea", "number", "search", "tel", "email", "url"],
  DATE: ["date"],
  ONE: ["radio", "select"],
  MANY: ["checkbox", "select-multiple"],
};

const same = (a: string, b: string) => a.replace(/\s/g, "") === b.replace(/\s/g, "");

const isPicking = (answer: Answer) => answer === "ONE" || answer === "MANY";

const sameTexts = (a: string[], b: string[]) =>
  a.length === b.length && a.every((text, i) => same(text, b[i]));

const labelsOf = (field: HtmlField) => (field.options ?? []).map(({ label }) => label);

/** 신청자에게 받는 질문. 필수 동의는 질문이 아니다. */
export const questionsOf = (page: Page) => page.fields.filter((field) => !isRequiredCheck(field));

/** 바꿀 것, 그대로 둘 것, 지금 HTML을 한 글에 담는다. 새 대화나 다른 AI에 붙여도 된다. */
export function buildEditPrompt({
  page,
  requests,
  period,
  html,
}: {
  page: Page;
  requests: EditRequest[];
  /** 앱에서 정한 모집 기간. 페이지와 다르면 함께 고친다. */
  period: Period;
  /** 너무 길어서 넣지 못하면 null */
  html: string | null;
}): string {
  const removed = removedKeys(requests);
  const kept = questionsOf(page).filter(({ key }) => !removed.has(key));
  const checks = page.fields.filter(isRequiredCheck);
  const newKey = keyMaker(page.fields);
  const keepsPeriod = samePeriod(page, period);
  const tags = periodTags(period);
  return `아래 신청 페이지 HTML을 고쳐줘.

[고칠 것]
${[
  ...requests.flatMap((request) => changesOf(page, request, newKey)),
  ...(keepsPeriod ? [] : [periodChange(period)]),
].join("\n")}

[그대로 둘 것]
- 아래 입력칸의 name과 질문 글자
${kept.map(({ key, label }) => `  - ${label}: name="${key}"`).join("\n")}
- 개인정보 동의 문구와 필수 체크박스${checks.length ? `(${checks.map(({ key }) => `name="${key}"`).join(", ")})` : ""}. 받는 정보가 바뀌면 문구의 "받는 정보"만 맞춰줘
${keepsPeriod && tags ? `- 모집 기간과 ${tags}\n` : ""}- ${
    requests.some(({ kind }) => kind === "STYLE")
      ? "위에서 말하지 않은 글과 디자인"
      : "나머지 글과 디자인"
  }

[결과]
- 고친 부분만 보여주지 말고 HTML 파일 전체를 하나로 줘
- 신청을 저장하거나 보내는 코드와 신청 완료 화면은 넣지 마
- 주기 전에 [고칠 것]과 [그대로 둘 것]을 하나씩 확인해줘

[지금 HTML]
${html ?? "함께 첨부한 HTML 파일을 봐줘."}`;
}

const removedKeys = (requests: EditRequest[]) =>
  new Set(requests.flatMap((request) => (request.kind === "REMOVE" ? [request.key] : [])));

function changesOf(page: Page, request: EditRequest, newKey: () => string): string[] {
  if (request.kind === "STYLE") return [`- ${request.text.trim()}`];
  if (request.kind === "REMOVE") {
    const label = page.fields.find(({ key }) => key === request.key)?.label;
    return [`- "${label}" 질문(name="${request.key}")을 설명까지 없애줘`];
  }
  const label = request.label.trim();
  return [
    `- 질문 추가: "${label}"`,
    `  - 입력칸: ${inputOf(request, newKey())}`,
    "  - 위치: 마지막 질문 다음, 개인정보 동의 앞",
    "  - 모양: 다른 질문과 똑같이. 질문 글자는 그대로 쓰고 입력칸과 <label>로 이어줘",
    `  - ${request.required ? "꼭 답해야 하는 질문" : "답하지 않아도 되는 질문"}`,
    `- 개인정보 동의 문구의 "받는 정보"에 "${label}" 추가`,
  ];
}

function inputOf({ answer, choices, required }: EditRequest & { kind: "ADD" }, key: string) {
  const end = `name="${key}"${required ? " required" : ""}>`;
  if (answer === "TEXT") return `<input type="text" ${end}`;
  if (answer === "DATE") return `<input type="date" ${end}`;
  const type = answer === "ONE" ? "radio" : "checkbox";
  return `<input type="${type}" value="선택지 글자" ${end} 선택지는 ${choices.join(" / ")}`;
}

/** 부를 때마다 이미 있는 칸과 겹치지 않는 이름을 하나씩 준다. */
function keyMaker(fields: HtmlField[]) {
  let n = 0;
  return () => {
    do n += 1;
    while (fields.some(({ key }) => key === `question_${n}`));
    return `question_${n}`;
  };
}

function periodChange(period: Period): string {
  const tags = periodTags(period);
  const names = '<meta name="start-date">와 <meta name="deadline">';
  if (!tags) return `- 모집 기간을 알리는 글과 ${names}을 없애줘`;
  return `- 모집 기간을 "${periodText(period, longDay)}"로 바꿔줘. 페이지에 보이는 날짜를 모두 바꾸고, <head>의 ${names}은 지운 다음 ${tags}만 넣어줘`;
}

export type Check = { ok: boolean; text: string };

/** AI가 준 새 페이지가 부탁한 대로인지, 나머지 질문이 그대로인지 확인한다. */
export function checkEdit(before: Page, after: Page, requests: EditRequest[]): Check[] {
  const known = new Set(before.fields.map(({ key }) => key));
  const removed = removedKeys(requests);
  const checks = requests.flatMap((request): Check[] => {
    // 글과 디자인은 부탁한 대로 됐는지 앱이 판단할 수 없다.
    if (request.kind === "STYLE") return [];
    if (request.kind === "REMOVE") {
      const label = before.fields.find(({ key }) => key === request.key)?.label;
      return after.fields.some(({ key }) => key === request.key)
        ? [{ ok: false, text: `'${label}' 질문이 아직 있어요` }]
        : [{ ok: true, text: `'${label}' 질문을 뺐어요` }];
    }
    const label = request.label.trim();
    const added = after.fields.find((f) => !known.has(f.key) && same(f.label, label));
    if (!added) return [{ ok: false, text: `'${label}' 질문이 추가되지 않았어요` }];
    const different = !TYPES[request.answer].includes(added.type)
      ? "답하는 방법이"
      : added.required !== request.required
        ? "필수 여부가"
        : isPicking(request.answer) && !sameTexts(labelsOf(added), request.choices)
          ? "선택지가"
          : null;
    return different
      ? [{ ok: false, text: `'${label}' 질문의 ${different} 부탁한 것과 달라요` }]
      : [{ ok: true, text: `'${label}' 질문이 추가됐어요` }];
  });

  const kept = questionsOf(before).filter(({ key }) => !removed.has(key));
  const broken = kept.flatMap((old): Check[] => {
    const now = after.fields.find(({ key }) => key === old.key);
    if (!now) return [{ ok: false, text: `'${old.label}' 질문이 없어졌어요` }];
    if (!same(now.label, old.label)) {
      return [{ ok: false, text: `'${old.label}' 질문이 '${now.label}' 질문으로 바뀌었어요` }];
    }
    const changed =
      now.type !== old.type
        ? "답하는 방법이"
        : now.required !== old.required
          ? "필수 여부가"
          : !sameTexts(labelsOf(now), labelsOf(old))
            ? "선택지가"
            : null;
    return changed ? [{ ok: false, text: `'${old.label}' 질문의 ${changed} 바뀌었어요` }] : [];
  });
  checks.push(
    ...(broken.length
      ? broken
      : [{ ok: true, text: `원래 있던 질문 ${kept.length}개가 그대로예요` }]),
  );
  for (const { key, label } of before.fields.filter(isRequiredCheck)) {
    if (!after.fields.some((field) => field.key === key && isRequiredCheck(field))) {
      checks.push({ ok: false, text: `'${label}' 체크가 없어졌어요` });
    }
  }
  return checks;
}

/** 잘못된 것만 짚어서 처음 부탁과 함께 다시 보낸다. */
export const buildRetryPrompt = (checks: Check[], original: string) =>
  `방금 준 HTML에서 아래가 부탁과 달라.

${checks
  .filter(({ ok }) => !ok)
  .map(({ text }) => `- ${text}`)
  .join("\n")}

처음 HTML에서 다시 시작해서 부탁한 대로 고쳐줘. 처음 부탁은 이거야.

${original}`;

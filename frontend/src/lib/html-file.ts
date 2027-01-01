export type HtmlField = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options?: { value: string; label: string }[];
  suggestion: "NAME" | "PHONE" | "EMAIL" | null;
};

/** 체크해야만 신청할 수 있는 동의 칸. 신청한 사람은 모두 체크해서 저장할 내용이 없다. */
export const isRequiredCheck = (field: HtmlField) =>
  field.type === "checkbox" && field.required && !field.options;

export type HtmlIssue = { code: string; message: string; fix: string };

export type HtmlFileSummary = { id: string; name: string; createdAt: string };

export type HtmlFileListItem = HtmlFileSummary & {
  warningCount: number;
  /** 캠페인에서 쓰고 있거나 신청자가 봐서 지울 수 없다. */
  inUse: boolean;
};

export type HtmlFilePage = {
  total: number;
  page: number;
  pageSize: number;
  items: HtmlFileListItem[];
};

export type HtmlFile = HtmlFileSummary & {
  fields: HtmlField[];
  warnings: HtmlIssue[];
  /** 페이지에 적힌 모집 시작일(YYYY-MM-DD) */
  startDate: string | null;
  /** 페이지에 적힌 모집 마감일(YYYY-MM-DD) */
  deadline: string | null;
};

export const TARGET_LABELS = { NAME: "이름", PHONE: "연락처", EMAIL: "이메일" };

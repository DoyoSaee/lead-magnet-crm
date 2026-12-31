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

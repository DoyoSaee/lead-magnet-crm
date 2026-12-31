import type { HtmlFile } from "./html-file";

export type Target = "NAME" | "PHONE" | "EMAIL" | "EXTRA";
export type DedupField = "PHONE" | "EMAIL";
export type FieldMapping = { key: string; target: Target };
export type Channel = "INSTAGRAM" | "X" | "YOUTUBE" | "THREADS";

export type CampaignSummary = {
  id: string;
  name: string;
  publishedAt: string | null;
  createdAt: string;
};

export type Campaign = CampaignSummary & {
  htmlFile: HtmlFile;
  mapping: FieldMapping[];
  dedupField: DedupField | null;
  testedAt: string | null;
  links: { channel: Channel; url: string }[];
};

export type SubmittedValues = Record<string, string[]>;

export type TestResult = {
  name: string | null;
  phone: string | null;
  email: string | null;
  extra: Record<string, string | string[]>;
};

export const CHANNELS: Record<Channel, { label: string; guide: string }> = {
  INSTAGRAM: { label: "인스타그램", guide: "프로필의 링크나 스토리 링크 스티커에 넣어 주세요." },
  X: { label: "X", guide: "게시물이나 프로필의 웹사이트에 넣어 주세요." },
  YOUTUBE: { label: "유튜브", guide: "영상 설명란이나 채널 링크에 넣어 주세요." },
  THREADS: { label: "스레드", guide: "게시물이나 프로필의 링크에 넣어 주세요." },
};

export type Metrics = {
  visits: number;
  visitors: number;
  submissions: number;
  convertedVisitors: number;
  conversionRate: number | null;
};

export type CampaignStats = {
  total: Metrics;
  channels: (Metrics & { channel: Channel })[];
};

export type Submission = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  extra: { label: string; values: string[] }[];
  channel: Channel;
  createdAt: string;
};

export type SubmissionPage = {
  items: Submission[];
  total: number;
  page: number;
  pageSize: number;
};

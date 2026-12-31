import type { HtmlFile } from "./html-file";

export type Target = "NAME" | "PHONE" | "EMAIL" | "EXTRA";
export type DedupField = "PHONE" | "EMAIL";
export type FieldMapping = { key: string; target: Target };
export type Channel = "INSTAGRAM" | "X" | "YOUTUBE" | "THREADS";

export type CampaignSummary = {
  id: string;
  name: string;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
};

export type Status = "draft" | "published" | "closed";

export const statusOf = ({ publishedAt, closedAt }: CampaignSummary): Status =>
  !publishedAt ? "draft" : closedAt ? "closed" : "published";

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

type ChannelInfo = {
  label: string;
  guide: string;
  /** 올릴 곳의 주소. 글쓰기 창에 글과 링크를 미리 채울 수 있는 채널은 채워서 연다. */
  postUrl: (text: string, url: string) => string;
  /** 글쓰기 창에 링크를 채울 수 없어서 복사해 두고 연다. */
  needsCopy: boolean;
};

const withPost = (base: string) => (text: string, url: string) =>
  `${base}?${new URLSearchParams({ text, url })}`.replaceAll("+", "%20");

export const CHANNELS: Record<Channel, ChannelInfo> = {
  INSTAGRAM: {
    label: "인스타그램",
    guide: "링크가 복사돼요. 프로필 링크나 스토리 링크 스티커에 붙여 넣어 주세요.",
    postUrl: () => "https://www.instagram.com/",
    needsCopy: true,
  },
  X: {
    label: "X",
    guide: "링크가 들어간 글쓰기 창이 열려요.",
    postUrl: withPost("https://x.com/intent/tweet"),
    needsCopy: false,
  },
  YOUTUBE: {
    label: "유튜브",
    guide: "링크가 복사돼요. 영상 설명란에 붙여 넣어 주세요.",
    postUrl: () => "https://studio.youtube.com/",
    needsCopy: true,
  },
  THREADS: {
    label: "스레드",
    guide: "링크가 들어간 글쓰기 창이 열려요.",
    postUrl: withPost("https://www.threads.com/intent/post"),
    needsCopy: false,
  },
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

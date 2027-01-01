import { dayOf, formatDay, formatMonthDay } from "./format";
import type { HtmlFile } from "./html-file";

export type Target = "NAME" | "PHONE" | "EMAIL" | "EXTRA";
export type DedupField = "PHONE" | "EMAIL";
export type FieldMapping = { key: string; target: Target };
export type Channel = "INSTAGRAM" | "X" | "YOUTUBE" | "THREADS";

export type CampaignSummary = {
  id: string;
  name: string;
  publishedAt: string | null;
  /** 모집 시작일(YYYY-MM-DD). 없으면 공개하자마자 시작한다. */
  startDate: string | null;
  /** 모집 마감일(YYYY-MM-DD) */
  deadline: string | null;
  /** 모집을 직접 끝낸 시각 */
  closedAt: string | null;
  closed: boolean;
  /** 공개했지만 시작일이 아직 오지 않았다. */
  upcoming: boolean;
  createdAt: string;
};

export type Status = "draft" | "upcoming" | "published" | "closed";

export const statusOf = ({ publishedAt, closed, upcoming }: CampaignSummary): Status =>
  !publishedAt ? "draft" : closed ? "closed" : upcoming ? "upcoming" : "published";

/** 신청을 받는 기간. 아직 공개하지 않았고 정한 날짜도 없으면 null */
export function periodOf(campaign: CampaignSummary): string | null {
  const { startDate, deadline, publishedAt, closedAt } = campaign;
  const published = publishedAt && dayOf(publishedAt);
  // 시작일보다 늦게 공개했으면 공개한 날부터 받은 것이다.
  const start = published && (!startDate || startDate < published) ? published : startDate;
  const end = closedAt ? dayOf(closedAt) : deadline;
  if (!start) return end && `${formatDay(end)}까지`;
  if (!end) return `${formatDay(start)}부터 계속`;
  // 시작하기 전에 직접 끝낸 모집
  if (end < start) return `${formatDay(end)} 끝남`;
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${formatDay(start)} ~ ${sameYear ? formatMonthDay(end) : formatDay(end)}`;
}

export type Campaign = CampaignSummary & {
  htmlFile: HtmlFile;
  mapping: FieldMapping[];
  dedupField: DedupField | null;
  testedAt: string | null;
  /** 공개한 뒤 페이지를 마지막으로 바꾼 시각 */
  pageChangedAt: string | null;
  links: { channel: Channel; url: string }[];
};

export type SubmittedValues = Record<string, string[]>;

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

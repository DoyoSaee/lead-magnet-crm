const SAME_VISIT_MS = 30 * 60 * 1000;

const storageKey = (slug: string) => `visit:${slug}`;

/** 이 링크의 방문 ID. 마지막으로 연 지 30분이 안 됐으면 같은 방문으로 이어 간다. */
export function openVisit(slug: string): string {
  let id: string = crypto.randomUUID();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(slug)) ?? "null");
    if (saved && Date.now() - saved.openedAt < SAME_VISIT_MS) id = saved.id;
    localStorage.setItem(storageKey(slug), JSON.stringify({ id, openedAt: Date.now() }));
  } catch {
    // 저장소를 막은 브라우저는 열 때마다 새 방문으로 센다.
  }
  return id;
}

export function forgetVisit(slug: string) {
  try {
    localStorage.removeItem(storageKey(slug));
  } catch {
    // 저장소를 막은 브라우저에는 지울 것이 없다.
  }
}

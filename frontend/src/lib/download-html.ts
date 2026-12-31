import { strToU8, zipSync } from "fflate";
import { callApi } from "./api-client";

type File = { id: string; name: string };

/** 올린 HTML 원문을 내려받는다. 여러 개면 zip 하나로 묶는다. */
export async function downloadHtml(files: File[]) {
  const pages = await Promise.all(
    files.map(({ id }) => callApi<{ content: string }>(`/html-files/${id}/content`, "GET")),
  );
  const names = fileNames(files);
  if (files.length === 1) {
    save(new Blob([pages[0].content], { type: "text/html" }), names[0]);
    return;
  }
  const entries = pages.map(({ content }, index) => [names[index], strToU8(content)]);
  save(
    new Blob([zipSync(Object.fromEntries(entries))], { type: "application/zip" }),
    "신청 페이지.zip",
  );
}

/** 파일 이름에 쓸 수 없는 글자를 바꾸고, 이름이 같으면 번호를 붙인다. */
function fileNames(files: File[]): string[] {
  const used = new Set<string>();
  return files.map(({ name }) => {
    const base =
      name
        .replace(/[\\/:*?"<>|\p{Cc}]/gu, " ")
        .replace(/^\.+/, "")
        .trim() || "신청 페이지";
    let result = `${base}.html`;
    for (let n = 2; used.has(result); n += 1) result = `${base} (${n}).html`;
    used.add(result);
    return result;
  });
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // 브라우저가 내려받기를 시작한 뒤에 정리한다.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

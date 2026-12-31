"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

const EXAMPLES = [
  { ai: "Claude", src: "/examples/claude.png" },
  { ai: "GPT", src: "/examples/gpt.png" },
  { ai: "Gemini", src: "/examples/gemini.png" },
];

/** 같은 요청문을 여러 AI에 넣었을 때 나온 실제 결과를 팝업으로 보여준다. */
export function AiExamples() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 px-4"
        onClick={() => dialog.current?.showModal()}
      >
        예시 보기
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="examples-title"
        // 안쪽 내용이 아니라 바깥 어두운 곳을 누르면 닫는다.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="m-auto w-[min(48rem,calc(100%-2rem))] rounded-2xl bg-background text-foreground backdrop:bg-foreground/60"
      >
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="examples-title" className="text-lg font-bold">
              AI에게 부탁하면 이렇게 나와요
            </h2>
            <Button
              type="button"
              variant="ghost"
              aria-label="닫기"
              className="-mr-2 size-11"
              onClick={close}
            >
              <X className="size-5" aria-hidden />
            </Button>
          </div>
          <p className="mt-2 rounded-xl bg-muted p-3 text-sm">
            나눠주는 것: <b>딸기 홈카페 레시피북 무료 나눔</b> · 분위기: <b>귀여운 느낌</b> · 맨 위
            그림: <b>딸기 음료가 담긴 유리컵과 딸기</b>
          </p>
          <ul className="-mx-5 mt-4 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2">
            {EXAMPLES.map(({ ai, src }) => (
              <li key={ai} className="w-52 shrink-0 snap-start sm:w-auto sm:flex-1">
                <Image
                  src={src}
                  alt={`${ai}가 만든 딸기 홈카페 레시피북 신청 페이지`}
                  width={360}
                  height={640}
                  className="aspect-9/16 w-full rounded-xl border bg-white object-cover object-top"
                />
                <p className="mt-1.5 text-center text-sm font-bold">{ai}</p>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

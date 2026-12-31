"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { EXAMPLE_ANSWERS } from "@/lib/prompt";

const EXAMPLES = [
  { ai: "Claude", src: "/examples/claude.png" },
  { ai: "GPT", src: "/examples/gpt.png" },
  { ai: "Gemini", src: "/examples/gemini.png" },
];

/** 같은 부탁을 여러 AI에게 했을 때 나온 실제 결과 */
export function AiExamples({ onUse }: { onUse: () => void }) {
  return (
    <section className="grid gap-3 rounded-2xl bg-muted p-4">
      <h3 className="font-bold">AI에게 부탁하면 이렇게 나와요</h3>
      <p className="rounded-xl bg-background p-3 text-sm">
        “{EXAMPLE_ANSWERS.mood} 느낌으로 <b>{EXAMPLE_ANSWERS.topic}</b> 신청 페이지를 만들어줘. 맨
        위에는 {EXAMPLE_ANSWERS.artDetail}를 그려줘.”
      </p>
      <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2">
        {EXAMPLES.map(({ ai, src }) => (
          <li key={ai} className="w-40 shrink-0 snap-center sm:flex-1">
            <a href={src} target="_blank" rel="noreferrer" className="block">
              <Image
                src={src}
                alt={`${ai}가 만든 딸기 홈카페 레시피북 신청 페이지`}
                width={360}
                height={640}
                className="aspect-9/16 w-full rounded-xl border bg-white object-cover object-top"
              />
              <span className="mt-1.5 block text-center text-sm font-bold">{ai}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        같은 요청문으로 만든 실제 결과예요. 같은 AI라도 만들 때마다 조금씩 달라져요.
      </p>
      <Button type="button" variant="outline" className="h-11 w-full border-input" onClick={onUse}>
        이 예시로 아래 답 채워 보기
      </Button>
    </section>
  );
}

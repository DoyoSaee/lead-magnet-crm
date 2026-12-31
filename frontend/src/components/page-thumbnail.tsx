import { cn } from "@/lib/utils";

/** 신청 페이지를 줄여서 보여주는 그림. 누르거나 입력할 수 없다. */
export function PageThumbnail({
  src,
  scale,
  className,
}: {
  src: string;
  /** 실제 크기에 대한 비율. 작을수록 페이지가 더 많이 보인다. */
  scale: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("relative block overflow-hidden rounded-xl border bg-white", className)}
    >
      <iframe
        src={src}
        title=""
        tabIndex={-1}
        loading="lazy"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        scrolling="no"
        className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
        style={{
          width: `${100 / scale}%`,
          height: `${100 / scale}%`,
          transform: `scale(${scale})`,
        }}
      />
    </span>
  );
}

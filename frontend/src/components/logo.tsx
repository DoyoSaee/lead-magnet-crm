/** 꽃 모양 심벌과 서비스 이름. 크기는 바깥 글자 크기를 따른다. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-[0.3em] font-black tracking-tight">
      <svg viewBox="0 0 32 32" className="size-[1.3em] overflow-visible text-primary" aria-hidden>
        <path
          fill="currentColor"
          d="M14 7Q16-3 24 2T26 13Q36 11 31 21T20 24Q17 36 9 30T6 19Q-5 20 1.8 11T14 7"
        />
        <path fill="white" d="M16 8Q16 16 24 16Q16 16 16 24Q16 16 8 16Q16 16 16 8" />
      </svg>
      리드마그넷
    </span>
  );
}

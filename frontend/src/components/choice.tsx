import type { ReactNode } from "react";

/** 눌러서 고르는 넓은 라디오 버튼 */
export function Choice({
  name,
  label,
  checked,
  onChange,
}: {
  name: string;
  label: ReactNode;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border bg-background px-4 py-3 font-bold [overflow-wrap:anywhere] has-checked:border-primary has-checked:bg-secondary">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="size-5 shrink-0 accent-primary"
      />
      {label}
    </label>
  );
}

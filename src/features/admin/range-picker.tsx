"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Segmented } from "@/components/ui/segmented";
import { RANGES, type Range } from "./range";

export function RangePicker({ value }: { value: Range["value"] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [shown, show] = useOptimistic(value);

  return (
    <div aria-busy={pending} className={pending ? "opacity-70 transition-opacity" : "transition-opacity"}>
      <Segmented
        label="Period"
        value={shown}
        onChange={(v) =>
          start(() => {
            show(v);
            router.replace(`/admin?period=${v}`, { scroll: false });
          })
        }
        options={RANGES.map(({ value, label }) => ({ value, label }))}
      />
    </div>
  );
}

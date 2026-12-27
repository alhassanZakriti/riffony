"use client";

import { TimingLane } from "@/components/training/timing-lane";

/** Live pitch against the target. Negative cents = flat (left), positive = sharp (right). */
export function PitchMeter({
  signedCents,
  toleranceCents,
  active,
  className,
}: {
  signedCents: number | null;
  toleranceCents: number;
  active?: boolean;
  className?: string;
}) {
  return (
    <TimingLane
      marks={signedCents == null ? [] : [signedCents]}
      span={Math.max(toleranceCents * 2.5, 100)}
      tolerance={toleranceCents}
      leftLabel="Flat"
      centerLabel="In tune"
      rightLabel="Sharp"
      active={active}
      className={className}
    />
  );
}

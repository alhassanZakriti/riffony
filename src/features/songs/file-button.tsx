"use client";

import { useRef, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";

/** Asks for an audio file. The browser hands it over; nothing is uploaded. */
export function FileButton({ onFile, ...props }: { onFile: (file: File) => void } & ComponentProps<typeof Button>) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus"
        className="hidden"
        aria-label="Audio file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Choosing the same file again should count.
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
      <Button {...props} onClick={() => input.current?.click()} />
    </>
  );
}

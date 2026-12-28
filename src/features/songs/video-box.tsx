"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { type EmbedPlayer, openEmbed } from "./embed";
import type { Embed } from "./links";

/**
 * Holds a site's own player. `data-embed` tells the page's menus to scroll away rather than pass over it:
 * nothing may cover a player. YouTube also asks for at least 200 by 200 pixels.
 */
export function VideoBox({
  embed,
  onPlayer,
  onPlaying,
  onProblem,
}: {
  embed: Embed;
  /** The player once it can be used, and null when it is gone. Must not change between renders. */
  onPlayer: (player: EmbedPlayer | null) => void;
  onPlaying: (playing: boolean) => void;
  onProblem: (message: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const { site, id } = embed;

  useEffect(() => {
    // It can be asked for from further down the page.
    box.current?.scrollIntoView({ block: "nearest" });
    const player = openEmbed(box.current!, { site, id }, { onReady: () => onPlayer(player), onPlaying, onProblem });
    // A video nobody can see must not play on.
    const onHide = () => document.hidden && player.pause();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      player.destroy();
      onPlayer(null);
      onPlaying(false);
    };
  }, [id, onPlayer, onPlaying, onProblem, site]);

  return (
    <div
      ref={box}
      data-embed
      className={cn(
        "overflow-hidden bg-black [&>iframe]:size-full",
        site === "youtube" ? "aspect-video min-h-[200px] w-full" : "mx-auto h-[26rem] w-full max-w-60",
      )}
    />
  );
}

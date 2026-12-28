import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { SongLink } from "./links";

/** The way to a song on its own site, in a new tab. */
export const OpenLink = ({ link }: { link: SongLink }) => (
  <a href={link.href} target="_blank" rel="noopener noreferrer" className={buttonVariants({ className: "max-w-full" })}>
    <ExternalLink />
    <span className="truncate">Open on {link.site}</span>
    <span className="sr-only">, in a new tab</span>
  </a>
);

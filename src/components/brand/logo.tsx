import { BRAND } from "@/lib/product/brand";
import { cn } from "@/lib/utils";

/** Native wordmark aspect (2048×285). */
const WORDMARK_RATIO = 2048 / 285;
/** Native symbol aspect (324×251.1), the R on its own without the icon's tile. */
const MARK_RATIO = 324 / 251.1;

type LogoProps = {
  className?: string;
  /** Render height in px; width follows the artwork. */
  height?: number;
};

function Logo({ src, ratio, height, className }: { src: string; ratio: number; height: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={BRAND.name}
      className={cn("inline-block max-w-full shrink-0 bg-current text-fg", className)}
      style={{
        height,
        width: Math.round(height * ratio),
        // The artwork is white, so it is used as a mask to stay visible in both themes.
        mask: `url(${src}) left center / contain no-repeat`,
      }}
    />
  );
}

/** The R symbol, where the full name doesn't fit. */
export function BrandMark({ height = 24, className }: LogoProps) {
  return <Logo src={BRAND.markSrc} ratio={MARK_RATIO} height={height} className={className} />;
}

/** Official RIFFONY wordmark (wide lockup). */
export function BrandLockup({ height = 22, className }: LogoProps) {
  return <Logo src={BRAND.wordmarkSrc} ratio={WORDMARK_RATIO} height={height} className={className} />;
}

export function BrandWordmark({ collapsed }: { collapsed?: boolean }) {
  return collapsed ? <BrandMark /> : <BrandLockup height={20} />;
}

import { LitLink } from "@/components/motion/lit-link";
import { offBeat } from "@/features/guides/milliseconds-off-the-beat";
import { Breadcrumb } from "@/features/skill-pages/guide";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/guides");

const GUIDES = [
  {
    path: "/guides/milliseconds-off-the-beat",
    title: offBeat.title,
    text: "What timing studies found, what 10 to 100 ms means at three tempos, and what to do if you rush or drag.",
  },
];

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12">
      <h1 className="font-display text-3xl font-semibold sm:text-5xl">Guitar practice guides</h1>
      <p className="mt-3 text-lg text-muted">
        Plain answers to questions about timing and practice, with the studies behind them linked.
      </p>
      <ul className="mt-8 grid gap-3">
        {GUIDES.map((g) => (
          <li key={g.path} className="skill-tempo">
            <LitLink
              href={g.path}
              className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 hover:border-skill"
            >
              <h2 className="text-xl font-semibold">{g.title}</h2>
              <span className="mt-1.5 text-base text-muted">{g.text}</span>
            </LitLink>
          </li>
        ))}
      </ul>
      <Breadcrumb trail={["/", "/guides"]} />
    </div>
  );
}

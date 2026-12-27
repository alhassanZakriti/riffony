import { JsonLd } from "@/components/seo/json-ld";
import { TextLink } from "@/components/ui/text-link";
import { offBeat } from "@/features/guides/milliseconds-off-the-beat";
import { Breadcrumb, GuideText, TrainNext } from "@/features/skill-pages/guide";
import { pageMetadata, publicPage } from "@/lib/seo/pages";
import { articleData } from "@/lib/seo/structured-data";

const PATH = "/guides/milliseconds-off-the-beat";

export const metadata = pageMetadata(PATH);

const { updated } = publicPage(PATH);
const updatedText = new Date(updated).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });

export default function OffBeatPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12">
      <h1 className="font-display text-3xl font-semibold sm:text-5xl">{offBeat.title}</h1>
      <p className="mt-3 text-lg text-muted">{offBeat.lead}</p>
      <p className="mt-3 mb-12 text-sm text-muted sm:mb-16">
        Updated <time dateTime={updated}>{updatedText}</time>
      </p>

      <GuideText sections={offBeat.sections} questions={offBeat.questions}>
        <section>
          <h2 className="heading-caps text-2xl sm:text-3xl">Sources</h2>
          <ul className="mt-4 space-y-4 text-base text-muted">
            {offBeat.sources.map((s) => (
              <li key={s.href}>
                {s.authors}. <TextLink href={s.href}>{s.title}</TextLink>. {s.where}.
              </li>
            ))}
          </ul>
        </section>
      </GuideText>

      <TrainNext pages={offBeat.related} />
      <Breadcrumb trail={["/", "/guides", PATH]} />
      <JsonLd data={articleData(PATH, offBeat.title)} />
    </div>
  );
}

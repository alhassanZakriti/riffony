import type { ReactNode } from "react";
import { JsonLd } from "@/components/seo/json-ld";
import { LitLink } from "@/components/motion/lit-link";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { authHref } from "@/lib/auth/callback";
import { SKILLS_META } from "@/lib/product/skills";
import { publicPage, type PublicPath } from "@/lib/seo/pages";
import { breadcrumbData } from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";
import type { GuideContent, GuideSection, RelatedPage, SkillGuide } from "./types";

const heading = "heading-caps text-2xl sm:text-3xl";
const body = "text-base text-muted sm:text-lg";

/** The reading part of a skill page: how to practice, questions, where to go next, and sign-up. */
export function Guide({ guide }: { guide: SkillGuide }) {
  return (
    <div className="mx-auto max-w-3xl">
      <GuideText sections={guide.sections} questions={guide.questions} />

      <section className="mt-12 rounded-2xl bg-brand p-6 text-brand-fg sm:mt-16 sm:p-10">
        <h2 className={heading}>{guide.signUp.heading}</h2>
        <p className="mt-3 max-w-lg text-lg">{guide.signUp.text}</p>
        <ButtonLink
          href={authHref("/register", landing(guide.path))}
          variant="inverse"
          size="lg"
          className="mt-6 max-sm:w-full"
        >
          Create a free account
        </ButtonLink>
        <p className="mt-4 text-sm">
          Already have an account?{" "}
          <TextLink href={authHref("/login", landing(guide.path))} className="text-brand-fg underline">
            Sign in
          </TextLink>
        </p>
      </section>

      <TrainNext pages={guide.related} />

      <Breadcrumb trail={["/", guide.path]} />
    </div>
  );
}

/** The way back up from a page, ending with the page itself. */
export function Breadcrumb({ trail }: { trail: PublicPath[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mt-10 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2">
        {trail.slice(0, -1).map((path) => (
          <li key={path} className="flex items-center gap-2">
            <TextLink href={path} className="inline-flex min-h-11 items-center">
              {publicPage(path).name}
            </TextLink>
            <span aria-hidden>/</span>
          </li>
        ))}
        <li aria-current="page">{publicPage(trail[trail.length - 1]).name}</li>
      </ol>
      <JsonLd data={breadcrumbData(trail)} />
    </nav>
  );
}

/** Sections, then questions and answers, then anything that closes the text. */
export function GuideText({
  sections,
  questions,
  children,
}: Pick<GuideContent, "sections" | "questions"> & { children?: ReactNode }) {
  return (
    <article className="space-y-12 sm:space-y-16">
      {sections.map((s) => (
        <Section key={s.heading} section={s} />
      ))}
      <section>
        <h2 className={heading}>Questions</h2>
        <dl className="mt-4 divide-y divide-line">
          {questions.map(({ q, a }) => (
            <div key={q} className="py-5">
              <dt className="text-lg font-semibold">{q}</dt>
              <dd className={cn(body, "mt-2")}>{a}</dd>
            </div>
          ))}
        </dl>
      </section>
      {children}
    </article>
  );
}

export function TrainNext({ pages }: { pages: RelatedPage[] }) {
  return (
    <nav aria-labelledby="related" className="mt-12 sm:mt-16">
      <h2 id="related" className={heading}>
        Train next
      </h2>
      <ul className="mt-5 grid gap-3 sm:auto-cols-fr sm:grid-flow-col">
        {pages.map(({ path, name, text }) => (
          <li key={path} className={SKILLS_META.find((s) => s.href === path)?.className}>
            <LitLink
              href={path}
              className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 hover:border-skill"
            >
              <span className="heading-caps text-xl">{name ?? publicPage(path).name}</span>
              <span className="mt-1.5 text-base text-muted">{text}</span>
            </LitLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The tuner is no place to start training, so a new account opens on the home screen instead. */
const landing = (path: PublicPath) => (path === "/tuner" ? "/app" : path);

function Section({ section: { heading: title, text, steps, points, tables, after } }: { section: GuideSection }) {
  return (
    <section>
      <h2 className={heading}>{title}</h2>
      <div className="mt-4 space-y-4">
        <Paragraphs text={text} />
        {steps && (
          <ol className={cn(body, "list-decimal space-y-3 pl-6 marker:font-semibold marker:text-fg")}>
            {steps.map((step) => (
              <li key={step} className="pl-1">
                {step}
              </li>
            ))}
          </ol>
        )}
        {points && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {points.map((p) => (
              <li key={p.title} className="rounded-2xl border border-line bg-surface p-5 sm:last:odd:col-span-2">
                <h3 className="text-lg font-semibold">{p.title}</h3>
                <p className="mt-1.5 text-base text-muted">{p.text}</p>
              </li>
            ))}
          </ul>
        )}
        {tables?.map((table) => (
          <table key={table.caption} className="w-full text-left text-base [table+&]:mt-8">
            <caption className="pb-2 text-left text-sm text-muted">{table.caption}</caption>
            <thead>
              <tr className="border-b border-line-strong">
                {table.head.map((h) => (
                  <th key={h} scope="col" className="py-2.5 pr-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {table.rows.map(([first, ...rest]) => (
                <tr key={first}>
                  <th scope="row" className="py-2.5 pr-3 font-medium">
                    {first}
                  </th>
                  {rest.map((cell, i) => (
                    <td key={i} className="py-2.5 pr-3 text-muted tabular">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
        <Paragraphs text={after} />
      </div>
    </section>
  );
}

const Paragraphs = ({ text }: { text?: ReactNode[] }) =>
  text?.map((p, i) => (
    <p key={i} className={body}>
      {p}
    </p>
  ));

/** Small way in for people who already have an account. */
export function SignInHint({ path }: { path: PublicPath }) {
  return (
    <p className="mt-4 text-sm text-muted">
      Already have an account? <TextLink href={authHref("/login", path)}>Sign in</TextLink>
    </p>
  );
}

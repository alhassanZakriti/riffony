import type { ReactNode } from "react";
import { StatRow, StatTile } from "@/components/dashboard/stat-tile";
import { Caps } from "@/components/training/caps";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EXERCISE_LABEL } from "@/features/gamification/stats";
import { USER_LIMIT, type AdminStats, type FunnelRow, type Place, type Share, type UserRow } from "@/lib/db/admin-stats";
import { formatDuration, formatPercent } from "@/lib/utils";
import type { ExerciseId } from "@/types";
import { DayChart } from "./day-chart";
import { fillDays, type Range } from "./range";

const METHOD: Record<string, string> = { credential: "Email", google: "Google" };
const methodName = (id: string) => METHOD[id] ?? id;

const regions = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string | null) => (code ? (regions.of(code) ?? code) : "Unknown");

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function change(now: number, before: number, range: Range) {
  if (!range.days) return undefined;
  if (now === before) return `Same as the ${range.days} days before`;
  return `${Math.abs(now - before)} ${now > before ? "more" : "fewer"} than the ${range.days} days before`;
}

export function AdminDashboard({ stats, range }: { stats: AdminStats; range: Range }) {
  const { totals: t, from, now } = stats;
  // Only sign-ups with a known source were matched to a visit.
  const matched = stats.sources.reduce((n, s) => n + (s.name ? s.signups : 0), 0);

  return (
    <>
      <StatRow>
        <StatTile label="New users" value={t.newUsers} hint={change(t.newUsers, t.previousNewUsers, range)} />
        <StatTile label="Visits" value={t.visits} hint="By people not signed in" />
        <StatTile
          label="Visits that became accounts"
          value={t.visits ? formatPercent(Math.min(1, matched / t.visits), 1) : "None yet"}
          hint={t.visits ? `${matched} of ${t.visits}` : undefined}
        />
        <StatTile label="All users" value={t.users} />
        <StatTile label="People who practised" value={t.practised} />
        <StatTile label="Exercises finished" value={t.sessions} />
        <StatTile label="Time practised" value={formatDuration(t.practiceMs)} />
        <StatTile
          label="Came back another day"
          value={t.everPractised ? formatPercent(t.cameBack / t.everPractised) : "None yet"}
          hint={t.everPractised ? `${t.cameBack} of ${t.everPractised} who ever practised` : undefined}
        />
      </StatRow>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="New users" description="Accounts created each day.">
          <DayChart name="New users" data={fillDays(stats.signupsByDay, from, now)} />
        </Panel>
        <Panel title="Visits" description="Visits each day by people not signed in.">
          {t.visits ? (
            <DayChart name="Visits" data={fillDays(stats.visitsByDay, from, now)} />
          ) : (
            <Empty>No visits counted in this period.</Empty>
          )}
        </Panel>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title={<Caps>From visit to account</Caps>}
            description="How far people get while signed out. A free try is the homepage timing test, five Fretboard questions or a song played to the end."
          />
          <CardBody>
            <Funnel rows={stats.funnel} />
          </CardBody>
        </Card>

        <Panel title="Where people come from" description="The site or link that led them here.">
          <Places
            rows={stats.sources}
            heading="Source"
            name={(s) => s ?? "Unknown"}
            note="Unknown means the account was created before this was recorded."
          />
        </Panel>
        <Panel title="Countries" description="Where they were when they visited.">
          <Places rows={stats.countries} heading="Country" name={countryName} />
        </Panel>

        <Panel title="What people practise" description="Exercises finished, and by how many people.">
          {stats.exercises.length ? (
            <Bars
              rows={stats.exercises.map((e) => ({
                name: EXERCISE_LABEL[e.exercise as ExerciseId] ?? "Other",
                key: e.exercise,
                count: e.sessions,
                detail: e.people === 1 ? "1 person" : `${e.people} people`,
              }))}
            />
          ) : (
            <Empty>Nobody practised in this period.</Empty>
          )}
        </Panel>
        <Card className="min-w-0">
          <CardHeader title={<Caps>How they use it</Caps>} />
          <CardBody className="space-y-6">
            <Group title="Device, by visits" rows={stats.devices} name={(n) => n} />
            <Group title="Sign-up method, by new users" rows={stats.methods} name={methodName} />
          </CardBody>
        </Card>

        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title={<Caps>Who joined</Caps>}
            description={
              stats.users.length === USER_LIMIT ? `The newest ${USER_LIMIT} in this period.` : "Newest first."
            }
          />
          <CardBody>
            {stats.users.length ? <Users rows={stats.users} /> : <Empty>Nobody joined in this period.</Empty>}
          </CardBody>
        </Card>
      </div>

      <p className="mt-6 text-sm text-subtle">Admin accounts are left out of these numbers. Days are in UTC.</p>
    </>
  );
}

function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardHeader title={<Caps>{title}</Caps>} description={description} />
      <CardBody>{children}</CardBody>
    </Card>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-base text-muted">{children}</p>;

function Places({
  rows,
  heading,
  name,
  note,
}: {
  rows: Place[];
  heading: string;
  name: (value: string | null) => string;
  note?: string;
}) {
  if (!rows.length) return <Empty>Nothing in this period yet.</Empty>;
  return (
    <>
      <table className="w-full text-left text-sm">
        <thead className="text-subtle">
          <tr className="border-b border-line">
            <th className="pb-2 font-medium">{heading}</th>
            <th className="pb-2 pl-3 text-right font-medium">Visits</th>
            <th className="pb-2 pl-3 text-right font-medium">New users</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name ?? ""} className="border-b border-line last:border-0">
              <th scope="row" className="py-2.5 font-medium [overflow-wrap:anywhere]">
                {name(r.name)}
              </th>
              <td className="tabular py-2.5 pl-3 text-right text-muted">{r.visits}</td>
              <td className="tabular py-2.5 pl-3 text-right font-semibold">{r.signups}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && rows.some((r) => r.name === null) && <p className="mt-3 text-sm text-subtle">{note}</p>}
    </>
  );
}

const FUNNEL = [
  ["visits", "Visits"],
  ["started", "Try started"],
  ["finished", "Try finished"],
  ["viewed", "Sign-up opened"],
  ["accounts", "Account created"],
] as const;

function Funnel({ rows }: { rows: FunnelRow[] }) {
  const all = rows.find((r) => r.total);
  if (!all || !FUNNEL.some(([key]) => all[key])) return <Empty>Nothing in this period yet.</Empty>;
  return (
    <div className="space-y-6">
      <Bars
        rows={FUNNEL.map(([key, name]) => ({
          key,
          name,
          count: all[key],
          detail: key !== "visits" && all.visits ? `${formatPercent(all[key] / all.visits)} of visits` : undefined,
        }))}
      />
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Steps by source">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="text-subtle">
            <tr className="border-b border-line">
              <th className="pb-2 font-medium">Source</th>
              {FUNNEL.map(([key, name]) => (
                <th key={key} className="pb-2 pl-3 text-right font-medium">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((r) => !r.total)
              .map((r) => (
                <tr key={r.source ?? ""} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2.5 font-medium [overflow-wrap:anywhere]">
                    {r.source ?? "Unknown"}
                  </th>
                  {FUNNEL.map(([key]) => (
                    <td key={key} className="tabular py-2.5 pl-3 text-right text-muted last:font-semibold last:text-fg">
                      {r[key]}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-subtle">
        Each step counts once per visit. Visits were counted before the steps in between, so older periods look emptier
        there.
      </p>
    </div>
  );
}

function Bars({ rows }: { rows: { key: string; name: string; count: number; detail?: string }[] }) {
  const top = Math.max(...rows.map((r) => r.count));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 font-medium">
              {r.name}
              {r.detail && <span className="ml-2 font-normal text-subtle">{r.detail}</span>}
            </span>
            <span className="tabular font-semibold">{r.count}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-r-full bg-accent" style={{ width: `${(r.count / top) * 100}%` }} aria-hidden />
        </li>
      ))}
    </ul>
  );
}

function Group({ title, rows, name }: { title: string; rows: Share[]; name: (value: string) => string }) {
  return (
    <div>
      <h3 className="mb-3 text-sm text-muted">{title}</h3>
      {rows.length ? (
        <Bars rows={rows.map((r) => ({ key: r.name, name: name(r.name), count: r.count }))} />
      ) : (
        <Empty>Nothing in this period yet.</Empty>
      )}
    </div>
  );
}

function Users({ rows }: { rows: UserRow[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((u) => (
        <li key={u.id} className="grid gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <p className="font-medium [overflow-wrap:anywhere]">{u.name || "No name"}</p>
            <p className="text-sm text-muted [overflow-wrap:anywhere]">{u.email}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
            <Fact label="Joined" value={date(u.joined)} detail={u.method?.split(",").map(methodName).join(" and ")} />
            <Fact label="Came from" value={u.source ?? "Unknown"} detail={u.campaign} />
            <Fact label="Country" value={countryName(u.country)} detail={u.device} />
            <Fact
              label="Last seen"
              value={u.lastSeen ? date(u.lastSeen) : "Never"}
              detail={u.sessions === 1 ? "1 exercise" : `${u.sessions} exercises`}
            />
          </dl>
        </li>
      ))}
    </ul>
  );
}

function Fact({ label, value, detail }: { label: string; value: string; detail?: string | null }) {
  return (
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <dt className="text-subtle">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
      {detail && <dd className="text-subtle">{detail}</dd>}
    </div>
  );
}

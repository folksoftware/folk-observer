import { type LineColor, TimeChart } from "@/components/time-chart";
import { Panel } from "@/components/ui/panel";
import { cell, Table, TableHead, TableScroll, tableRow } from "@/components/ui/table";
import { unixDay } from "@/lib/apps/days";
import { formatCount } from "@/lib/apps/format";
import type { Hosting, TangledDay, TangledDetail, TangledRepo } from "@/lib/apps/tangled/detail";
import styles from "./tangled-dashboard.module.css";

type Line = {
  /** In the panel's title. */
  name: string;
  /** In the tooltip, after the value: `12 repos imported`. The name unless given. */
  unit?: string;
  values: (number | null)[];
};

/** A panel of two daily series: the title names them in their line colours. */
function PairPanel({
  days,
  first,
  second,
  color = "grass",
}: {
  days: number[];
  first: Line;
  second: Line;
  /** The second line's. */
  color?: LineColor;
}) {
  return (
    <Panel
      title={
        <>
          <span className={styles.first}>{first.name}</span>,{" "}
          <span className={styles[color]}>{second.name}</span> per day
        </>
      }
    >
      <TimeChart
        days={days}
        values={first.values}
        label={first.unit ?? first.name}
        second={{ label: second.unit ?? second.name, values: second.values, color }}
      />
    </Panel>
  );
}

function Repos({ repos }: { repos: TangledRepo[] }) {
  return (
    <Table className={styles.repos} compact>
      <TableHead>
        <span>repo</span>
        <span className={cell.num} title="people who opened an issue or pull request">
          people
        </span>
        <span className={cell.num} title="pull requests opened">
          prs
        </span>
        <span className={`${cell.num} ${cell.wide}`} title="how many of those prs are merged">
          merged
        </span>
        <span className={`${cell.num} ${cell.wide}`} title="new stars">
          stars
        </span>
      </TableHead>
      {repos.map((repo) => (
        <a key={repo.did} className={tableRow} href={`https://tangled.org/${repo.did}`}>
          <span className={cell.text}>
            {repo.owner && <span className={cell.faint}>{repo.owner}/</span>}
            {repo.name}
          </span>
          <span className={`${cell.num} ${cell.strong}`}>{formatCount(repo.contributors)}</span>
          <span className={cell.num}>{formatCount(repo.pulls)}</span>
          <span className={`${cell.num} ${cell.wide}`}>{formatCount(repo.merged)}</span>
          <span className={`${cell.num} ${cell.wide}`}>{formatCount(repo.stars)}</span>
        </a>
      ))}
    </Table>
  );
}

/** The servers holding most accounts of a kind, then all others in one row. */
function Hosts({ kind, hosting }: { kind: string; hosting: Hosting }) {
  const { top, servers, rest } = hosting;

  return (
    <Table className={styles.hosts} compact>
      <TableHead>
        <span>server</span>
        <span className={cell.num}>{kind}</span>
      </TableHead>
      {top.map(({ host, count }) => (
        <div key={host} className={tableRow}>
          <span className={cell.text}>{host}</span>
          <span className={cell.num}>{formatCount(count)}</span>
        </div>
      ))}
      {servers > top.length && (
        <div className={`${tableRow} ${cell.faint}`}>
          <span className={cell.text}>{formatCount(servers - top.length)} others</span>
          <span className={cell.num}>{formatCount(rest)}</span>
        </div>
      )}
    </Table>
  );
}

/**
 * Tangled's own dashboard, around what its team stresses: repos and people,
 * moving off GitHub, agents next to people, and who hosts it all.
 */
export function TangledDashboard({ detail }: { detail: TangledDetail }) {
  const { daily, repos, hosting } = detail;
  const days = daily.map((d) => unixDay(d.day));
  const values = (metric: Exclude<keyof TangledDay, "day">) => daily.map((d) => d[metric]);

  return (
    <div className={styles.grid}>
      <Panel title="repos pushed to per day">
        <TimeChart days={days} values={values("pushed")} label="repos pushed to" />
      </Panel>
      <PairPanel
        days={days}
        first={{ name: "returning", unit: "returning people", values: values("returning") }}
        second={{ name: "new people", values: values("fresh") }}
      />
      <PairPanel
        days={days}
        first={{ name: "repos created", values: values("created") }}
        second={{ name: "imported", unit: "repos imported", values: values("imported") }}
      />
      <PairPanel
        days={days}
        first={{ name: "prs by ordinary accounts", values: values("byOthers") }}
        second={{
          name: "known ai agents",
          unit: "prs by known ai agents",
          values: values("byAgents"),
        }}
        color="violet"
      />
      <div className={styles.side}>
        <Panel title="hosting">
          <div className={styles.servers}>
            <Hosts kind="repos" hosting={hosting.repos} />
            <Hosts kind="people" hosting={hosting.people} />
          </div>
        </Panel>
        <Panel title="top repos">
          <TableScroll className={styles.scroll}>
            <Repos repos={repos} />
          </TableScroll>
        </Panel>
      </div>
    </div>
  );
}

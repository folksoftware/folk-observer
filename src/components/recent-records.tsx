import Link from "next/link";
import { EmptyState } from "@/components/ui/message";
import { RECENT_DAYS, type RecentRecord } from "@/lib/apps/records";
import { recordHref } from "@/lib/links";
import styles from "./recent-records.module.css";

/** `12-18 17:42`, UTC. No year: these are the latest writes. */
const stamp = (unix: number) =>
  new Date(unix * 1000).toISOString().slice(5, 16).replace("T", " ");

/** Latest writes under an app's namespaces, each linking to its record page. */
export function RecentRecords({ records }: { records: RecentRecord[] }) {
  if (records.length === 0)
    return <EmptyState>No records in the last {RECENT_DAYS} days.</EmptyState>;
  return (
    <ol className={styles.list}>
      {records.map((r) => {
        const actor = r.handle ?? r.did;
        return (
          <li key={`${r.did}/${r.collection}/${r.rkey}`}>
            <Link
              className={styles.row}
              href={recordHref(actor, r.collection, r.rkey)}
            >
              <time
                className={styles.time}
                dateTime={new Date(r.time * 1000).toISOString()}
              >
                {stamp(r.time)}
              </time>
              <span className={styles.actor}>{actor}</span>
              <span className={styles.collection}>{r.collection}</span>
              <span className={styles.text}>{r.text}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

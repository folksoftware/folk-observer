import { AppIcon } from "@/components/app-icon";
import { cell } from "@/components/ui/table";
import styles from "./app-cell.module.css";

/** Lines content up with app names, past the icons: the column label, panels. */
export const afterIcon = styles.afterIcon;

/** An app's icon and name, the first cell of app tables; `rank` sits on the icon. */
export function AppCell({
  app,
  rank,
}: {
  app: { name: string; icon: string | null };
  rank?: number;
}) {
  return (
    <span className={styles.app}>
      <AppIcon url={app.icon} size={20} rank={rank} />
      <span className={styles.name}>{app.name}</span>
    </span>
  );
}

/** An app's namespaces, a wide cell: the first is the app page's, the others step back. */
export function NamespaceCell({ app }: { app: { namespaces: string[] } }) {
  const [first, ...rest] = app.namespaces;

  return (
    <span className={`${cell.text} ${cell.faint} ${cell.wide}`}>
      {first}
      {rest.length > 0 && <span className={styles.nsMore}> · {rest.join(" · ")}</span>}
    </span>
  );
}

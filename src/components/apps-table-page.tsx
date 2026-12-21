import { HowCounted, HowCountedButton } from "@/components/how-counted";
import { SiteHeader } from "@/components/site-header";
import { TableFoot } from "@/components/table-foot";
import { TableNav, TableTabsNarrow } from "@/components/table-nav";
import { HiddenTitle } from "@/components/ui/hidden-title";
import { PageShell } from "@/components/ui/page-shell";
import type { AppsTable, Range } from "@/lib/apps/range";

const METHOD_ID = "method";

/** A landing table's page: header with table tabs and range, method popover, the table, its pages. */
export function AppsTablePage({
  table,
  title,
  lede,
  method,
  range,
  rangeHref,
  page,
  pages,
  pageHref,
  through,
  children,
}: {
  table: AppsTable;
  /** The h1, hidden: the lede says it. */
  title: string;
  lede: string;
  /** How it's counted, as list items. */
  method: React.ReactNode;
  range: Range;
  rangeHref: (range: Range) => string;
  page: number;
  pages: number;
  pageHref: (page: number) => string;
  /** The last day of data, `YYYY-MM-DD`. */
  through: string;
  children: React.ReactNode;
}) {
  return (
    <PageShell wide>
      <SiteHeader
        homeHref="/"
        lede={
          <>
            {lede}
            <HowCountedButton id={METHOD_ID} />
          </>
        }
      >
        <TableNav table={table} range={range} rangeHref={rangeHref} />
      </SiteHeader>
      <HowCounted id={METHOD_ID}>{method}</HowCounted>

      <HiddenTitle>{title}</HiddenTitle>
      <TableTabsNarrow table={table} range={range} />
      {children}
      <TableFoot page={page} pages={pages} href={pageHref} through={through} />
    </PageShell>
  );
}

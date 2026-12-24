import { SegmentedNav } from "@/components/ui/segmented-nav";
import { RANGES, type Range, rangeLabel } from "@/lib/apps/range";

/** The time range switch, right in the header; `href` is this page over another range. */
export function RangeNav({ range, href }: { range: Range; href: (range: Range) => string }) {
  return (
    <SegmentedNav
      label="time range"
      neutral
      links={RANGES.map((r) => ({ href: href(r), label: rangeLabel(r), current: r === range }))}
    />
  );
}

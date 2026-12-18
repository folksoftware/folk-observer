import { LONGEST_RANGE } from "./range";

export const DAY = 86_400;

// The longest range plus the range before it, which its change compares against.
export const WINDOW_DAYS = 2 * LONGEST_RANGE;

// UFOs rolls up with a lag: a day counts as complete this long after it ends.
const DAY_LAG = 3 * 3600;

/** 00:00 UTC (unix seconds) of `count` days ending with `last`, oldest first. */
export const daysEnding = (last: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => last - (count - 1 - i) * DAY);

/** The latest `count` complete days. */
export const completeDays = (count: number, now = Date.now() / 1000) =>
  daysEnding(Math.floor((now - DAY_LAG) / DAY) * DAY - DAY, count);

/** `YYYY-MM-DD` of a unix-seconds day. */
export const isoDay = (unix: number) =>
  new Date(unix * 1000).toISOString().slice(0, 10);

/** Unix seconds of a `YYYY-MM-DD` day. */
export const unixDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000;

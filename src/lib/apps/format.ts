const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const tenths = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const signed = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

/** `1,234`. */
export const formatCount = (value: number) => whole.format(value);

/** `+12`, `-3`, `0`. */
export const formatDelta = (value: number) => signed.format(value);

/** A ratio as `+12%`. */
export const formatChange = (value: number) => percent.format(value);

/** Averages of small apps are fractions of an account, so keep one decimal below 10. */
export const formatAverage = (value: number) =>
  value === 0 ? "0" : value < 10 ? tenths.format(value) : whole.format(value);

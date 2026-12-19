const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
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

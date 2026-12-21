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

const decimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const share = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 0 });

/** `1,234`. */
export const formatCount = (value: number) => whole.format(value);

/** `4.8` below 10, `<0.1` above 0 but rounding to it, else like `formatCount`. */
export function formatRate(value: number) {
  if (value > 0 && value < 0.05) {
    return "<0.1";
  }

  return (value < 10 ? decimal : whole).format(value);
}

/** A ratio as `12%`; `<1%` when above 0 but rounding to it. */
export const formatShare = (value: number) =>
  value > 0 && value < 0.005 ? "<1%" : share.format(value);

/** `+12`, `-3`, `0`. */
export const formatDelta = (value: number) => signed.format(value);

/** A ratio as `+12%`. */
export const formatChange = (value: number) => percent.format(value);

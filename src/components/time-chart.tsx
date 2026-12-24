"use client";

import { useEffect, useRef } from "react";
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import { isoDay } from "@/lib/apps/days";
import { formatCount } from "@/lib/apps/format";
import styles from "./time-chart.module.css";

// Axis ticks of small scales fall between whole numbers.
const tenths = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const format = (value: number) =>
  Math.abs(value) < 10 ? tenths.format(value) : formatCount(value);

// Days are UTC; uPlot would otherwise split and label them in local time.
const utc = (ts: number) => uPlot.tzDate(new Date(ts * 1e3), "Etc/UTC");
const tickDate = uPlot.fmtDate("{MMM} {D}");

type Size = { width: number; height: number };

type Theme = {
  text: string;
  faint: string;
  bg: string;
  font: string;
};

/** Canvas cannot read CSS variables, so resolve them once from the page. */
function readTheme(el: HTMLElement): Theme {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();

  return {
    text: v("--text"),
    faint: v("--text-faint"),
    bg: v("--bg"),
    font: `11px ${css.fontFamily}`,
  };
}

/** `#rrggbb` (or `#rgb`) at the given opacity. */
function alpha(hex: string, a: number) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));

  if ([r, g, b].some(Number.isNaN)) {
    throw new Error(`not a hex color: ${hex}`);
  }

  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function element(className: string, text?: string) {
  const el = document.createElement("div");

  el.className = className;

  if (text !== undefined) {
    el.textContent = text;
  }

  return el;
}

/** A tooltip beside the pointer: the day, then its value. */
function tooltip(label: string): uPlot.Plugin {
  let tip: HTMLDivElement;
  const hide = () => {
    tip.style.display = "none";
  };

  return {
    hooks: {
      init: (u) => {
        tip = element(styles.tooltip);
        hide();
        u.over.appendChild(tip);
        u.over.addEventListener("mouseleave", hide);
      },
      setCursor: (u) => {
        const { left = -1, top = -1, idx } = u.cursor;

        if (idx == null || left < 0) {
          return hide();
        }

        const value = u.data[1][idx];
        const row = element(styles.tipRow);

        row.append(
          element(styles.tipValue, value == null ? "-" : format(value)),
          element(styles.tipLabel, label),
        );
        tip.replaceChildren(element(styles.tipDate, isoDay(u.data[0][idx] as number)), row);
        tip.style.display = "";
        // Right of and below the pointer, flipped where it would leave the plot.
        const gap = 12;
        const { offsetWidth: w, offsetHeight: h } = tip;
        const x = left + gap + w > u.over.clientWidth ? left - gap - w : left + gap;
        const y = top + gap + h > u.over.clientHeight ? top - gap - h : top + gap;

        tip.style.transform = `translate(${x}px, ${Math.max(0, y)}px)`;
      },
    },
  };
}

function options(size: Size, theme: Theme, label: string, zero: boolean): uPlot.Options {
  const axis: uPlot.Axis = {
    stroke: theme.faint,
    font: theme.font,
    gap: 6,
    ticks: { show: false },
    grid: { show: false },
    border: { show: false },
  };

  return {
    ...size,
    tzDate: utc,
    padding: [12, 8, 0, 0],
    legend: { show: false },
    cursor: {
      y: false,
      drag: { x: false, y: false, setScale: false },
      // Snap the line to the hovered day; uPlot parks the cursor at -10 when
      // the pointer is away, which must stay off the plot.
      move: (u, left, top) =>
        left < 0 ? [left, top] : [u.valToPos(u.data[0][u.posToIdx(left)] as number, "x"), top],
      points: {
        size: 7,
        width: 2,
        fill: theme.text,
        stroke: theme.bg,
      },
    },
    scales: {
      x: { time: true },
      y: zero ? { range: (_, __, max) => [0, max > 0 ? max * 1.1 : 1] } : {},
    },
    series: [
      {},
      {
        stroke: theme.text,
        width: 1.5,
        points: { show: false },
        fill: (u) => {
          const { top, height } = u.bbox;
          const g = u.ctx.createLinearGradient(0, top, 0, top + height);

          g.addColorStop(0, alpha(theme.text, 0.14));
          g.addColorStop(1, alpha(theme.text, 0));

          return g;
        },
      },
    ],
    axes: [
      {
        ...axis,
        space: 70,
        size: 24,
        values: (_, splits) => splits.map((s) => tickDate(utc(s)).toLowerCase()),
      },
      {
        ...axis,
        space: 36,
        grid: {
          show: true,
          stroke: alpha(theme.text, 0.07),
          width: 1,
          dash: [2, 4],
        },
        values: (_, splits) => splits.map(format),
        size: (_, values) => (values ? Math.max(...values.map((v) => v.length)) * 7 + 10 : 40),
      },
    ],
    plugins: [tooltip(label)],
  };
}

const sizeOf = (el: HTMLElement): Size => ({
  width: el.clientWidth,
  height: el.clientHeight,
});

/**
 * One value per day on a uPlot canvas, filling a column flex parent.
 * `zero` starts the scale at 0; without it the scale spans the values, for
 * counts that only ever grow by a little.
 */
export function TimeChart({
  days,
  values,
  label,
  zero = true,
}: {
  /** Unix seconds, 00:00 UTC, one per value. */
  days: number[];
  values: number[];
  /** Names the value in the tooltip. */
  label: string;
  zero?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;

    if (!el) {
      return;
    }

    const chart = new uPlot(options(sizeOf(el), readTheme(el), label, zero), [days, values], el);
    const resize = new ResizeObserver(() => chart.setSize(sizeOf(el)));

    resize.observe(el);

    return () => {
      resize.disconnect();
      chart.destroy();
    };
  }, [days, values, label, zero]);

  const max = Math.max(...values);
  const min = Math.min(...values);

  return (
    <div
      ref={ref}
      className={styles.chart}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- uPlot draws its canvas inside
      role="img"
      aria-label={`${label} per day, ${isoDay(days[0] as number)} to ${isoDay(days.at(-1) as number)}: ${format(min)} to ${format(max)}`}
    />
  );
}

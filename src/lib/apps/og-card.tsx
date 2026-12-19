import { BG, DIM, OG_SIZE, OgFrame, OgWordmark, TEXT } from "@/lib/og";
import { DEFAULT_RANGE } from "./range";
import type { UsageApp } from "./usage";

export const ICON_PX = 128;

const LAYER = { position: "absolute", top: 0, left: 0, ...OG_SIZE } as const;
// Over BG, the same as a flat 88% BG overlay: text reads alike anywhere on it.
const HERO_OPACITY = 0.12;
const UNDER_LINE_OPACITY = 0.55;
// Clear of the wordmark above and the name below.
const TREND = { top: 150, bottom: 400 };

/** One line across the card, zero to peak; the card is darker below it. */
function TrendLine({ values }: { values: number[] }) {
  const { width, height } = OG_SIZE;
  const scale = Math.max(...values, 1);
  const x = (i: number) => (i * width) / (values.length - 1);
  const y = (v: number) => TREND.bottom - (v / scale) * (TREND.bottom - TREND.top);
  const line = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={LAYER}>
      <polygon
        points={`0,${height} ${line} ${width},${height}`}
        fill={BG}
        fillOpacity={UNDER_LINE_OPACITY}
      />
      <polyline
        points={line}
        fill="none"
        stroke={TEXT}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** An app's card: hero background, trend line, icon, name, tagline. Images are data URIs. */
export function AppOgCard({
  app,
  tagline,
  hero,
  icon,
}: {
  app: UsageApp;
  tagline: string | null;
  hero: string | null;
  icon: string | null;
}) {
  return (
    <OgFrame>
      {hero ? (
        // oxlint-disable-next-line nextjs/no-img-element -- Satori renders raw img only
        <img src={hero} alt="" style={{ ...LAYER, opacity: HERO_OPACITY }} />
      ) : null}
      <TrendLine values={app.daily.slice(-DEFAULT_RANGE)} />

      <OgWordmark size={30} />

      <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
        {icon ? (
          // oxlint-disable-next-line nextjs/no-img-element -- Satori renders raw img only
          <img src={icon} width={ICON_PX} height={ICON_PX} alt="" style={{ flexShrink: 0 }} />
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
          <div style={{ display: "flex", fontSize: 64, lineHeight: 1.1, letterSpacing: -1 }}>
            {app.name}
          </div>
          {tagline ? (
            <div
              style={{ display: "block", fontSize: 28, lineHeight: 1.35, color: DIM, lineClamp: 2 }}
            >
              {tagline}
            </div>
          ) : null}
        </div>
      </div>
    </OgFrame>
  );
}

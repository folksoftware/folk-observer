import type { ReactElement } from "react";
import { SITE_NAME } from "./seo";

/**
 * Shared frame for every generated OG card. Satori only implements a subset of
 * CSS - flexbox only, no grid, and every element with children needs an
 * explicit `display`. Keep the markup boring.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const BG = "#121113";
const RAISED = "#1a191b";
const BORDER = "#262626";
const TEXT = "#fafafa";
const DIM = "#a1a1aa";
const FAINT = "#71717a";
const GRASS = "#a1e770";

const ART_SIZE = 300;

/**
 * Long DIDs and NSIDs would otherwise overflow the card. Art takes ~a third of
 * the width, so the same string has to step down a size sooner beside one.
 */
function titleSize(title: string, withArt: boolean): number {
  const length = withArt ? title.length * 1.5 : title.length;

  if (length <= 18) {
    return 92;
  }

  if (length <= 28) {
    return 72;
  }

  if (length <= 40) {
    return 56;
  }

  if (length <= 56) {
    return 44;
  }

  return 36;
}

export type OgCardProps = {
  /** Small uppercase label naming the kind of thing being shown. */
  eyebrow: string;
  title: string;
  subtitle?: string;
  /** Short facts rendered as pills along the bottom. */
  chips?: string[];
  /** Highlights the first chip, e.g. to mark a FOLK lexicon. */
  accentFirstChip?: boolean;
  /**
   * Optional artwork for the right of the card, as a data URI. Satori inlines
   * whatever it is handed without decoding it, so callers must pre-fetch and
   * normalise the bytes rather than passing a remote URL.
   */
  art?: string;
};

export function OgCard({
  eyebrow,
  title,
  subtitle,
  chips,
  accentFirstChip = false,
  art,
}: OgCardProps): ReactElement {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: BG,
        color: TEXT,
        padding: "64px 72px",
        position: "relative",
      }}
    >
      {/* Top hairline: the one bit of brand colour that survives thumbnailing. */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: 8,
          display: "flex",
          background: GRASS,
        }}
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          fontSize: 24,
          letterSpacing: 4,
          color: FAINT,
          textTransform: "uppercase",
        }}
      >
        <div style={{ display: "flex", color: DIM }}>{SITE_NAME}</div>
        <div style={{ display: "flex" }}>{eyebrow}</div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 56,
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            maxWidth: art ? 700 : 1010,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: titleSize(title, Boolean(art)),
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: -1,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                display: "flex",
                fontSize: 28,
                lineHeight: 1.4,
                color: DIM,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
        {art ? (
          // oxlint-disable-next-line nextjs/no-img-element -- Satori renders raw img only
          <img
            src={art}
            width={ART_SIZE}
            height={ART_SIZE}
            alt=""
            style={{ objectFit: "contain", flexShrink: 0 }}
          />
        ) : null}
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
        {chips?.map((chip, index) => {
          const accent = accentFirstChip && index === 0;

          return (
            <div
              key={chip}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 20px",
                borderRadius: 999,
                border: `1px solid ${accent ? GRASS : BORDER}`,
                background: accent ? "rgba(161, 231, 112, 0.12)" : RAISED,
                color: accent ? GRASS : DIM,
                fontSize: 24,
              }}
            >
              {chip}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Rendered when the repo, collection, or record could not be read. */
export function OgFallback(eyebrow: string, detail: string): ReactElement {
  return (
    <OgCard
      eyebrow={eyebrow}
      title={SITE_NAME}
      subtitle={detail}
      chips={["atproto", "read-only"]}
    />
  );
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";
import { SITE_NAME } from "./seo";

/**
 * Shared frame for every generated OG card. Satori only implements a subset of
 * CSS - flexbox only, no grid, and every element with children needs an
 * explicit `display`. Keep the markup boring.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

export const BG = "#121113";
export const TEXT = "#fafafa";
export const DIM = "#a1a1aa";

const RAISED = "#1a191b";
const BORDER = "#262626";
const FAINT = "#71717a";
const GRASS = "#a1e770";

// Literal paths, so output file tracing ships them; read on first use, as
// pages import this module for OG_SIZE. Why these two: src/fonts/README.md.
const loadFonts = async () => {
  const [geist, geistPixel] = await Promise.all([
    readFile(join(process.cwd(), "src/fonts/Geist-Regular.ttf")),
    readFile(join(process.cwd(), "src/fonts/GeistPixel-Uppercase.ttf")),
  ]);

  return [
    { name: "Geist", data: geist },
    { name: "Geist Pixel", data: geistPixel },
  ];
};
let fonts: ReturnType<typeof loadFonts> | undefined;

/** An OG card as a PNG response, with the fonts every card uses. */
export async function ogResponse(element: ReactElement): Promise<ImageResponse> {
  fonts ??= loadFonts();

  return new ImageResponse(element, { ...OG_SIZE, fonts: await fonts });
}

/** The card's box: padded column, top and bottom rows pushed to the edges. */
export function OgFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: BG,
        color: TEXT,
        fontFamily: "Geist",
        position: "relative",
      }}
    >
      {children}
    </div>
  );
}

/**
 * The site wordmark (`components/wordmark.tsx`): same face, tracking and doubled stroke.
 * `domain` spells it as the domain, FOLK.OBSERVER.
 */
export function OgWordmark({ size, domain = false }: { size: number; domain?: boolean }) {
  const words = domain ? ["FOLK.OBSERVER"] : ["FOLK", "OBSERVER"];

  return (
    <div
      style={{
        display: "flex",
        gap: size * 0.5,
        fontFamily: "Geist Pixel",
        fontSize: size,
        lineHeight: 1,
        letterSpacing: size * 0.055,
        color: TEXT,
        WebkitTextStroke: `${size * 0.076}px ${TEXT}`,
      }}
    >
      {words.map((word) => (
        <div key={word} style={{ display: "flex" }}>
          {word}
        </div>
      ))}
    </div>
  );
}

/** The site's own card: the domain wordmark, centred, over one line of text. */
export function OgSiteCard({ subtitle }: { subtitle: string }): ReactElement {
  return (
    <OgFrame>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flexGrow: 1,
          gap: 32,
        }}
      >
        <OgWordmark size={112} domain />
        <div style={{ display: "flex", fontSize: 32, lineHeight: 1.4, color: DIM }}>{subtitle}</div>
      </div>
    </OgFrame>
  );
}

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
    <OgFrame>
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
        <OgWordmark size={30} />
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
    </OgFrame>
  );
}

/** Rendered when the repo, collection, or record could not be read. */
export function OgFallback({ eyebrow, detail }: { eyebrow: string; detail: string }) {
  return (
    <OgCard
      eyebrow={eyebrow}
      title={SITE_NAME}
      subtitle={detail}
      chips={["atproto", "read-only"]}
    />
  );
}

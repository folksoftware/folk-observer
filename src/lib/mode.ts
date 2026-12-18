/** Nerd is the full repo view; artist is the player alone. */
export type Mode = "nerd" | "artist";

export const DEFAULT_MODE: Mode = "nerd";

/** Valueless flag, so the artist view is just `/folk?faaah`. */
export const ARTIST_PARAM = "faaah";

export function parseMode(
  params: Record<string, string | string[] | undefined>,
): Mode {
  return ARTIST_PARAM in params ? "artist" : DEFAULT_MODE;
}

/** The FOLK landing: search plus lexicons and repos, or players in artist mode. */
export function folkHref(mode: Mode): string {
  return mode === "artist" ? `/folk?${ARTIST_PARAM}` : "/folk";
}

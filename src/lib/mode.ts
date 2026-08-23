/** Nerd is the full repo view; artist is the player alone. */
export type Mode = "nerd" | "artist";

export const DEFAULT_MODE: Mode = "nerd";

/** Valueless flag, so the artist view is just `/?faaah`. */
export const ARTIST_PARAM = "faaah";

export function parseMode(
  params: Record<string, string | string[] | undefined>,
): Mode {
  return ARTIST_PARAM in params ? "artist" : DEFAULT_MODE;
}

export function homeHref(mode: Mode): string {
  return mode === "artist" ? `/?${ARTIST_PARAM}` : "/";
}

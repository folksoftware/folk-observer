/** Nerd is the full repo view; artist is the player alone. */
export type Mode = "nerd" | "artist";

export const DEFAULT_MODE: Mode = "nerd";

export function parseMode(value: string | string[] | undefined): Mode {
  return value === "artist" ? "artist" : DEFAULT_MODE;
}

export function homeHref(mode: Mode): string {
  return mode === "artist" ? "/?mode=artist" : "/";
}

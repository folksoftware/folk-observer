import { registerCustomTheme } from "@pierre/diffs";
import { FOLK_YUREI, folkYurei } from "@/lib/folk-yurei";

/**
 * The theme has to exist in whichever runtime resolves it, and there are two:
 * the server runs preloadFile() and the browser hydrates <File>. Both import
 * this module, so both register. registerCustomTheme() swallows duplicate
 * registrations but logs to console.error when it does, hence the guard.
 */
let registered = false;

export function registerFolkYurei(): string {
  if (!registered) {
    registerCustomTheme(FOLK_YUREI, async () => folkYurei);
    registered = true;
  }

  return FOLK_YUREI;
}

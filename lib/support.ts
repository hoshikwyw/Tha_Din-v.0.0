/** Only https links are ever rendered as buttons; anything else is dropped. */
export const safeLink = (url?: string | null): string | null => {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
};

/**
 * What the support button should say, worked out from where the link goes.
 *
 * The site stores one support link and does not care which service it is —
 * which service can actually pay out depends on the owner's country, so
 * nothing here is tied to a particular one.
 */
export const supportLabel = (url: string): string => {
  let host = "";
  let pathname = "";
  try {
    ({ hostname: host, pathname } = new URL(url));
  } catch {
    return "Support my work";
  }
  host = host.replace(/^www\./, "");

  if (host === "buymeacoffee.com" || host === "coff.ee") return "Buy me a coffee";
  if (host === "ko-fi.com") return "Support me on Ko-fi";
  if (host === "github.com" && pathname.startsWith("/sponsors")) return "Sponsor on GitHub";
  if (host === "patreon.com") return "Support me on Patreon";
  return "Support my work";
};

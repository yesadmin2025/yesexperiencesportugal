/** Only expose stored review links whose HTTPS destination matches the stated platform.
 * A source URL can be a listing rather than an individual review; do not imply otherwise.
 */
const HOSTS: Readonly<Record<string, readonly string[]>> = {
  tripadvisor: ["tripadvisor.com", "tripadvisor.pt", "tripadvisor.co.uk", "tripadvisor.fr", "tripadvisor.es", "tripadvisor.de", "tripadvisor.it", "tripadvisor.ca", "tripadvisor.com.au"],
  viator: ["viator.com"],
  getyourguide: ["getyourguide.com", "getyourguide.pt", "getyourguide.co.uk", "getyourguide.de", "getyourguide.fr", "getyourguide.es"],
  google: ["google.com", "google.pt", "maps.app.goo.gl", "g.page"],
};

export function reviewSourceUrl(source: string, value: string | null | undefined): string | null {
  if (!value || !Object.prototype.hasOwnProperty.call(HOSTS, source)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    return HOSTS[source].some((domain) => host === domain || host === `www.${domain}` || (source === "google" && host === `maps.${domain}`)) ? url.href : null;
  } catch {
    return null;
  }
}

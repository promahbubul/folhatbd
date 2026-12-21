const KEY = "folhat-utm";
const MAX_AGE = 30 * 86_400_000; // এর বেশি পুরোনো অ্যাডের হিসাবে অর্ডার যায় না

export const track = (event, data, eventID) =>
  window.fbq?.("track", event, data, eventID ? { eventID } : undefined);

// অ্যাডের লিংকের utm মনে রাখে, যাতে পরে অর্ডার করলেও উৎস জানা যায়
export function saveAttribution() {
  const q = new URLSearchParams(window.location.search);
  const source = q.get("utm_source") ?? (q.has("fbclid") ? "facebook" : null);
  if (!source) return;
  localStorage.setItem(KEY, JSON.stringify({ utmSource: source.slice(0, 190), utmCampaign: q.get("utm_campaign")?.slice(0, 190), at: Date.now() }));
}

const cookie = (name) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];

export function getAttribution() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {}
  const { at, ...utm } = saved;
  return { ...(Date.now() - at < MAX_AGE && utm), fbp: cookie("_fbp"), fbc: cookie("_fbc") };
}

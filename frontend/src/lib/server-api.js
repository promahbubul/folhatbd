import "server-only";
import { cache } from "react";

const BACKEND = process.env.BACKEND_URL ?? "http://localhost:5000";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// দাম ও স্টক সবসময় টাটকা চাই, তাই cache নেই। একই রিকোয়েস্টে দুবার ডাকলে একবারই যায়।
export const get = cache(async (path) => {
  const res = await fetch(`${BACKEND}/api${path}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Backend ${res.status}: ${path}`);
  return res.json();
});

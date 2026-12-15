// Daily Reel: posts the day's videos from unicornergame.lol/reels/queue.json to Instagram (Amsterdam time).
// An entry posts at its "time" ("17:00"), or at 14:30 when it has none, so a day can have more than one video.
// An entry with "type": "story" posts its file (a JPEG) as an Instagram story instead of a Reel; "type": "image" posts it
// to the feed as a photo (with its caption).
// An entry with "account": "es" posts to the Spanish account (secrets IG_TOKEN_ES and, for an EAA… token, IG_USER_ID_ES);
// without it, to the main account. Its posted-state keys carry the account: 'reel:es:<date>@<time>'.
// Runs every 10 minutes (supabase/daily_reel.sql). Once an entry's time has come and it hasn't gone out, it asks
// Instagram to fetch the video, waits until Instagram has processed it (over one or more runs), then publishes it.
// Each entry posts at most once (public.ig_state keeps 'reel:<date>' for 14:30 and 'reel:<date>@<time>' for the others).
// Uses the same secrets as birthday-replies: IG_TOKEN (needs instagram_content_publish) and IG_USER_ID.
// DRY_RUN_REELS = "1" makes it only say what it would post.
// Deploy with "Verify JWT" ON.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// each account: its token, and for Facebook-login (EAA…) tokens its Instagram user ID
const ACCOUNTS: Record<string, { token: string; user: string }> = {
  main: { token: Deno.env.get("IG_TOKEN") || "", user: Deno.env.get("IG_USER_ID") || "" },
  es: { token: Deno.env.get("IG_TOKEN_ES") || "", user: Deno.env.get("IG_USER_ID_ES") || "" },
};
let TOKEN = "", FB = false, API = "", ME = "";
const useAccount = (a: string) => { const x = ACCOUNTS[a] || ACCOUNTS.main; TOKEN = x.token; FB = TOKEN.startsWith("EAA"); API = FB ? "https://graph.facebook.com/v23.0" : "https://graph.instagram.com/v27.0"; ME = FB ? x.user : "me"; return x };
const DRY = Deno.env.get("DRY_RUN_REELS") === "1";
const SITE = "https://unicornergame.lol/reels/";

async function ig(path: string, method = "GET", params: Record<string, string> = {}) {
  const q = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = await fetch(`${API}${path}${method === "GET" ? "?" + q : ""}`, method === "GET" ? {} : { method, body: q });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Instagram ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
const getState = async (k: string) => (await db.from("ig_state").select("value").eq("key", k).maybeSingle()).data?.value as string | undefined;
const setState = (k: string, v: string) => db.from("ig_state").upsert({ key: k, value: v, updated_at: new Date().toISOString() });

Deno.serve(async () => {
  try {
    const now = new Date(), parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
    const day = `${parts.year}-${parts.month}-${parts.day}`, hm = `${parts.hour}:${parts.minute}`;
    const queue: { date: string; time?: string; type?: string; file: string; caption?: string; account?: string }[] = await (await fetch(SITE + "queue.json", { cache: "no-store" })).json();
    const due = queue.filter((x) => x.date === day && (x.time || "14:30") <= hm).sort((x, y) => (x.time || "14:30").localeCompare(y.time || "14:30"));
    if (!due.length) return Response.json({ day, wait: "nothing due yet" });
    // the first of today's due entries that hasn't been posted (one at a time: a video can take more than one run)
    let item = null as null | (typeof due)[number], key = "", st: string | undefined;
    for (const x of due) {
      const k = "reel:" + (x.account && x.account !== "main" ? x.account + ":" : "") + day + ((x.time || "14:30") === "14:30" ? "" : "@" + x.time), v = await getState(k);
      if (v !== "posted") { item = x; key = k; st = v; break }
    }
    if (!item) return Response.json({ day, done: "everything due today is posted" });
    if (DRY) return Response.json({ day, dry: true, would_post: item });
    useAccount(item.account || "main");
    if (!TOKEN || (FB && !ME)) throw new Error(`token / user ID secrets missing for account "${item.account || "main"}"`);

    // step 1: hand Instagram the video (once); step 2: wait for it to be processed; step 3: publish
    let container = st && st.startsWith("container:") ? st.slice(10) : "";
    if (!container) {
      const c = item.type === "story"
        ? await ig(`/${ME}/media`, "POST", { media_type: "STORIES", image_url: SITE + encodeURIComponent(item.file) })
        : item.type === "image"
        ? await ig(`/${ME}/media`, "POST", { image_url: SITE + encodeURIComponent(item.file), caption: item.caption || "" })
        : await ig(`/${ME}/media`, "POST", { media_type: "REELS", video_url: SITE + encodeURIComponent(item.file), caption: item.caption || "", share_to_feed: "true" });
      container = c.id;
      await setState(key, "container:" + container);
    }
    for (let i = 0; i < 12; i++) {
      const s = await ig(`/${container}`, "GET", { fields: "status_code,status" });
      if (s.status_code === "FINISHED") {
        const p = await ig(`/${ME}/media_publish`, "POST", { creation_id: container });
        await setState(key, "posted");
        await setState(key + ":media", p.id);
        return Response.json({ day, account: item.account || "main", posted: item.file, media: p.id });
      }
      if (s.status_code === "ERROR" || s.status_code === "EXPIRED") {
        await setState(key, "");   // start again on the next run
        throw new Error(`Instagram could not process the video: ${JSON.stringify(s)}`);
      }
      await new Promise((r) => setTimeout(r, 10000));
    }
    return Response.json({ day, processing: container, note: "Instagram is still processing; publishing on the next run" });
  } catch (e) {
    return Response.json({ error: String((e as Error).message || e) }, { status: 500 });
  }
});

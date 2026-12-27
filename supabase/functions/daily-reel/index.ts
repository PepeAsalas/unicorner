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
// Each account is handled on its own, so trouble with one never holds up the other; a video Instagram refuses 4 times is given up.
// {"status":true} posts nothing: it answers with what went out (links), what is stuck and what comes next.
// {"stats":true,"key":"…"} posts nothing either: views, reach, likes, comments, saves and shares of each posted video of the last
// "days" (14). The key is checked against public.feedback_keys (scripts/fetch_reels.py sends it), so the numbers stay private.
// The numbers beyond likes and comments need instagram_manage_insights (EAA… tokens) or instagram_business_manage_insights.
// DRY_RUN_REELS = "1" makes it only say what it would post.
// Deploy with "Verify JWT" ON.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { createHash } from "node:crypto";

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

type Item = { date: string; time?: string; type?: string; file: string; caption?: string; account?: string };
const at = (x: Item) => x.time || "14:30", acc = (x: Item) => x.account || "main";
const keyOf = (x: Item) => "reel:" + (acc(x) !== "main" ? acc(x) + ":" : "") + x.date + (at(x) === "14:30" ? "" : "@" + at(x));
const say = (e: unknown) => String((e as Error).message || e).replace(/access_token=[^&\s"]+/g, "access_token=…");
const MAX_TRIES = 4;

Deno.serve(async (req: Request) => {
  try {
    const body = await req.json().catch(() => ({}));
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((p) => [p.type, p.value]));
    const day = `${parts.year}-${parts.month}-${parts.day}`, hm = `${parts.hour}:${parts.minute}`;
    const queue: Item[] = await (await fetch(SITE + "queue.json", { cache: "no-store" })).json();
    const order = (x: Item, y: Item) => (x.date + at(x)).localeCompare(y.date + at(y));

    if (body?.status) {
      const from = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10), recent = [], next = [];
      for (const x of queue.filter((x) => x.date >= from && (x.date < day || (x.date === day && at(x) <= hm))).sort(order)) {
        const k = keyOf(x), v = await getState(k), r: Record<string, unknown> = { when: `${x.date} ${at(x)}`, account: acc(x), file: x.file, state: v || "not posted", error: (await getState(k + ":error")) || undefined };
        const m = v === "posted" ? await getState(k + ":media") : "";
        if (m) { useAccount(acc(x)); try { r.link = (await ig(`/${m}`, "GET", { fields: "permalink" })).permalink } catch (e) { r.link = say(e) } }
        recent.push(r);
      }
      for (const x of queue.filter((x) => x.date > day || (x.date === day && at(x) > hm)).sort(order).slice(0, 6)) next.push({ when: `${x.date} ${at(x)}`, account: acc(x), file: x.file });
      return Response.json({ version: "stats-1", now: `${day} ${hm}`, dry: DRY, recent, next });
    }

    if (body?.stats) {
      const hash = createHash("md5").update(String(body.key || "")).digest("hex");
      const { data: ok } = await db.from("feedback_keys").select("hash").eq("hash", hash).maybeSingle();
      if (!body.key || !ok) return Response.json({ error: "not allowed" }, { status: 403 });
      const days = Math.min(60, Math.max(1, Number(body.days) || 14)), from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10), videos: Record<string, unknown>[] = [];
      const numbers = async (m: string, metric: string) => Object.fromEntries(((await ig(`/${m}/insights`, "GET", { metric })).data || []).map((d: any) => [d.name, d.values?.[0]?.value ?? d.total_value?.value]));
      for (const x of queue.filter((x) => x.type !== "story" && x.date >= from && (x.date < day || (x.date === day && at(x) <= hm))).sort(order)) {
        const k = keyOf(x), m = (await getState(k)) === "posted" ? await getState(k + ":media") : "", v: Record<string, unknown> = { when: `${x.date} ${at(x)}`, account: acc(x), file: x.file };
        videos.push(v);
        if (!m) { v.error = "not posted"; continue }
        useAccount(acc(x));
        await Promise.all([
          ig(`/${m}`, "GET", { fields: "permalink,like_count,comments_count" }).then((j) => { v.link = j.permalink; v.likes = j.like_count; v.comments = j.comments_count }).catch((e) => { v.error = say(e) }),
          numbers(m, "views,reach,saved,shares").then((n) => Object.assign(v, n)).catch((e) => { v.insights_error = say(e) }),
          numbers(m, "ig_reels_avg_watch_time").then((n) => Object.assign(v, n)).catch(() => {}),
          numbers(m, "reels_skip_rate").then((n) => Object.assign(v, n)).catch(() => {}),
          db.from("ig_replies").select("comment_id", { count: "exact", head: true }).eq("media_id", m).eq("dry", false).not("reply", "is", null).then(({ count }) => { v.bot_replies = count }),
        ]);
      }
      return Response.json({ version: "stats-1", now: `${day} ${hm}`, videos });
    }

    const due = queue.filter((x) => x.date === day && at(x) <= hm).sort(order);
    if (!due.length) return Response.json({ day, wait: "nothing due yet" });
    // the first of today's due entries of each account that hasn't been posted
    const todo: { item: Item; key: string; st: string; container: string }[] = [];
    for (const item of due) {
      if (todo.some((t) => acc(t.item) === acc(item))) continue;
      const key = keyOf(item), st = (await getState(key)) || "";
      if (st !== "posted" && st !== "given up") todo.push({ item, key, st, container: st.startsWith("container:") ? st.slice(10) : "" });
    }
    if (!todo.length) return Response.json({ day, done: "everything due today is posted" });
    if (DRY) return Response.json({ day, dry: true, would_post: todo.map((t) => t.item) });

    const out: Record<string, unknown>[] = [];
    let open = [...todo];
    const drop = async (t: (typeof todo)[number], e: unknown) => { open = open.filter((x) => x !== t); await setState(t.key + ":error", say(e)); out.push({ account: acc(t.item), file: t.item.file, error: say(e) }) };
    // step 1: hand Instagram each video (once)
    for (const t of todo) {
      try {
        useAccount(acc(t.item));
        if (!TOKEN || (FB && !ME)) throw new Error(`token / user ID secrets missing for account "${acc(t.item)}"`);
        if (t.container) continue;
        const url = SITE + encodeURIComponent(t.item.file), caption = t.item.caption || "";
        t.container = (await ig(`/${ME}/media`, "POST", t.item.type === "story" ? { media_type: "STORIES", image_url: url } : t.item.type === "image" ? { image_url: url, caption } : { media_type: "REELS", video_url: url, caption, share_to_feed: "true" })).id;
        await setState(t.key, "container:" + t.container);
      } catch (e) { await drop(t, e) }
    }
    // steps 2 and 3: wait until Instagram has processed it, then publish
    for (let i = 0; i < 11 && open.length; i++) {
      if (i) await new Promise((r) => setTimeout(r, 10000));
      for (const t of [...open]) {
        try {
          useAccount(acc(t.item));
          const s = await ig(`/${t.container}`, "GET", { fields: "status_code,status" });
          if (s.status_code === "FINISHED") {
            const p = await ig(`/${ME}/media_publish`, "POST", { creation_id: t.container });
            await setState(t.key, "posted");
            await setState(t.key + ":media", p.id);
            open = open.filter((x) => x !== t);
            out.push({ account: acc(t.item), posted: t.item.file, media: p.id });
          } else if (s.status_code === "ERROR" || s.status_code === "EXPIRED") {
            const n = Number((await getState(t.key + ":tries")) || 0) + 1;
            await setState(t.key + ":tries", String(n));
            await setState(t.key, n >= MAX_TRIES ? "given up" : "");   // start again on the next run
            throw new Error(`Instagram could not process the video (try ${n}): ${JSON.stringify(s)}`);
          }
        } catch (e) { await drop(t, e) }
      }
    }
    for (const t of open) out.push({ account: acc(t.item), file: t.item.file, processing: t.container, note: "publishing on the next run" });
    return Response.json({ day, results: out }, { status: out.some((o) => o.error) ? 500 : 200 });
  } catch (e) {
    return Response.json({ error: say(e) }, { status: 500 });
  }
});

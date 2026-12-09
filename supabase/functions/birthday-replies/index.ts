// Birthday bot: replies to Instagram comments that give a birthday ("15 September", "15/09", "15 de septiembre"…)
// with famous footballers born that day. Runs every 10 minutes (supabase/birthday_bot.sql schedules it).
//
// Only looks at posts from the last 30 days whose caption contains IG_KEYWORD (default "birthday"), replies once per
// comment (and never to one you already answered yourself), skips comments without a date or with a date that could be read both ways (03/04), and stops at
// 20 replies a run and 200 a day. The player list is unicornergame.lol/bot/birthdays.json (Wikidata, best known first).
//
// Secrets (Supabase → Edge Functions → Secrets):
//   IG_TOKEN    the access token from the Meta app. Two kinds work:
//               - Unified login (newer apps): a system-user token that never expires, with instagram_basic +
//                 instagram_manage_comments. Also set IG_USER_ID (the Instagram account's ID from Business settings).
//               - Instagram login (older apps): a 60-day token with instagram_business_basic + instagram_business_manage_comments.
//                 Leave IG_USER_ID unset; the bot renews this token every week.
//   IG_USER_ID  the Instagram account's ID (Unified login only)
//   DRY_RUN     "1" = decide the replies and save them, but don't post anything (start with this on). Remove it to go live.
//   IG_KEYWORD  optional, the word the post caption must contain (default "birthday")
// Deploy with "Verify JWT" ON: the schedule calls it with the project's anon key.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// tokens starting "EAA" are Facebook-login (system-user) tokens and go to graph.facebook.com with the account ID;
// Instagram-login tokens ("IG…") go to graph.instagram.com and work with "me"
const FB_TOKEN = (Deno.env.get("IG_TOKEN") || "").startsWith("EAA");
const IG_USER_ID = FB_TOKEN ? (Deno.env.get("IG_USER_ID") || "") : "";
const IG = FB_TOKEN ? "https://graph.facebook.com/v23.0" : "https://graph.instagram.com/v27.0";
const ME = IG_USER_ID || "me";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const DRY = Deno.env.get("DRY_RUN") === "1";
const KEYWORD = (Deno.env.get("IG_KEYWORD") || "birthday").toLowerCase();
const PER_RUN = 20, PER_DAY = 200;

// ── reading a date ──
const MONTHS: Record<string, [number, string]> = {};
const addM = (lang: string, names: string[][]) => names.forEach((ws, i) => ws.forEach((w) => { if (!MONTHS[w]) MONTHS[w] = [i + 1, lang] }));
addM("en", [["january", "jan"], ["february", "feb"], ["march", "mar"], ["april", "apr"], ["may"], ["june", "jun"], ["july", "jul"], ["august", "aug"], ["september", "sept", "sep"], ["october", "oct"], ["november", "nov"], ["december", "dec"]]);
addM("es", [["enero", "ene"], ["febrero"], ["marzo"], ["abril", "abr"], ["mayo"], ["junio"], ["julio"], ["agosto", "ago"], ["septiembre", "setiembre"], ["octubre"], ["noviembre"], ["diciembre", "dic"]]);
addM("pt", [["janeiro"], ["fevereiro", "fev"], ["marco"], ["abril"], ["maio"], ["junho"], ["julho"], ["agosto"], ["setembro", "set"], ["outubro", "out"], ["novembro"], ["dezembro", "dez"]]);
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const ok = (m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= DAYS[m - 1];
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const ES_WORDS = /\b(cumple|cumpleanos|nac[ií]|naci|mi|el|de|y|soy)\b/, PT_WORDS = /\b(aniversario|nasci|meu|eu|dia|sou)\b/;

// [month, day, language] or null if there's no date, or it could be read two ways
function readDate(text: string): [number, number, string] | null {
  const t = norm(text).replace(/(\d+)(st|nd|rd|th|º|°|o|a)\b/g, "$1");
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  const nums = words.filter((w) => /^\d{1,2}$/.test(w)).map(Number);
  const mw = words.find((w) => MONTHS[w] && (w.length > 3 || /^(jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic|fev|set|out|dez|may)$/.test(w)));
  if (mw) {
    // "out"/"set"/"mar" are also ordinary words: only count them as months next to a number
    const i = words.indexOf(mw), near = [words[i - 1], words[i + 1], words[i - 2]].some((w) => w && /^\d{1,2}$/.test(w));
    if (["out", "set", "mar", "may", "dec"].includes(mw) && !near) return null;
    const [m, lang] = MONTHS[mw], d = nums.find((n) => n >= 1 && n <= 31);
    return d && ok(m, d) ? [m, d, lang] : null;
  }
  const m = t.match(/\b(\d{1,2})\s*[/.\-]\s*(\d{1,2})\b/);
  if (!m) return null;
  const a = +m[1], b = +m[2], dayFirst = ok(b, a), monthFirst = ok(a, b);
  const lang = ES_WORDS.test(t) ? "es" : PT_WORDS.test(t) ? "pt" : "en";
  if (dayFirst && monthFirst && a !== b) return null;   // 03/04: 3 April or 4 March? skip rather than guess
  if (dayFirst) return [b, a, lang];
  if (monthFirst) return [a, b, lang];
  return null;
}

// ── the reply ──
const MN: Record<string, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  pt: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
};
const AND: Record<string, string> = { en: "and", es: "y", pt: "e" };
const TPL: Record<string, ((d: string, n: string) => string)[]> = {
  en: [(d, n) => `${d}! You share a birthday with ${n} 🎂⚽ Not a bad team.`, (d, n) => `Happy birthday! 🎂 Born on ${d}, same as ${n} ⚽`, (d, n) => `${d}: same birthday as ${n} ⚽🎂 Great company!`],
  es: [(d, n) => `¡${d}! Compartes cumpleaños con ${n} 🎂⚽ Vaya equipazo.`, (d, n) => `¡Feliz cumple! 🎂 El ${d} nacieron ${n} ⚽`, (d, n) => `${d}: mismo cumpleaños que ${n} ⚽🎂 ¡Buena compañía!`],
  pt: [(d, n) => `${d}! Você faz aniversário no mesmo dia que ${n} 🎂⚽ Que timaço.`, (d, n) => `Feliz aniversário! 🎂 Em ${d} nasceram ${n} ⚽`, (d, n) => `${d}: mesmo aniversário de ${n} ⚽🎂 Boa companhia!`],
};
// the list is best known first; a player the commenter already named ("born the same day as Panenka") leads the reply
function reply(m: number, d: number, lang: string, list: [string, number, boolean][], seed: string, comment = ""): string | null {
  const c = " " + norm(comment).replace(/[^a-z0-9]+/g, " ") + " ";
  const named = list.filter((p) => { const w = norm(p[0]).replace(/[^a-z0-9 ]+/g, " ").split(" ").filter(Boolean), last = w[w.length - 1] || "";
    return c.includes(" " + w.join(" ") + " ") || (last.length >= 4 && c.includes(" " + last + " ")) });
  const names = [...new Set([...named, ...list].map((p) => p[0]))].slice(0, 3);
  if (names.length < 2) return null;
  const last = names.pop()!, joined = `${names.join(", ")} ${AND[lang]} ${last}`;
  const date = lang === "en" ? `${d} ${MN.en[m - 1]}` : lang === "es" ? `${d} de ${MN.es[m - 1]}` : `${d} de ${MN.pt[m - 1]}`;
  const t = TPL[lang], k = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % t.length;
  return t[k](date.charAt(0).toUpperCase() + date.slice(1), joined);
}

// ── Instagram ──
async function ig(path: string, token: string, init?: RequestInit) {
  const sep = path.includes("?") ? "&" : "?";
  const r = await fetch(`${IG}${path}${sep}access_token=${encodeURIComponent(token)}`, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Instagram ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
async function token(): Promise<string> {
  const { data } = await db.from("ig_state").select("key,value,updated_at").in("key", ["token"]);
  const row = data?.[0];
  let t = row?.value || Deno.env.get("IG_TOKEN") || "";
  if (!t) throw new Error("IG_TOKEN secret is missing");
  if (FB_TOKEN) { if (!IG_USER_ID) throw new Error("This token needs the IG_USER_ID secret too"); return t }   // a system-user token never expires
  // renew once a week (the token must be at least a day old; it lasts 60 days)
  const age = row ? Date.now() - Date.parse(row.updated_at) : Infinity;
  if (age > 7 * 864e5) {
    try {
      const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(t)}`);
      const j = await r.json();
      if (r.ok && j.access_token) { t = j.access_token; await db.from("ig_state").upsert({ key: "token", value: t, updated_at: new Date().toISOString() }) }
    } catch (_) { /* keep the old one; it still works until it runs out */ }
  }
  return t;
}

Deno.serve(async () => {
  try {
    const birthdays: Record<string, [string, number, boolean][]> = await (await fetch("https://unicornergame.lol/bot/birthdays.json")).json();
    const tk = await token();
    const me = await ig(`/${ME}?fields=username`, tk);
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count: today } = await db.from("ig_replies").select("comment_id", { count: "exact", head: true }).gte("created_at", since).eq("dry", DRY);
    let budget = Math.min(PER_RUN, PER_DAY - (today || 0));
    const done: unknown[] = [];
    if (budget <= 0) return Response.json({ dry: DRY, note: "daily limit reached", done });

    const media = await ig(`/${ME}/media?fields=id,caption,timestamp&limit=25`, tk);
    const posts = (media.data || []).filter((p: any) => (p.caption || "").toLowerCase().includes(KEYWORD) && Date.now() - Date.parse(p.timestamp) < 30 * 864e5);
    for (const post of posts) {
      let url = `/${post.id}/comments?fields=id,text,username,timestamp,replies{username}&limit=50`;
      while (url && budget > 0) {
        const page = await ig(url, tk);
        // skip our own comments, and comments we already answered by hand (a reply from our account under them)
        const ours = (c: any) => (c.replies?.data || []).some((x: any) => x.username === me.username);
        const list = (page.data || []).filter((c: any) => c.username !== me.username && !ours(c));
        if (!list.length) break;
        const { data: seen } = await db.from("ig_replies").select("comment_id").eq("dry", DRY).in("comment_id", list.map((c: any) => c.id));
        const skip = new Set((seen || []).map((s: any) => s.comment_id));
        for (const c of list) {
          if (budget <= 0) break;
          if (skip.has(c.id)) continue;
          const dt = readDate(c.text || "");
          const key = dt ? `${String(dt[0]).padStart(2, "0")}-${String(dt[1]).padStart(2, "0")}` : null;
          const text = dt && key ? reply(dt[0], dt[1], dt[2], birthdays[key] || [], c.id, c.text || "") : null;
          if (text && !DRY) await ig(`/${c.id}/replies?message=${encodeURIComponent(text)}`, tk, { method: "POST" });
          // comments with no date are saved too (reply null), so they aren't read again every 10 minutes
          await db.from("ig_replies").insert({ comment_id: c.id, media_id: post.id, comment: (c.text || "").slice(0, 300), reply: text, dry: DRY });
          if (text) { budget--; done.push({ comment: c.text, reply: text }) }
        }
        url = page.paging?.next ? page.paging.next.replace(/^https:\/\/graph\.(instagram|facebook)\.com\/v[\d.]+/, "").replace(/([?&])access_token=[^&]+&?/, "$1") : "";
      }
    }
    return Response.json({ dry: DRY, posts: posts.length, replied: done.length, done });
  } catch (e) {
    return Response.json({ error: String((e as Error).message || e) }, { status: 500 });
  }
});

// Duel emails: "X has played round 2, your turn" and a last call 3 hours before the 24 hours run out (a timeout loses
// the duel). Same message as a web push to every browser where that player turned notifications on.
// Runs every 15 minutes (supabase/duel_mail.sql schedules it). Who gets what is decided in the database
// (duel_mail_due: one email per round, at most 5 a day, never to players who opted out); each email is claimed in
// duel_mail before it goes, so two runs can't send it twice.
// Deploy with "Verify JWT" ON (the schedule calls it with the project's anon key). Anyone calling it can only make it
// send the emails that are due anyway.
// Secrets: RESEND_API_KEY (the same key as the GitHub secret; the domain unicornergame.lol is verified in Resend),
//          VAPID_PRIVATE_KEY (already set for duel-push), optional DUEL_EMAIL_FROM (default "Unicorner <hello@unicornergame.lol>").
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const SITE = "https://unicornergame.lol";
const FROM = Deno.env.get("DUEL_EMAIL_FROM") || "Unicorner <hello@unicornergame.lol>";
const RESEND = Deno.env.get("RESEND_API_KEY") || "";
const VAPID_PUB = "BIG5duI0j0b5b4RUpH3wWykr7o4Vjuj_YODo_KMln2eTBTLBdOu-0fklDNE3K_n2SaKawC3SKgC0NMx1LOJ-aAk";
const VAPID_KEY = Deno.env.get("VAPID_PRIVATE_KEY") || "";
if (VAPID_KEY) webpush.setVapidDetails("mailto:hello@unicornergame.lol", VAPID_PUB, VAPID_KEY);
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

type Due = { duel_id: string; code: string; slot: number; kind: "turn" | "last"; rival_n: number; user_id: string; email: string;
  nick: string | null; mail_token: string; rival: string; round: number; extra: boolean; deadline: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const hoursLeft = (d: string) => Math.max(1, Math.round((Date.parse(d) - Date.now()) / 36e5));

function message(m: Due) {
  const rival = m.rival.slice(0, 20), what = m.extra ? "extra time" : `round ${m.round}`, h = hoursLeft(m.deadline);
  const hi = m.nick ? `${m.nick}, ` : "";
  return m.kind === "turn"
    ? { subject: `${hi}${rival} has played. Your turn in the duel`,
        head: `${rival} has played`, line: `Your turn: play ${what} in the next ${h} hours, or the duel goes to ${rival}.`,
        push: { title: `⚔️ Your turn vs ${rival}`, body: `${rival} has played. You have ${h} hours for ${what}.` } }
    : { subject: `${h <= 1 ? "Last hour" : `${h} hours left`} in your duel with ${rival}`,
        head: `${h <= 1 ? "Last hour" : `${h} hours left`}`, line: `Play ${what} before the clock runs out, or the duel goes to ${rival}.`,
        push: { title: `⏳ ${h <= 1 ? "Last hour" : `${h} hours left`} vs ${rival}`, body: `Play ${what} now or the duel goes to ${rival}.` } };
}

function html(m: Due, t: ReturnType<typeof message>) {
  const play = `${SITE}/duel.html?d=${encodeURIComponent(m.code)}`, off = `${SITE}/duel-mail-off.html?t=${m.mail_token}`;
  return `<!doctype html><html><body style="margin:0;background:#1d1a2b;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fbf6e8;border:4px solid #1d1a2b">
<tr><td style="background:#c8473b;padding:14px 20px;color:#fff;font-size:15px;letter-spacing:2px;font-weight:bold">UNICORNER DUEL</td></tr>
<tr><td style="padding:24px 20px 8px;color:#1d1a2b"><div style="font-size:26px;font-weight:bold;line-height:1.2">${esc(t.head)}</div>
<p style="font-size:17px;line-height:1.5;margin:12px 0 22px">${esc(t.line)}</p>
<a href="${play}" style="display:inline-block;background:#f2c230;color:#1d1a2b;border:3px solid #1d1a2b;padding:12px 26px;font-size:18px;font-weight:bold;text-decoration:none">Play your round</a>
<p style="font-size:13px;line-height:1.5;color:#5b5070;margin:22px 0 4px">A round only takes a couple of minutes. Each player has 24 hours for their round: whoever doesn't play in time loses the duel.</p></td></tr>
<tr><td style="padding:12px 20px 18px;font-size:12px;color:#7a7090;border-top:2px solid #e6dcc0">You get this because you're in a duel on unicornergame.lol.
<a href="${off}" style="color:#7a7090">Stop duel emails</a></td></tr></table></td></tr></table></body></html>`;
}

async function sendMail(m: Due, t: ReturnType<typeof message>) {
  const off = `${SITE}/duel-mail-off.html?t=${m.mail_token}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [m.email], subject: t.subject, html: html(m, t),
      text: `${t.head}\n\n${t.line}\n\nPlay your round: ${SITE}/duel.html?d=${m.code}\n\nStop duel emails: ${off}`,
      headers: { "List-Unsubscribe": `<${off}>` } }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

async function sendPush(m: Due, t: ReturnType<typeof message>) {
  if (!VAPID_KEY) return 0;
  const { data: subs } = await db.from("push_subs").select("endpoint, sub").eq("user_id", m.user_id);
  let n = 0;
  for (const s of subs || []) {
    try {
      await webpush.sendNotification(s.sub, JSON.stringify({ ...t.push, url: `/duel.html?d=${encodeURIComponent(m.code)}`, tag: "duel-" + m.code }), { TTL: 3 * 3600 });
      n++;
    } catch (e) {
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
    }
  }
  return n;
}

Deno.serve(async () => {
  try {
    if (!RESEND) return Response.json({ error: "RESEND_API_KEY secret is missing" }, { status: 500 });
    const { data, error } = await db.rpc("duel_mail_due");
    if (error) throw new Error(error.message);
    const done: unknown[] = [];
    for (const m of (data || []) as Due[]) {
      const { data: mine } = await db.rpc("duel_mail_claim", { p_duel: m.duel_id, p_slot: m.slot, p_kind: m.kind, p_rival_n: m.rival_n, p_user: m.user_id });
      if (!mine) continue;
      const t = message(m);
      try {
        await sendMail(m, t);
      } catch (e) {   // not sent: let the next run try again
        await db.from("duel_mail").delete().match({ duel_id: m.duel_id, slot: m.slot, kind: m.kind, rival_n: m.rival_n });
        done.push({ code: m.code, kind: m.kind, error: String((e as Error).message) });
        continue;
      }
      const pushed = await sendPush(m, t).catch(() => 0);
      done.push({ code: m.code, kind: m.kind, pushed });
    }
    return Response.json({ due: (data || []).length, sent: done.filter((x: any) => !x.error).length, done });
  } catch (e) {
    return Response.json({ error: String((e as Error).message || e) }, { status: 500 });
  }
});

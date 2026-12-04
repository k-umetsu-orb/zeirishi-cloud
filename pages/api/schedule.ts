import type { NextApiRequest, NextApiResponse } from "next";
import { Resend } from "resend";
import { NOTIFY_TO } from "./contact";

// 面談日程ページ（public/schedule.html）をトークンなしで開いたときの送信先
const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.RESEND_FROM || "税理士クラウド <no-reply@orb-inc.co.jp>";
const MIN_SLOTS = 3;
const MAX_SLOTS = 110;

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }

  const { name, phone, slots } = (req.body ?? {}) as { name?: unknown; phone?: unknown; slots?: unknown };
  const nm = typeof name === "string" ? name.trim().slice(0, 100) : "";
  const ph = typeof phone === "string" ? phone.replace(/[^0-9]/g, "") : "";
  const sl = Array.isArray(slots) ? slots.filter((s): s is string => typeof s === "string").map((s) => s.slice(0, 40)) : [];

  if (!nm) return res.status(400).json({ ok: false, msg: "お名前を入力してください" });
  if (ph.length < 10 || ph.length > 11) return res.status(400).json({ ok: false, msg: "電話番号を正しく入力してください" });
  if (sl.length < MIN_SLOTS || sl.length > MAX_SLOTS) return res.status(400).json({ ok: false, msg: `時間を${MIN_SLOTS}つ以上選んでください` });

  const text = [`【お名前】${nm}`, `【電話番号】${ph}`, "【ご希望日時】", ...sl.map((s, i) => `${i + 1}. ${s}`)].join("\n");

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: NOTIFY_TO,
      subject: `【税理士クラウド 面談日程】${nm}`,
      html: `<pre style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; white-space: pre-wrap; line-height: 1.7;">${escapeHtml(text)}</pre>`,
    });
    if (error) throw error;
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("schedule mail error:", err);
    res.status(500).json({ ok: false, msg: "送信できませんでした。もう一度お試しください" });
  }
}

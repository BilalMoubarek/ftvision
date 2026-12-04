import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
try {
const supabaseUrl = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  ""
).replace(/\/$/, "");
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";
const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN || "";
const telegramChatId = process.env.TELEGRAM_CHAT_ID || "";

const body = await req.json();
const serverName = String(body?.server_name || "").trim();
if (!serverName) {
  return NextResponse.json(
    { error: "server_name is required" },
    { status: 400 }
  );
}

const payload = {
  server_name: serverName,
  media_type: body?.media_type ? String(body.media_type) : null,
  media_id: body?.media_id ? String(body.media_id) : null,
  season: body?.season ? Number(body.season) : null,
  episode: body?.episode ? Number(body.episode) : null,
  reason: body?.reason ? String(body.reason) : "Reported broken from watch UI",
};

let supabaseOk = false;
let supabaseError: string | null = null;

if (supabaseUrl && supabaseKey) {
  const sbRes = await fetch(`${supabaseUrl}/rest/v1/server_reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify(payload),
  });
  supabaseOk = sbRes.ok;
  if (!sbRes.ok) {
    supabaseError = await sbRes.text();
  }
} else {
  supabaseError = "Missing Supabase URL or key";
}

let telegramOk = false;
let telegramError: string | null = null;

if (telegramBotToken && telegramChatId) {
  const targetInfo =
    payload.media_type === "tv"
      ? `${payload.media_type}/${payload.media_id} (S${payload.season || 1}E${payload.episode || 1})`
      : `${payload.media_type || "media"}/${payload.media_id || "-"}`;

  const text = [
    "⚠️ *FTVision Server Report*",
    `• *Server:* ${payload.server_name}`,
    `• *Title:* ${targetInfo}`,
    `• *Reason:* ${payload.reason}`,
  ].join("\n");

  const tgRes = await fetch(
    `https://api.telegram.org/bot${telegramBotToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: telegramChatId,
        text,
        parse_mode: "Markdown",
      }),
    }
  );
  telegramOk = tgRes.ok;
  if (!tgRes.ok) {
    telegramError = await tgRes.text();
  }
} else {
  telegramError = "Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID";
}

return NextResponse.json({
  ok: supabaseOk || telegramOk,
  supabaseOk,
  supabaseError,
  telegramOk,
  telegramError,
});
} catch (err) {
console.error("Report server error:", err);
return NextResponse.json(
  { error: "Failed to submit report" },
  { status: 500 }
);
}
}

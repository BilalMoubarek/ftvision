import { NextResponse } from "next/server";

const SUPABASE_URL =
process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY =
process.env.SUPABASE_SERVICE_ROLE_KEY ||
process.env.SUPABASE_SECRET_KEY ||
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
"";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

export async function POST(req: Request) {
try {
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

if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
  await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/server_reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify(payload),
  });
}

if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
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

  await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        parse_mode: "Markdown",
      }),
    }
  );
}

return NextResponse.json({ ok: true });
} catch (err) {
console.error("Report server error:", err);
return NextResponse.json(
  { error: "Failed to submit report" },
  { status: 500 }
);
}
}

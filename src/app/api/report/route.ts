import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const title = body.title || body.server_name || "Server Report";
    const movieId = body.movieId ?? body.media_id ?? null;
    const reasonOrMsg = body.message || body.reason || "Broken stream report";
    const meta = [
      body.media_type ? `type:${body.media_type}` : "",
      body.season ? `S${body.season}` : "",
      body.episode ? `E${body.episode}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const message = [String(reasonOrMsg).trim(), meta].filter(Boolean).join(" | ");

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/$/, "");
    const apiKey = (
      process.env.SUPABASE_SECRET_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ""
    ).trim();

    if (!supabaseUrl || !apiKey) {
      return NextResponse.json(
        { error: "Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key" },
        { status: 500 }
      );
    }

    const res = await fetch(`${supabaseUrl}/rest/v1/reports`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify([
        {
          title: String(title),
          movie_id: movieId !== null && movieId !== undefined ? String(movieId) : null,
          message,
          user_email: body.email || body.user_email || null,
          status: "new",
        },
      ]),
    });

    const rawText = await res.text();
    if (!res.ok) {
      return NextResponse.json(
        { error: rawText || `Supabase REST error (${res.status})` },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, data: rawText ? JSON.parse(rawText) : null });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

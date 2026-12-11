import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const title = body.title || "Server Report";
    const serverName = body.server_name || body.serverName || body.title || null;
    const rawId = body.movieId ?? body.movie_id ?? body.media_id ?? null;
    const movieId = rawId !== null && rawId !== undefined && String(rawId).trim() !== "" ? String(rawId).trim() : null;
    const mediaType = body.media_type || body.mediaType || null;
    const season = body.season ?? null;
    const episode = body.episode ?? null;
    const reasonOrMsg = body.message || body.reason || "Broken stream report";
    const meta = [
      mediaType ? `type:${mediaType}` : "",
      season ? `S${season}` : "",
      episode ? `E${episode}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const message = [String(reasonOrMsg).trim(), meta].filter(Boolean).join(" | ");

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/$/, "");
    const apiKey = (
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ""
    ).trim();

    if (!supabaseUrl || !apiKey) {
      return NextResponse.json({ error: "Missing Supabase env vars" }, { status: 500 });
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
          server_name: serverName ? String(serverName) : null,
          movie_id: movieId,
          media_id: movieId,
          media_type: mediaType ? String(mediaType) : null,
          season: season !== null && season !== undefined ? Number(season) : null,
          episode: episode !== null && episode !== undefined ? Number(episode) : null,
          message,
          user_email: body.email || body.user_email || null,
          status: "new",
        },
      ]),
    });

    const rawText = await res.text();
    if (!res.ok) {
      return NextResponse.json({ error: rawText || "Supabase error" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

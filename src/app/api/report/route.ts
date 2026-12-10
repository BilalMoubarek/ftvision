import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const title = body.title || body.server_name || "General Report";
    const movieId = body.movieId ?? body.media_id ?? null;
    const rawMessage = body.message || body.reason || "";
    const extra = [
      body.media_type ? `type:${body.media_type}` : "",
      body.season ? `S${body.season}` : "",
      body.episode ? `E${body.episode}` : "",
    ].filter(Boolean).join(" ");
    const message = [String(rawMessage).trim(), extra].filter(Boolean).join(" | ");

    if (!message) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: "Missing Supabase config" }, { status: 500 });
    }

    const res = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/reports`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify([
        {
          title: String(title),
          movie_id: movieId !== null ? String(movieId) : null,
          message,
          user_email: body.email || null,
        },
      ]),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: errText || "Supabase insert failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

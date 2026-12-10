import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const movieId = body.movie_id ?? body.movieId;
    const serverName = body.server_name ?? body.serverName;
    const nextStatus = body.status;

    if (!movieId || !serverName || !["disabled", "resolved"].includes(nextStatus)) {
      return NextResponse.json(
        { error: "movie_id, server_name, and valid status (disabled | resolved) are required" },
        { status: 400 }
      );
    }

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/$/, "");
    const apiKey = (
      process.env.SUPABASE_SECRET_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ""
    ).trim();

    if (!supabaseUrl || !apiKey) {
      return NextResponse.json({ error: "Missing Supabase env vars" }, { status: 500 });
    }

    const filterUrl =
      `${supabaseUrl}/rest/v1/reports?movie_id=eq.${encodeURIComponent(String(movieId))}` +
      `&server_name=eq.${encodeURIComponent(String(serverName))}`;

    const res = await fetch(filterUrl, {
      method: "PATCH",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ status: nextStatus }),
    });

    const rawText = await res.text();
    if (!res.ok) {
      return NextResponse.json({ error: rawText || "Failed to update status" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, updated: rawText ? JSON.parse(rawText) : [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

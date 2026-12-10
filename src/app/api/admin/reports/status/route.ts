import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reportId = body.id ?? body.report_id ?? null;
    const movieId = body.movie_id ?? body.movieId ?? null;
    const serverName = body.server_name ?? body.serverName ?? null;
    const nextStatus = body.status;

    if (!["disabled", "resolved", "new"].includes(nextStatus)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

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

    const filters: string[] = [];
    if (movieId && movieId !== "null" && movieId !== "undefined") {
      filters.push(`movie_id=eq.${encodeURIComponent(String(movieId))}`);
      if (serverName) filters.push(`server_name=eq.${encodeURIComponent(String(serverName))}`);
    } else if (reportId) {
      filters.push(`id=eq.${encodeURIComponent(String(reportId))}`);
    } else if (serverName) {
      filters.push(`server_name=eq.${encodeURIComponent(String(serverName))}`);
    }

    const patchUrl = `${supabaseUrl}/rest/v1/reports?${filters.join("&")}`;
    const res = await fetch(patchUrl, {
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
      return NextResponse.json({ error: rawText || "PATCH failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, updated: rawText ? JSON.parse(rawText) : [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

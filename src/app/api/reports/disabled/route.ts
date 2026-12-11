import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function getSupabaseClient() {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/$/, "");
  const supabaseKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const movieId = (
      sp.get("movieId") ||
      sp.get("movie_id") ||
      sp.get("media_id") ||
      ""
    ).trim();

    if (!movieId) {
      return NextResponse.json({ disabledServers: [] });
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ disabledServers: [] });
    }

    const { data, error } = await supabase
      .from("reports")
      .select("server_name, title, status, movie_id, media_id")
      .in("status", ["disabled", "out_of_service"]);

    if (error || !Array.isArray(data)) {
      return NextResponse.json({ disabledServers: [] });
    }

    const disabledServers = Array.from(
      new Set(
        data
          .filter((row: any) => String(row.movie_id ?? row.media_id ?? "").trim() === movieId)
          .map((row: any) => String(row.server_name ?? row.title ?? "").trim())
          .filter(Boolean)
      )
    );

    return NextResponse.json({ disabledServers });
  } catch {
    return NextResponse.json({ disabledServers: [] });
  }
}

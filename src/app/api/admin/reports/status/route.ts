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

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
  });
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Missing Supabase URL or key in environment" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { id, movieId, serverName, status } = body;
    const normalizedStatus = status === "active" ? "resolved" : status;

    if (!normalizedStatus || (!id && (!movieId || !serverName))) {
      return NextResponse.json(
        { error: "Missing required fields (id or movieId + serverName + status)" },
        { status: 400 }
      );
    }

    let query = supabase
      .from("reports")
      .update({ status: normalizedStatus });

    if (id) {
      query = query.eq("id", id);
    } else {
      query = query
        .eq("movie_id", String(movieId).trim())
        .eq("server_name", String(serverName).trim());
    }

    const { data, error } = await query.select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, updated: data ?? [] });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unexpected server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Missing Supabase URL or key in environment" },
        { status: 500 }
      );
    }

    let id = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!id) {
      try {
        const body = await req.json();
        id = String(body?.id || "").trim();
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ error: "Missing report id" }, { status: 400 });
    }

    const { error } = await supabase.from("reports").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unexpected server error" },
      { status: 500 }
    );
  }
}

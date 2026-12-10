import { NextResponse } from "next/server";

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { health: [], reports: [], healthStatus: 200, reportsStatus: 500 },
      { status: 500 }
    );
  }

  try {
    const reportsRes = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/rest/v1/reports?select=*&order=created_at.desc&limit=50`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
        cache: "no-store",
      }
    );

    const reports = reportsRes.ok ? await reportsRes.json() : [];
    return NextResponse.json({
      health: [],
      reports: Array.isArray(reports) ? reports : [],
      healthStatus: 200,
      reportsStatus: reportsRes.status,
    });
  } catch {
    return NextResponse.json(
      { health: [], reports: [], healthStatus: 500, reportsStatus: 500 },
      { status: 500 }
    );
  }
}

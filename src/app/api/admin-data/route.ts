import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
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

if (!supabaseUrl || !supabaseKey) {
  return NextResponse.json(
    { error: "Missing Supabase server configuration", health: [], reports: [] },
    { status: 500 }
  );
}

const headers = {
  apikey: supabaseKey,
  Authorization: `Bearer ${supabaseKey}`,
};

const [hRes, rRes] = await Promise.all([
  fetch(
    `${supabaseUrl}/rest/v1/server_health?select=server_name,stream_url,is_online,status_code,last_checked&order=server_name.asc`,
    { headers, cache: "no-store" }
  ),
  fetch(
    `${supabaseUrl}/rest/v1/server_reports?select=id,server_name,media_type,media_id,season,episode,reason,created_at&order=created_at.desc&limit=25`,
    { headers, cache: "no-store" }
  ),
]);

const health = hRes.ok ? await hRes.json() : [];
const reports = rRes.ok ? await rRes.json() : [];

return NextResponse.json({
  health: Array.isArray(health) ? health : [],
  reports: Array.isArray(reports) ? reports : [],
  healthStatus: hRes.status,
  reportsStatus: rRes.status,
});
} catch (err) {
console.error("Admin data API error:", err);
return NextResponse.json(
  { error: "Failed to load admin data", health: [], reports: [] },
  { status: 500 }
);
}
}

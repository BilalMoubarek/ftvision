import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
const apiKey = process.env.TMDB_API_KEY;
if (!apiKey) {
return NextResponse.json({ error: "TMDB_API_KEY is not configured" }, { status: 500 });
}

const { searchParams } = new URL(req.url);
const type = searchParams.get("type") === "tv" ? "tv" : "movie";
const query = (searchParams.get("query") || "").trim();
const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);

const endpoint = query
? `https://api.themoviedb.org/3/search/${type}?api_key=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(query)}&page=${page}&language=en-US`
: `https://api.themoviedb.org/3/trending/${type}/week?api_key=${encodeURIComponent(apiKey)}&page=${page}&language=en-US`;

const res = await fetch(endpoint, { next: { revalidate: 3600 } });
if (!res.ok) {
return NextResponse.json({ error: "Failed to fetch from TMDB" }, { status: res.status });
}

const data = await res.json();
return NextResponse.json(data);
}

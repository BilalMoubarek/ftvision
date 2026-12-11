import { NextResponse } from "next/server";

const HOST = "ftvision.cv";

export async function POST(req: Request) {
  const key = process.env.INDEXNOW_KEY;
  if (!key) {
    return NextResponse.json({ error: "Missing INDEXNOW_KEY" }, { status: 500 });
  }

  const body = await req.json().catch(() => ({}));
  const urls: string[] = Array.isArray(body?.urls) && body.urls.length > 0
    ? body.urls
    : [`https://${HOST}/`, `https://${HOST}/movies`, `https://${HOST}/series`, `https://${HOST}/anime`, `https://${HOST}/browse`, `https://${HOST}/explore`];

  const payload = {
    host: HOST,
    key,
    keyLocation: `https://${HOST}/${key}.txt`,
    urlList: urls,
  };

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  return NextResponse.json({ ok: res.ok, status: res.status, submitted: urls.length });
}

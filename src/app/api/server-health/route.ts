import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function checkSingleUrl(url: string, timeoutMs = 2500): Promise<{ url: string; ok: boolean; status: number | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0" },
      });
    }
    clearTimeout(timer);
    const ok = res.status >= 200 && res.status < 400;
    return { url, ok, status: res.status };
  } catch {
    clearTimeout(timer);
    return { url, ok: false, status: null };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const servers: Array<{ name: string; url: string }> = Array.isArray(body?.servers) ? body.servers : [];
    const results = await Promise.all(
      servers.slice(0, 12).map(async (srv) => {
        const chk = await checkSingleUrl(String(srv.url || ""), 2500);
        return { name: srv.name, url: srv.url, ok: chk.ok, status: chk.status };
      })
    );
    return NextResponse.json({ results });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Health check failed", results: [] }, { status: 500 });
  }
}

export interface ServerHealthRow {
  server_name: string;
  stream_url: string;
  is_online: boolean;
  status_code: number | null;
  last_checked: string;
}

export async function fetchServerHealth(): Promise<ServerHealthRow[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/server_health?select=*`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    return (await res.json()) as ServerHealthRow[];
  } catch {
    return [];
  }
}

export function filterDisabledServers<T extends { name?: string; server_name?: string } | string>(
  servers: T[],
  disabledNames: string[]
): T[] {
  const disabledSet = new Set(
    (disabledNames || []).map((n) => String(n).trim().toLowerCase()).filter(Boolean)
  );
  return (servers || []).filter((srv) => {
    const rawName = typeof srv === "string" ? srv : (srv?.name ?? srv?.server_name ?? "");
    return !disabledSet.has(String(rawName).trim().toLowerCase());
  });
}

export async function fetchDisabledServersForMedia(mediaId: string | number): Promise<string[]> {
  const cleanId = String(mediaId ?? "").trim();
  if (!cleanId) return [];
  try {
    const res = await fetch(
      `/api/reports/disabled?movieId=${encodeURIComponent(cleanId)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.disabledServers) ? data.disabledServers : [];
  } catch {
    return [];
  }
}

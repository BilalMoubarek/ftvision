export type ServerStatusValue = "disabled" | "resolved";

export async function postServerStatusUpdate(params: {
  id?: string | number;
  movieId: string | number;
  serverName: string;
  status: ServerStatusValue;
}) {
  const res = await fetch("/api/admin/reports/status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: params.id,
      movieId: String(params.movieId),
      serverName: String(params.serverName).trim(),
      status: params.status,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || "Failed to update server status");
  }
  return data;
}

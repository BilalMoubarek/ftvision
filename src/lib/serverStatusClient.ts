export async function postServerStatusUpdate(params: {
  id?: string | number;
  movieId: string | number;
  serverName: string;
  status: "out_of_service" | "active";
}) {
  const res = await fetch("/api/admin/reports/status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: params.id,
      movieId: String(params.movieId),
      serverName: params.serverName,
      status: params.status,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || "Failed to update server status");
  }
  return data;
}

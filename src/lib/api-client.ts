export async function apiRequest<T>(
  url: string,
  init?: RequestInit
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const payload = isJson ? await res.json().catch(() => null) : null;

    if (!res.ok) {
      const message =
        (payload && typeof payload.error === "string" && payload.error) ||
        `Request failed (${res.status})`;
      return { ok: false, error: message };
    }

    return { ok: true, data: payload as T };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Network error — please make sure the server is running.",
    };
  }
}

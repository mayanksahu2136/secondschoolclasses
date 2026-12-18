/**
 * Calls a Next.js API route. Throws on non-2xx with the error message
 * from the JSON body when present.
 */
export async function callApi<T>(
  path: string,
  body: unknown
): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json as T;
}

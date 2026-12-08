export async function editRequest(id, action, payload = {}, keepalive = false) {
  const response = await fetch('/api/programme-editor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, action, ...payload }), keepalive,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Shared editing is unavailable.');
  return result;
}

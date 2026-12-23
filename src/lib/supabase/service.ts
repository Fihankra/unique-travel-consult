// Server-only writes with the secret key, over the REST API. The new-style secret key goes
// in the `apikey` header only. Never import this from client code.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

function headers() {
  return { apikey: key!, "Content-Type": "application/json", Prefer: "return=minimal" };
}

export const serviceConfigured = () => Boolean(url && key);

export async function serviceInsert(table: string, rows: Record<string, unknown> | Record<string, unknown>[]) {
  if (!serviceConfigured()) return;
  const res = await fetch(`${url}/rest/v1/${table}`, { method: "POST", headers: headers(), body: JSON.stringify(rows), cache: "no-store" });
  if (!res.ok) console.error(`Insert into ${table} failed: ${res.status} ${await res.text()}`);
}

export async function serviceRpc(fn: string, args: Record<string, unknown> = {}) {
  if (!serviceConfigured()) return;
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: headers(), body: JSON.stringify(args), cache: "no-store" });
  if (!res.ok) console.error(`RPC ${fn} failed: ${res.status} ${await res.text()}`);
}

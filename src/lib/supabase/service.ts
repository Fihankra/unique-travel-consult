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

// Calls a database function with the secret key and returns its result (undefined on failure).
export async function serviceRpcJson<T>(fn: string, args: Record<string, unknown> = {}): Promise<T | null | undefined> {
  if (!serviceConfigured()) return undefined;
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: { ...headers(), Prefer: "return=representation" }, body: JSON.stringify(args), cache: "no-store" });
  if (!res.ok) {
    console.error(`RPC ${fn} failed: ${res.status} ${await res.text()}`);
    return undefined;
  }
  return (await res.json()) as T | null;
}

export async function serviceRpc(fn: string, args: Record<string, unknown> = {}) {
  if (!serviceConfigured()) return;
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers: headers(), body: JSON.stringify(args), cache: "no-store" });
  if (!res.ok) console.error(`RPC ${fn} failed: ${res.status} ${await res.text()}`);
}

// Staff accounts (Auth admin API). Only call these after checking the caller is an admin.
type AuthResult = { id?: string; error?: string; exists?: boolean };

export async function createAuthUser(email: string, password: string, meta: { first_name?: string; surname?: string }): Promise<AuthResult> {
  if (!serviceConfigured()) return { error: "The server is missing its Supabase secret key." };
  const res = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: meta }),
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok && body.id) return { id: body.id };
  const code = String(body.error_code ?? body.code ?? "");
  if (code === "email_exists" || (res.status === 422 && /already/i.test(String(body.msg ?? body.message)))) return { exists: true };
  if (code === "weak_password") return { error: "That password is too weak. Use at least 10 characters with letters and numbers." };
  console.error(`Create user failed: ${res.status} ${JSON.stringify(body)}`);
  return { error: "The account could not be created. Please try again." };
}

export async function setAuthPassword(userId: string, password: string): Promise<AuthResult> {
  if (!serviceConfigured()) return { error: "The server is missing its Supabase secret key." };
  const res = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    headers: headers(),
    body: JSON.stringify({ password }),
    cache: "no-store",
  });
  if (res.ok) return { id: userId };
  const body = await res.json().catch(() => ({}));
  if (String(body.error_code ?? "") === "weak_password") return { error: "That password is too weak. Use at least 10 characters with letters and numbers." };
  console.error(`Set password failed: ${res.status} ${JSON.stringify(body)}`);
  return { error: "The password could not be changed. Please try again." };
}

// One-time sign-in links (invite for new students, magic link / recovery for existing ones).
// Nothing is emailed by Supabase: the caller sends the link itself or shows it to staff.
export async function generateAuthLink(
  type: "invite" | "magiclink" | "recovery",
  email: string,
  data?: Record<string, unknown>,
): Promise<{ userId?: string; tokenHash?: string; verifyType?: string; exists?: boolean; error?: string }> {
  if (!serviceConfigured()) return { error: "The server is missing its Supabase secret key." };
  const res = await fetch(`${url}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ type, email, ...(data ? { data } : {}) }),
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (String(body.error_code ?? "") === "email_exists" || (res.status === 422 && /already/i.test(String(body.msg ?? "")))) return { exists: true };
    console.error(`Generate link failed: ${res.status} ${JSON.stringify(body)}`);
    return { error: "The sign-in link could not be created. Please try again." };
  }
  const props = body.properties ?? body;
  return { userId: body.user?.id ?? body.id, tokenHash: props.hashed_token, verifyType: props.verification_type ?? type };
}

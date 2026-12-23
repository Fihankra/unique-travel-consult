// Creates the first admin account (or gives an existing account the Admin role).
//
//   node --env-file=.env.local scripts/create-admin.mjs [email] ["First name"]
//
// The email defaults to the company address. A strong default password is generated and printed
// once in your terminal (it is not saved anywhere); set ADMIN_PASSWORD to choose your own.
// After logging in at /admin/login, change it under My account. Add everyone else from the
// dashboard's Team page.
import { randomInt } from "node:crypto";

const COMPANY_EMAIL = "uniquetravelconsult25@gmail.com"; // site.email in src/lib/site.ts
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run with --env-file=.env.local");
  process.exit(1);
}

const email = (process.argv[2] ?? COMPANY_EMAIL).trim().toLowerCase();
const firstName = process.argv[3] ?? "Unique Travel";
const surname = process.argv[3] ? null : "Admin";

function makePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const pick = () => chars[randomInt(chars.length)];
  // e.g. Kq7m-2Xp9-hT4w-8Ndz: easy to read out, about 95 bits of randomness.
  return Array.from({ length: 4 }, () => Array.from({ length: 4 }, pick).join("")).join("-") + randomInt(10);
}
const password = process.env.ADMIN_PASSWORD || makePassword();
if (password.length < 10) {
  console.error("ADMIN_PASSWORD must be at least 10 characters.");
  process.exit(1);
}

const h = { apikey: key, "Content-Type": "application/json" };
const rest = async (path, init = {}) => {
  const res = await fetch(`${url}/rest/v1/${path}`, { ...init, headers: { ...h, ...init.headers } });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${path}: ${res.status} ${JSON.stringify(body)}`);
  return body;
};

const [adminRole] = await rest("staff_roles?key=eq.admin&select=id");
if (!adminRole) throw new Error("The Admin role is missing. Run supabase db push first.");

const res = await fetch(`${url}/auth/v1/admin/users`, {
  method: "POST",
  headers: h,
  body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { first_name: firstName, surname } }),
});
const created = await res.json().catch(() => ({}));
let userId = created.id;
const isNew = Boolean(res.ok && userId);

if (!isNew) {
  if (created.error_code !== "email_exists") throw new Error(`Could not create the account: ${res.status} ${JSON.stringify(created)}`);
  const [profile] = await rest(`profiles?email=eq.${encodeURIComponent(email)}&select=id`);
  if (!profile) throw new Error("An account with this email exists but has no profile.");
  userId = profile.id;
  if (process.env.ADMIN_PASSWORD) {
    const pw = await fetch(`${url}/auth/v1/admin/users/${userId}`, { method: "PUT", headers: h, body: JSON.stringify({ password }) });
    if (!pw.ok) throw new Error(`Could not set the password: ${pw.status} ${await pw.text()}`);
  }
}

await rest(`profiles?id=eq.${userId}`, {
  method: "PATCH",
  headers: { Prefer: "return=minimal" },
  body: JSON.stringify({ staff_role_id: adminRole.id }),
});

console.log(`\n${email} is now an admin.`);
if (isNew || process.env.ADMIN_PASSWORD) {
  console.log(`Password: ${password}`);
  console.log("Log in at /admin/login, then change this password under My account.\n");
} else {
  console.log("The account already existed, so its password was not changed (set ADMIN_PASSWORD to change it).\n");
}

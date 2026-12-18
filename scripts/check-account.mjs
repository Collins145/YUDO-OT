// One-off admin helper: inspect an auth.users row and (optionally) grant
// landlord_access. Run from the project root with the .env loaded:
//   node --env-file-if-exists=.env scripts/check-account.mjs <email> [role]
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2];
const grantRole = process.argv[3]; // optional: landlord | caretaker | property_manager

const url = process.env.VITE_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!email) {
  console.error("Usage: node scripts/check-account.mjs <email> [role]");
  process.exit(1);
}
if (!url || !serviceKey) {
  console.error(
    "Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env — cannot query auth.users.",
  );
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

// 1. Look up the user in auth.users (service role bypasses RLS)
const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
if (error) {
  console.error("listUsers failed:", error.message);
  process.exit(1);
}

const user = data.users.find(
  (u) => (u.email || "").toLowerCase() === email.toLowerCase(),
);
if (!user) {
  console.log(`No account found for ${email}. Existing accounts:`);
  for (const u of data.users) {
    console.log(`  - ${u.email} (confirmed: ${!!u.email_confirmed_at})`);
  }
  process.exit(0);
}

console.log("Account found:");
console.log("  id:            ", user.id);
console.log("  email:         ", user.email);
console.log("  confirmed:     ", user.email_confirmed_at ? "YES" : "NO");
console.log("  created:       ", user.created_at);
console.log("  user_metadata: ", JSON.stringify(user.user_metadata, null, 2));

// 2. Check the landlord_access allowlist row
const { data: rows } = await admin
  .from("landlord_access")
  .select("role, revoked, granted_at")
  .eq("user_id", user.id);
console.log(
  "landlord_access row:",
  rows && rows.length ? JSON.stringify(rows[0]) : "NONE (not on allowlist)",
);

// 3. Optionally grant access
if (grantRole) {
  const { error: upsertError } = await admin
    .from("landlord_access")
    .upsert(
      { user_id: user.id, role: grantRole, revoked: false },
      { onConflict: "user_id" },
    );
  if (upsertError) {
    console.error("Grant failed:", upsertError.message);
    process.exit(1);
  }
  console.log(`\nGRANTED: ${email} is now on the allowlist as '${grantRole}'.`);
  console.log(
    "Go back to the app and open the Manager Portal / dashboard again.",
  );
}

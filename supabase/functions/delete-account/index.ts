// Supabase Edge Function: delete-account (Deno).
// Deletes the account of the learner who calls it, and only theirs.
// 1. Reads the learner's sign-in token from the Authorization header.
// 2. Asks Supabase Auth who that token belongs to (an invalid or expired token is refused).
// 3. Deletes that user with the service key Supabase puts into every Edge Function.
//    Their profile and progress rows go too (on delete cascade in the migration).
// The service key never leaves Supabase: the app only ever has the publishable key.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*", // safe: the request only works with the learner's own token
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Use POST." });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return reply(401, { error: "Not signed in." });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return reply(500, { error: "Server is not set up." });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Who is calling? getUser checks the token with Supabase Auth, so a made-up token fails here.
  const { data, error } = await admin.auth.getUser(token);
  const user = data?.user;
  if (error || !user) return reply(401, { error: "Not signed in." });

  const del = await admin.auth.admin.deleteUser(user.id);
  if (del.error) return reply(500, { error: "Couldn't delete the account. Please try again." });

  return reply(200, { deleted: true });
});

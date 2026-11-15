import { createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

export const LOGIN_MAX_ATTEMPTS = 5;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_ERROR = "Invalid email or password.";
export const LOGIN_RATE_LIMITED = "Too many attempts. Try again in 15 minutes.";

/** A real bcrypt hash used when the email is wrong, so timing stays the same. */
const DUMMY_HASH = "$2b$12$sRdS0AcRtXRERAYP1LkkJe0MLdzuzaej9eJvDec6rESpihE/gMu/a";

export interface AttemptStore {
  countSince(ipHash: string, since: Date): Promise<number>;
  record(ipHash: string): Promise<void>;
}

function sameText(a: string, b: string): boolean {
  const da = createHash("sha256").update(a).digest();
  const db = createHash("sha256").update(b).digest();
  return timingSafeEqual(da, db);
}

export async function checkCredentials(
  email: string,
  password: string,
  adminEmail: string,
  adminPasswordHash: string,
): Promise<boolean> {
  const emailOk = sameText(email.trim().toLowerCase(), adminEmail.trim().toLowerCase());
  const passwordOk = await bcrypt.compare(password, emailOk ? adminPasswordHash : DUMMY_HASH);
  return emailOk && passwordOk;
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function attemptLogin(
  input: { email: string; password: string; ipHash: string },
  config: { adminEmail: string; adminPasswordHash: string },
  attempts: AttemptStore,
  now = new Date(),
): Promise<LoginResult> {
  const since = new Date(now.getTime() - LOGIN_WINDOW_MS);
  const recent = await attempts.countSince(input.ipHash, since);
  if (recent >= LOGIN_MAX_ATTEMPTS) return { ok: false, error: LOGIN_RATE_LIMITED };

  const valid = await checkCredentials(
    input.email,
    input.password,
    config.adminEmail,
    config.adminPasswordHash,
  );
  if (!valid) {
    await attempts.record(input.ipHash);
    return { ok: false, error: LOGIN_ERROR };
  }
  return { ok: true };
}

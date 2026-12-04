import { randomBytes, randomUUID, createHash } from "node:crypto";

// No 0/O, 1/I/L: codes are read aloud and typed on phones.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newProjectCode(): string {
  return randomCode(6);
}

/** The secret half of a member's sign-in code (8 characters, ~40 bits). */
export function newSignInSecret(): string {
  return randomCode(8);
}

function randomCode(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

/** "k4p-29x " -> "K4P29X". Returns null when it can't be a code. */
export function normaliseCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 6) return null;
  for (const ch of code) if (!ALPHABET.includes(ch)) return null;
  return code;
}

export function formatCode(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** "BZF-9RY-K7MQ-D8WP": project code, then the member's secret. */
export function formatSignInCode(code: string, secret: string): string {
  return `${formatCode(code)}-${secret.slice(0, 4)}-${secret.slice(4)}`;
}

/** Accepts an 8-character secret on its own; null when it can't be one. */
export function normaliseSignInSecret(input: string): string | null {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.length !== 8) return null;
  for (const ch of s) if (!ALPHABET.includes(ch)) return null;
  return s;
}

export function hashSignInSecret(code: string, secret: string): string {
  return createHash("sha256").update(`classidy-signin:${code}:${secret}`).digest("hex");
}

/** Whether this device key belongs to the member (first device or one signed in later). */
export function memberHasKey(m: { keyHash: string; extraKeyHashes?: string[] }, keyHash: string): boolean {
  return m.keyHash === keyHash || (m.extraKeyHashes ?? []).includes(keyHash);
}

export function newId(): string {
  return randomUUID();
}

/** Device keys are random secrets held by the app; only their hash is stored. */
export function hashKey(deviceKey: string): string {
  return createHash("sha256").update(`classidy:${deviceKey}`).digest("hex");
}

const MEMBER_COLORS = ["#F59E0B", "#16A34A", "#7C3AED", "#EF4444", "#2563EB", "#0EA5E9", "#DB2777", "#0D9488"];
export function memberColor(index: number): string {
  return MEMBER_COLORS[index % MEMBER_COLORS.length];
}

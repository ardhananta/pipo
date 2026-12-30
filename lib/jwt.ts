import {
  createHmac,
  createPublicKey,
  createVerify,
  randomBytes,
  timingSafeEqual,
  JsonWebKey as NodeJsonWebKey,
} from "node:crypto";
import { NextRequest } from "next/server";
import { CharacterId, OnboardingStep } from "./types";

export const SESSION_COOKIE_NAME = "pipo_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const JWT_ISSUER = "pipo-swoosh";
const JWT_AUDIENCE = "pipo-swoosh-web";
const FIREBASE_PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "piposwoosh";
const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const VALID_CHARACTERS: ReadonlySet<CharacterId> = new Set(["dirga", "nita"]);
const VALID_STEPS: ReadonlySet<OnboardingStep> = new Set([
  "character-select",
  "closeup-profile",
  "calibration",
  "game-menu",
]);

export interface SessionUserClaims {
  uid: string;
  email: string;
  nama: string;
  character?: CharacterId;
  kelas?: string;
  onboardingStep?: OnboardingStep;
}

export interface SessionPayload {
  sub: string;
  email: string;
  nama: string;
  character?: CharacterId;
  kelas?: string;
  onboardingStep?: OnboardingStep;
  iat: number;
  exp: number;
  iss: string;
  aud: string;
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  name?: string;
}

interface JwksCache {
  keys: Map<string, NodeJsonWebKey>;
  expiresAt: number;
}

declare global {
  var __pipoJwtEphemeralSecret: string | undefined;
  var __pipoJwtWarned: boolean | undefined;
  var __pipoFirebaseJwksCache: JwksCache | undefined;
}

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }

  if (!globalThis.__pipoJwtEphemeralSecret) {
    globalThis.__pipoJwtEphemeralSecret = randomBytes(32).toString("hex");
  }
  if (!globalThis.__pipoJwtWarned) {
    globalThis.__pipoJwtWarned = true;
    console.warn(
      "[pipo-auth] JWT_SECRET is not set (or shorter than 16 chars). Using an ephemeral per-process secret; set JWT_SECRET in .env.local for persistent sessions across restarts."
    );
  }
  return globalThis.__pipoJwtEphemeralSecret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4;
  const padded = padding === 0 ? normalized : normalized + "=".repeat(4 - padding);
  return Buffer.from(padded, "base64");
}

function safeJsonParse<T>(input: Buffer): T | null {
  try {
    return JSON.parse(input.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function sanitizeCharacter(value: unknown): CharacterId | undefined {
  if (typeof value === "string" && VALID_CHARACTERS.has(value as CharacterId)) {
    return value as CharacterId;
  }
  return undefined;
}

export function sanitizeOnboardingStep(
  value: unknown
): OnboardingStep | undefined {
  if (typeof value === "string" && VALID_STEPS.has(value as OnboardingStep)) {
    return value as OnboardingStep;
  }
  return undefined;
}

export function sanitizeText(
  value: unknown,
  maxLength: number
): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : undefined;
}

export function signSessionJwt(claims: SessionUserClaims): {
  token: string;
  payload: SessionPayload;
} {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: claims.uid,
    email: claims.email,
    nama: claims.nama || "Pemain Pipo",
    ...(claims.character ? { character: claims.character } : {}),
    ...(claims.kelas ? { kelas: claims.kelas } : {}),
    ...(claims.onboardingStep ? { onboardingStep: claims.onboardingStep } : {}),
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE,
  };

  const headerPart = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${headerPart}.${payloadPart}`;
  const signature = createHmac("sha256", getJwtSecret())
    .update(signingInput)
    .digest();

  return {
    token: `${signingInput}.${base64UrlEncode(signature)}`,
    payload,
  };
}

export function verifySessionJwt(token: string | undefined): SessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  const header = safeJsonParse<{ alg?: string; typ?: string }>(
    base64UrlDecode(headerPart)
  );
  if (!header || header.alg !== "HS256" || header.typ !== "JWT") {
    return null;
  }

  const signingInput = `${headerPart}.${payloadPart}`;
  const expectedSig = createHmac("sha256", getJwtSecret())
    .update(signingInput)
    .digest();
  const actualSig = base64UrlDecode(signaturePart);

  if (
    expectedSig.length !== actualSig.length ||
    !timingSafeEqual(expectedSig, actualSig)
  ) {
    return null;
  }

  const payload = safeJsonParse<SessionPayload>(base64UrlDecode(payloadPart));
  if (!payload) return null;

  const now = Math.floor(Date.now() / 1000);
  if (
    typeof payload.sub !== "string" ||
    !payload.sub ||
    typeof payload.email !== "string" ||
    !payload.email ||
    typeof payload.nama !== "string" ||
    typeof payload.exp !== "number" ||
    typeof payload.iat !== "number" ||
    payload.exp <= now ||
    payload.iat > now + 60 ||
    payload.iss !== JWT_ISSUER ||
    payload.aud !== JWT_AUDIENCE
  ) {
    return null;
  }

  return {
    ...payload,
    character: sanitizeCharacter(payload.character),
    onboardingStep: sanitizeOnboardingStep(payload.onboardingStep),
  };
}

async function getFirebaseJwks(forceRefresh = false): Promise<Map<string, NodeJsonWebKey>> {
  const now = Date.now();
  const cached = globalThis.__pipoFirebaseJwksCache;
  if (!forceRefresh && cached && cached.expiresAt > now && cached.keys.size > 0) {
    return cached.keys;
  }

  const res = await fetch(FIREBASE_JWKS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase JWKS (${res.status})`);
  }

  const data = (await res.json()) as {
    keys?: Array<NodeJsonWebKey & { kid?: string }>;
  };
  const keys = new Map<string, NodeJsonWebKey>();
  for (const key of data.keys ?? []) {
    if (key.kid) {
      keys.set(key.kid, key);
    }
  }

  const cacheControl = res.headers.get("cache-control") ?? "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  globalThis.__pipoFirebaseJwksCache = {
    keys,
    expiresAt: now + Math.max(60, maxAgeSeconds) * 1000,
  };

  return keys;
}

export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseToken> {
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Format JWT tidak valid");
  }

  const [headerPart, payloadPart, signaturePart] = parts;
  const header = safeJsonParse<{ alg?: string; kid?: string }>(
    base64UrlDecode(headerPart)
  );
  if (!header || header.alg !== "RS256" || !header.kid) {
    throw new Error("Header JWT Firebase tidak valid");
  }

  const payload = safeJsonParse<{
    iss?: string;
    aud?: string;
    sub?: string;
    email?: string;
    name?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
  }>(base64UrlDecode(payloadPart));

  if (!payload) {
    throw new Error("Payload JWT Firebase tidak valid");
  }

  const now = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (payload.iss !== expectedIssuer) {
    throw new Error("Issuer JWT tidak sesuai");
  }
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error("Audience JWT tidak sesuai");
  }
  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error("Subject JWT tidak valid");
  }
  if (typeof payload.exp !== "number" || payload.exp <= now) {
    throw new Error("Token JWT sudah kedaluwarsa");
  }
  if (typeof payload.iat !== "number" || payload.iat > now + 300) {
    throw new Error("Waktu penerbitan JWT tidak valid");
  }
  if (typeof payload.auth_time === "number" && payload.auth_time > now + 300) {
    throw new Error("Waktu autentikasi JWT tidak valid");
  }

  let keys = await getFirebaseJwks(false);
  let jwk = keys.get(header.kid);
  if (!jwk) {
    keys = await getFirebaseJwks(true);
    jwk = keys.get(header.kid);
  }
  if (!jwk) {
    throw new Error("Public key JWT Firebase tidak ditemukan");
  }

  const publicKey = createPublicKey({ key: jwk, format: "jwk" });
  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${headerPart}.${payloadPart}`);
  verifier.end();

  const signatureValid = verifier.verify(publicKey, base64UrlDecode(signaturePart));
  if (!signatureValid) {
    throw new Error("Signature JWT Firebase tidak valid");
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : "",
    name: typeof payload.name === "string" ? payload.name : undefined,
  };
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export function getSessionFromRequest(request: NextRequest): SessionPayload | null {
  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionJwt(cookieToken);
}

export function toPublicUser(payload: SessionPayload): SessionUserClaims {
  return {
    uid: payload.sub,
    email: payload.email,
    nama: payload.nama,
    ...(payload.character ? { character: payload.character } : {}),
    ...(payload.kelas ? { kelas: payload.kelas } : {}),
    ...(payload.onboardingStep ? { onboardingStep: payload.onboardingStep } : {}),
  };
}

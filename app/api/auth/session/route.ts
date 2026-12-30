import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  extractBearerToken,
  getSessionFromRequest,
  isSecureRequest,
  sanitizeCharacter,
  sanitizeOnboardingStep,
  sanitizeText,
  signSessionJwt,
  toPublicUser,
  verifyFirebaseIdToken,
} from "@/lib/jwt";

interface SessionBody {
  nama?: unknown;
  character?: unknown;
  kelas?: unknown;
  onboardingStep?: unknown;
}

function attachSessionCookie(
  response: NextResponse,
  token: string,
  request: Request
) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(request),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function GET(request: NextRequest) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: toPublicUser(session),
      expiresAt: session.exp * 1000,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const idToken = extractBearerToken(request);
  if (!idToken) {
    return NextResponse.json(
      { error: "Authorization Bearer token wajib dikirim" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let verified;
  try {
    verified = await verifyFirebaseIdToken(idToken);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Token autentikasi tidak valid";
    return NextResponse.json(
      { error: message },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  let body: SessionBody = {};
  try {
    body = (await request.json()) as SessionBody;
  } catch {
    // Empty body is valid
  }

  const existing = getSessionFromRequest(request);
  const sameUser = existing && existing.sub === verified.uid ? existing : null;

  const nama =
    sanitizeText(body.nama, 40) ??
    sameUser?.nama ??
    verified.name ??
    (verified.email ? verified.email.split("@")[0] : "Pemain Pipo");
  const character =
    sanitizeCharacter(body.character) ?? sameUser?.character;
  const kelas = sanitizeText(body.kelas, 24) ?? sameUser?.kelas;
  const onboardingStep =
    sanitizeOnboardingStep(body.onboardingStep) ??
    sameUser?.onboardingStep ??
    "character-select";

  const { token, payload } = signSessionJwt({
    uid: verified.uid,
    email: verified.email || sameUser?.email || "",
    nama,
    character,
    kelas,
    onboardingStep,
  });

  const response = NextResponse.json(
    {
      authenticated: true,
      user: toPublicUser(payload),
      expiresAt: payload.exp * 1000,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
  attachSessionCookie(response, token, request);
  return response;
}

export async function PATCH(request: NextRequest) {
  let session = getSessionFromRequest(request);

  // Allow authenticating via Firebase Bearer JWT if cookie expired/missing
  if (!session) {
    const idToken = extractBearerToken(request);
    if (!idToken) {
      return NextResponse.json(
        { error: "Sesi belum aktif atau JWT tidak valid" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
    try {
      const verified = await verifyFirebaseIdToken(idToken);
      const { payload } = signSessionJwt({
        uid: verified.uid,
        email: verified.email,
        nama: verified.name ?? verified.email.split("@")[0] ?? "Pemain Pipo",
        onboardingStep: "character-select",
      });
      session = payload;
    } catch {
      return NextResponse.json(
        { error: "Token autentikasi tidak valid" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  let body: SessionBody = {};
  try {
    body = (await request.json()) as SessionBody;
  } catch {
    return NextResponse.json(
      { error: "Body JSON tidak valid" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { token, payload } = signSessionJwt({
    uid: session.sub,
    email: session.email,
    nama: sanitizeText(body.nama, 40) ?? session.nama,
    character: sanitizeCharacter(body.character) ?? session.character,
    kelas:
      body.kelas === ""
        ? undefined
        : sanitizeText(body.kelas, 24) ?? session.kelas,
    onboardingStep:
      sanitizeOnboardingStep(body.onboardingStep) ?? session.onboardingStep,
  });

  const response = NextResponse.json(
    {
      authenticated: true,
      user: toPublicUser(payload),
      expiresAt: payload.exp * 1000,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
  attachSessionCookie(response, token, request);
  return response;
}

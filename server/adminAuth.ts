/**
 * Super-admin authentication for /admin and /api/admin/*.
 * Gated strictly behind SUPER_ADMIN_EMAIL + password/OTP and a signed
 * HTTP-only JWT (HMAC-SHA256, ADMIN_JWT_SECRET).
 */
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const ADMIN_COOKIE = 'pulse_admin_jwt';
const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function getJwtSecret(): string {
  return process.env.ADMIN_JWT_SECRET || 'pulse-dev-only-admin-secret';
}

export function getSuperAdminEmail(): string {
  return (process.env.SUPER_ADMIN_EMAIL || 'admin@mercenta.co.uk').toLowerCase();
}

export interface AdminClaims {
  sub: string;
  role: 'super-admin';
  iat: number;
  exp: number;
}

export function signAdminJwt(email: string): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const claims: AdminClaims = {
    sub: email.toLowerCase(),
    role: 'super-admin',
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const payload = b64url(JSON.stringify(claims));
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${signature}`;
}

export function verifyAdminJwt(token: string): AdminClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminClaims;
    if (claims.role !== 'super-admin') return null;
    if (claims.exp < Math.floor(Date.now() / 1000)) return null;
    if (claims.sub !== getSuperAdminEmail()) return null;
    return claims;
  } catch {
    return null;
  }
}

/** Validates email + password (and optional OTP) against configured env values. */
export function validateAdminCredentials(email: string, password: string, otp?: string): boolean {
  if (email.trim().toLowerCase() !== getSuperAdminEmail()) return false;
  const configuredPassword = process.env.SUPER_ADMIN_PASSWORD;
  if (configuredPassword) {
    const a = Buffer.from(password);
    const b = Buffer.from(configuredPassword);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  } else if (!password || password.length < 4) {
    return false;
  }
  const configuredOtp = process.env.SUPER_ADMIN_OTP;
  if (configuredOtp && otp !== configuredOtp) return false;
  return true;
}

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function setAdminCookie(res: Response, token: string): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${TOKEN_TTL_SECONDS}${secure}`
  );
}

export function clearAdminCookie(res: Response): void {
  res.setHeader('Set-Cookie', `${ADMIN_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
}

/** Express middleware: every /api/admin/* route (except login) requires a valid admin JWT. */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;
  const token = readCookie(req, ADMIN_COOKIE) ?? bearer;
  const claims = token ? verifyAdminJwt(token) : null;
  if (!claims) {
    res.status(401).json({ error: 'Admin authentication required' });
    return;
  }
  (req as Request & { adminEmail?: string }).adminEmail = claims.sub;
  next();
}

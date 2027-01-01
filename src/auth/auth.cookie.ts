import type { CookieOptions, Response } from 'express';

export const AUTH_COOKIE_NAME = 'access_token';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const baseOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
});

export function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...baseOptions(),
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE_NAME, baseOptions());
}

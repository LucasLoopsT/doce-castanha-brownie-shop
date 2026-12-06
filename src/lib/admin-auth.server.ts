import { useSession } from "@tanstack/react-start/server";

export interface AdminSession { admin?: true; email?: string }

// Built per call: env is injected per request on Workers.
export function sessionConfig() {
  return {
    password: process.env["SESSION_SECRET"]!,
    name: "dc-admin",
    maxAge: 60 * 60 * 8,
    cookie: { sameSite: "none" as const, secure: true, httpOnly: true, path: "/" },
  };
}

export function getAdminSession() {
  return useSession<AdminSession>(sessionConfig());
}

/** Constant-time-ish string compare. */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAdminSession, safeEqual } from "./admin-auth.server";

// Credenciais ficam em segredos do servidor (ADMIN_EMAIL / ADMIN_PASSWORD), nunca no frontend.
export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().trim().email().max(255), password: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    const email = process.env["ADMIN_EMAIL"] ?? "";
    const password = process.env["ADMIN_PASSWORD"] ?? "";
    const ok = !!email && !!password && safeEqual(data.email.toLowerCase(), email.trim().toLowerCase()) && safeEqual(data.password, password);
    if (!ok) {
      await new Promise((r) => setTimeout(r, 400));
      return { ok: false as const };
    }
    const session = await getAdminSession();
    await session.update({ admin: true, email: data.email.toLowerCase() });
    return { ok: true as const };
  });

export const getAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const session = await getAdminSession();
  return session.data.admin ? { email: session.data.email ?? "" } : null;
});

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const session = await getAdminSession();
  await session.clear();
  return { ok: true };
});

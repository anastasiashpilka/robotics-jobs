import type { NextAuthConfig } from "next-auth";

// Edge-safe config — no Node.js-only imports (no bcryptjs, no DB driver).
// Used by proxy.ts (edge runtime) to validate sessions and protect routes.
export const authConfig = {
  providers: [], // full providers live in auth.ts
  pages: {
    signIn: "/sign-in",
    newUser: "/sign-up",
    error: "/sign-in",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;
      const isProtected =
        pathname.startsWith("/admin") ||
        pathname.startsWith("/post-job") ||
        pathname.startsWith("/saved") ||
        pathname.startsWith("/employer");
      if (isProtected && !isLoggedIn) return false;
      return true;
    },
  },
} satisfies NextAuthConfig;

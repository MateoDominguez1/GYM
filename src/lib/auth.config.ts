import type { NextAuthConfig } from "next-auth";

// Edge-safe config: no Prisma / Node-only imports here, so it can be used
// from middleware (Edge runtime). The full config in `auth.ts` extends this
// with the Credentials provider's `authorize`, which does touch Prisma.
export const authConfig = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    session: ({ session, token }) => {
      if (session.user) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

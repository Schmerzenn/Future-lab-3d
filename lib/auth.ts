import type { NextAuthOptions, Session } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { authorizeUser } from "@/features/auth/auth.service";
import { parseLoginPayload } from "@/features/auth/auth.validation";
import { canAccessAdmin } from "@/lib/roles";
import { prisma } from "@/lib/db/prisma";

const authSecret = process.env.NEXTAUTH_SECRET;

if (!authSecret) {
  throw new Error("NEXTAUTH_SECRET must be configured");
}

export const authOptions: NextAuthOptions = {
  pages: {
    signIn: "/login"
  },
  providers: [
    CredentialsProvider({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      name: "Email and password",
      async authorize(credentials) {
        try {
          const input = parseLoginPayload(credentials);

          return authorizeUser(input);
        } catch {
          return null;
        }
      }
    })
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.image = user.image;
        token.phone = user.phone;
        token.role = user.role;
        token.name = user.name;
        token.email = user.email;
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id);
        session.user.image = typeof token.image === "string" ? token.image : null;
        session.user.phone = token.phone ?? null;
        session.user.role =
          typeof token.role === "string" && canAccessAdmin(token.role)
            ? token.role
            : "CUSTOMER";
        session.user.name = token.name ?? null;
        session.user.email = token.email ?? null;
      }

      return session;
    }
  },
  secret: authSecret,
  session: {
    strategy: "jwt"
  }
};

export function getServerAuthSession() {
  return getServerSession(authOptions);
}

export async function getCurrentUser() {
  const session = (await getServerAuthSession()) as Session | null;

  if (!session?.user?.id) {
    return null;
  }

  // JWT claims can outlive a role change or account deletion.
  return prisma.user.findUnique({
    select: {
      email: true,
      id: true,
      image: true,
      name: true,
      phone: true,
      role: true
    },
    where: { id: session.user.id }
  });
}

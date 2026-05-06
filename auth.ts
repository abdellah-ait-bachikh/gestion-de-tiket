// auth.ts - Version corrigée
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/drizzle/index";
import {  UserRole, users } from "@/drizzle/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { getCurrentMySQLDate } from "@/lib/utils/date";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials): Promise<any> {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email et mot de passe requis");
        }

        const user = await db.query.users.findFirst({
          where: and(
            eq(users.email, credentials.email as string),
            isNull(users.deletedAt),
          ),
          with: {
            division: true,
          },
        });

        if (!user) {
          throw new Error("Email ou mot de passe incorrect");
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password,
        );

        if (!isValid) {
         
          throw new Error("Email ou mot de passe incorrect");
        }

        await db
          .update(users)
          .set({ lastLoginAt: getCurrentMySQLDate() })
          .where(eq(users.id, user.id));

      

        // Ajouter emailVerified avec une date ou null
        return {
          id: user.id,
          email: user.email,
          emailVerified: new Date(), // Ajout requis par AdapterUser
          name: user.fullName,
          fullName: user.fullName,
          role: user.role,
          divisionId: user.divisionId,
          division: user.division,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          lastLoginAt: user.lastLoginAt,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.role = user.role;
        token.fullName = user.fullName;
        token.divisionId = user.divisionId;
        token.division = user.division;
        token.createdAt = user.createdAt;
        token.updatedAt = user.updatedAt;
        token.lastLoginAt = user.lastLoginAt;
      }

      if (trigger === "update" && session?.user) {
        Object.assign(token, session.user);
      }

      return token;
    },

    async session({ session, token }) {
      if (token) {
        session.user = {
          id: token.id as string,
          email: token.email as string,
          emailVerified: new Date(),
          name: token.fullName as string,
          fullName: token.fullName as string,
          role: token.role as UserRole,
          divisionId: token.divisionId as string | null,
          division: token.division as any,
          createdAt: token.createdAt as string,
          updatedAt: token.updatedAt as string,
          lastLoginAt: token.lastLoginAt as string | null,
        };
      }

      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
});

export async function refreshUserSession(userId: string) {
  const user = await db.query.users.findFirst({
    where: and(eq(users.id, userId), isNull(users.deletedAt)),
    with: {
      division: true,
    },
  });
  return user;
}

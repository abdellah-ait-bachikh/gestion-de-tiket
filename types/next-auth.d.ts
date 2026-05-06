// types/next-auth.d.ts
import type { UserRole } from "@/drizzle/db/schema";
import type { Division } from "@/drizzle/db/schema";

declare module "next-auth" {
  interface User {
    id: string;
    email: string;
    emailVerified?: Date | null; // Optionnel mais présent
    name: string;
    role: UserRole;
    fullName: string;
    divisionId: string | null;
    division?: Division | null;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: UserRole;
      fullName: string;
      divisionId: string | null;
      division?: Division | null;
      createdAt: string;
      updatedAt: string;
      lastLoginAt: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    email: string;
    role: UserRole;
    fullName: string;
    divisionId: string | null;
    division?: Division | null;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  }
}
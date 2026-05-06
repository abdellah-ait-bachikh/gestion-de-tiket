import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/drizzle";
import { users } from "@/drizzle/db/schema";
import { isNull } from "drizzle-orm";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    if (session.user.role !== "super_admin") {
      return NextResponse.json(
        { error: "Accès réservé aux super administrateurs" },
        { status: 403 }
      );
    }

    const allUsers = await db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(isNull(users.deletedAt))
      .orderBy(users.createdAt);

    const admins = allUsers.filter(u => u.role === "super_admin" || u.role === "admin");

    return NextResponse.json({
      success: true,
      data: {
        users: allUsers,
        admins: admins,
        totalUsers: allUsers.length,
        totalAdmins: admins.length,
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des utilisateurs" },
      { status: 500 }
    );
  }
}
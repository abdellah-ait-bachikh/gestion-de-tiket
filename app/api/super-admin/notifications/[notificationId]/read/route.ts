import { NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import { notifications } from "@/drizzle/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { auth } from "@/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ notificationId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { notificationId } = await params;

    // Utiliser sql`NOW()` pour que MySQL gère le format datetime
    await db
      .update(notifications)
      .set({ 
        isRead: true,
        readAt: sql`NOW()`
      })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, session.user.id)
        )
      );

    return NextResponse.json({
      success: true,
      message: "Notification marquée comme lue",
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    return NextResponse.json(
      { error: "Erreur lors du marquage de la notification" },
      { status: 500 },
    );
  }
}
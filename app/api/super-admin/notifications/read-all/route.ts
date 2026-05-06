import { NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import { notifications } from "@/drizzle/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";

export async function PATCH() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Format correct pour MySQL datetime
    const now = new Date();
    const formattedDate = now.toISOString().slice(0, 19).replace('T', ' ');

    await db
      .update(notifications)
      .set({ 
        isRead: true,
        readAt: formattedDate
      })
      .where(eq(notifications.userId, session.user.id));

    return NextResponse.json({
      success: true,
      message: "Toutes les notifications ont été marquées comme lues",
    });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    return NextResponse.json(
      { error: "Erreur lors du marquage des notifications" },
      { status: 500 },
    );
  }
}
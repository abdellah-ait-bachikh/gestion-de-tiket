import { NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import { notifications, users, missions } from "@/drizzle/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const userNotifications = await db
      .select({
        id: notifications.id,
        title: notifications.title,
        shortMessage: notifications.shortMessage,
        detailedMessage: notifications.detailedMessage,
        category: notifications.category,
        actionType: notifications.actionType,
        priority: notifications.priority,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
        actionLink: notifications.actionLink,
        actionLabel: notifications.actionLabel,
        relatedMissionId: notifications.relatedMissionId,
        relatedUserId: notifications.relatedUserId,
        relatedMission: sql<any>`CASE 
          WHEN ${notifications.relatedMissionId} IS NOT NULL THEN (
            SELECT JSON_OBJECT('title', title, 'status', status, 'priority', priority)
            FROM missions WHERE id = ${notifications.relatedMissionId}
          )
          ELSE NULL
        END`,
        relatedUser: sql<any>`CASE 
          WHEN ${notifications.relatedUserId} IS NOT NULL THEN (
            SELECT JSON_OBJECT('fullName', full_name, 'email', email)
            FROM users WHERE id = ${notifications.relatedUserId}
          )
          ELSE NULL
        END`,
        sentByUser: sql<any>`CASE 
          WHEN ${notifications.sentBy} IS NOT NULL THEN (
            SELECT JSON_OBJECT('fullName', full_name)
            FROM users WHERE id = ${notifications.sentBy}
          )
          ELSE NULL
        END`,
      })
      .from(notifications)
      .where(eq(notifications.userId, session.user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    return NextResponse.json({
      success: true,
      data: userNotifications,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des notifications" },
      { status: 500 },
    );
  }
}
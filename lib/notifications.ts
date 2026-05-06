// lib/notifications/create.ts
import { db } from "@/drizzle";
import { notifications, users } from "@/drizzle/db/schema";
import { eq, desc } from "drizzle-orm";

export async function createNotification(data: {
  userId: string;
  title: string;
  shortMessage: string;
  detailedMessage?: string;
  category: string;
  actionType: string;
  priority: string;
  actionLink?: string;
  actionLabel?: string;
  relatedMissionId?: string | null;
  relatedUserId?: string | null;
  sentBy: string;
}) {
  // Insérer la notification - l'ID est généré automatiquement par UUID() en base
  await db.insert(notifications).values({
    userId: data.userId,
    title: data.title,
    shortMessage: data.shortMessage,
    detailedMessage: data.detailedMessage || null,
    category: data.category as any,
    actionType: data.actionType as any,
    priority: data.priority as any,
    actionLink: data.actionLink || null,
    actionLabel: data.actionLabel || null,
    relatedMissionId: data.relatedMissionId || null,
    relatedUserId: data.relatedUserId || null,
    sentBy: data.sentBy,
    isRead: false,
  });

  // Récupérer la notification par critères uniques
  const [fullNotification] = await db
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
      sentByUser: {
        fullName: users.fullName,
      },
    })
    .from(notifications)
    .leftJoin(users, eq(notifications.sentBy, users.id))
    .where(eq(notifications.userId, data.userId))
    .orderBy(desc(notifications.createdAt))
    .limit(1);

  return fullNotification;
}
// lib/websocket/emit-status-change.ts
import { db } from "@/drizzle";
import { users, missionAssignments } from "@/drizzle/db/schema";
import { and, eq, isNull, desc } from "drizzle-orm";
import { createNotification } from "@/lib/notifications/create";
import { emitToUser, emitToRoom } from "./emit-notification";

export interface StatusChangeNotificationParams {
  mission: {
    id: string;
    title: string;
    createdBy: string | null;
    lastAssignment?: {
      userId?: string;
      userFullName?: string;
    } | null;
  };
  oldStatus: string;
  newStatus: string;
  updatedBy: {
    id: string;
    fullName: string;
  };
  io: any;
}

const statusLabels: Record<string, string> = {
  en_cours: "En cours",
  terminee: "Terminée",
  annulee: "Annulée",
  cloturee: "Clôturée",
};

const actionLabels: Record<string, string> = {
  terminee: "terminée",
  cloturee: "clôturée",
  annulee: "annulée",
  en_cours: "remise en cours",
};

const titleLabels: Record<string, string> = {
  terminee: "✅ Mission terminée",
  cloturee: "📦 Mission clôturée",
  annulee: "❌ Mission annulée",
  en_cours: "🔄 Mission réactivée",
};

const actionTypes: Record<string, string> = {
  terminee: "mission_completed",
  cloturee: "mission_clotured",
  annulee: "mission_cancelled",
  en_cours: "mission_reactivated",
};

const priorities: Record<string, "urgent" | "haute" | "moyenne" | "basse"> = {
  terminee: "moyenne",
  cloturee: "basse",
  annulee: "haute",
  en_cours: "haute",
};

async function getAllSuperAdmins(): Promise<{ id: string; fullName: string }[]> {
  const superAdmins = await db
    .select({ id: users.id, fullName: users.fullName })
    .from(users)
    .where(and(isNull(users.deletedAt), eq(users.role, "super_admin")));
  return superAdmins;
}

async function getLastAssignedUser(missionId: string): Promise<{ userId: string; userFullName: string } | null> {
  const [lastAssignment] = await db
    .select({ 
      userId: missionAssignments.userId, 
      userFullName: users.fullName 
    })
    .from(missionAssignments)
    .leftJoin(users, eq(missionAssignments.userId, users.id))
    .where(and(eq(missionAssignments.missionId, missionId), isNull(missionAssignments.deletedAt)))
    .orderBy(desc(missionAssignments.assignedAt))
    .limit(1);
  
  if (!lastAssignment || !lastAssignment.userId) {
    return null;
  }
  
  return {
    userId: lastAssignment.userId,
    userFullName: lastAssignment.userFullName || "Utilisateur inconnu"
  };
}

async function getCreator(creatorId: string | null): Promise<{ fullName: string } | null> {
  if (!creatorId) return null;
  const [creator] = await db
    .select({ fullName: users.fullName })
    .from(users)
    .where(eq(users.id, creatorId));
  return creator || null;
}

async function createAndEmitNotification(
  userId: string,
  notificationData: {
    title: string;
    shortMessage: string;
    detailedMessage: string;
    category: string;
    actionType: string;
    priority: string;
    actionLink: string;
    actionLabel: string;
    relatedMissionId: string;
    relatedUserId: string;
    sentBy: string;
  }
) {
  // 1. Créer la notification en base de données
  const notification = await createNotification({
    userId,
    title: notificationData.title,
    shortMessage: notificationData.shortMessage,
    detailedMessage: notificationData.detailedMessage,
    category: notificationData.category,
    actionType: notificationData.actionType,
    priority: notificationData.priority,
    actionLink: notificationData.actionLink,
    actionLabel: notificationData.actionLabel,
    relatedMissionId: notificationData.relatedMissionId,
    relatedUserId: notificationData.relatedUserId,
    sentBy: notificationData.sentBy,
  });
  
  // 2. Émettre en temps réel via Socket.IO
  if (notification) {
    emitToUser(userId, notification);
    console.log(`📡 Notification envoyée à l'utilisateur ${userId}`);
  }
  
  return notification;
}

export async function sendStatusChangeNotifications(params: StatusChangeNotificationParams): Promise<void> {
  const { mission, oldStatus, newStatus, updatedBy, io } = params;
  
  // Récupérer tous les super admins
  const allSuperAdmins = await getAllSuperAdmins();
  const superAdminIds = allSuperAdmins.map(sa => sa.id);
  const superAdminNames: Record<string, string> = {};
  allSuperAdmins.forEach(sa => { superAdminNames[sa.id] = sa.fullName; });
  
  // Récupérer le dernier employé assigné
  const lastAssigned = await getLastAssignedUser(mission.id);
  const assignedUserId = lastAssigned?.userId;
  const assignedUserName = lastAssigned?.userFullName;
  
  // Récupérer le nom du créateur
  const creator = await getCreator(mission.createdBy);
  const creatorName = creator?.fullName;
  
  const actionLabel = actionLabels[newStatus] || "a été mise à jour";
  const oldStatusLabel = statusLabels[oldStatus] || oldStatus;
  const newStatusLabel = statusLabels[newStatus] || newStatus;
  
  const isCreatorPerformingAction = mission.createdBy === updatedBy.id;
  
  // Base de la notification
  const notificationBase = {
    title: titleLabels[newStatus] || "📋 Changement de statut",
    shortMessage: `La mission "${mission.title}" a été ${actionLabel} par ${updatedBy.fullName}`,
    detailedMessage: `La mission "${mission.title}" a changé de statut de "${oldStatusLabel}" à "${newStatusLabel}" par ${updatedBy.fullName}.`,
    category: "mission" as const,
    actionType: actionTypes[newStatus] || "mission_updated",
    priority: priorities[newStatus] || "moyenne",
    actionLink: `/dashboard/missions/${mission.id}`,
    actionLabel: "Voir la mission",
    relatedMissionId: mission.id,
    relatedUserId: updatedBy.id,
    sentBy: updatedBy.id,
  };

  // Déterminer les destinataires UNIQUES (sans doublon)
  const recipients = new Set<string>();
  
  // 1. Ajouter le créateur de la mission (TOUJOURS, même si c'est lui qui fait l'action)
  if (mission.createdBy && !superAdminIds.includes(mission.createdBy)) {
    recipients.add(mission.createdBy);
  }
  
  // 2. Ajouter le dernier employé assigné (s'il existe et s'il n'est pas le créateur)
  if (assignedUserId && assignedUserId !== mission.createdBy && !superAdminIds.includes(assignedUserId)) {
    recipients.add(assignedUserId);
  }
  
  console.log(`📡 Destinataires individuels: ${Array.from(recipients).join(', ')}`);
  console.log(`📡 Super admins à notifier: ${superAdminIds.filter(id => id !== updatedBy.id).length}`);
  console.log(`📡 Le créateur fait l'action: ${isCreatorPerformingAction}`);
  
  // Envoyer les notifications INDIVIDUELLES (créateur + assigné)
  for (const userId of recipients) {
    let personalizedShortMessage = notificationBase.shortMessage;
    let personalizedDetailedMessage = notificationBase.detailedMessage;
    
    if (userId === mission.createdBy && creatorName) {
      if (isCreatorPerformingAction) {
        personalizedShortMessage = `Vous avez ${actionLabel} votre mission "${mission.title}"`;
        personalizedDetailedMessage = `Vous avez ${actionLabel} la mission "${mission.title}" que vous avez créée. Statut: "${oldStatusLabel}" → "${newStatusLabel}".`;
      } else {
        personalizedShortMessage = `Votre mission "${mission.title}" a été ${actionLabel} par ${updatedBy.fullName}`;
        personalizedDetailedMessage = `La mission "${mission.title}" que vous avez créée a été ${actionLabel} par ${updatedBy.fullName}. Statut: "${oldStatusLabel}" → "${newStatusLabel}".`;
      }
    } else if (userId === assignedUserId && assignedUserName) {
      personalizedShortMessage = `La mission "${mission.title}" à laquelle vous êtes assigné a été ${actionLabel}`;
      personalizedDetailedMessage = `La mission "${mission.title}" à laquelle vous êtes assigné a été ${actionLabel} par ${updatedBy.fullName}. Statut: "${oldStatusLabel}" → "${newStatusLabel}".`;
    }
    
    await createAndEmitNotification(userId, {
      ...notificationBase,
      shortMessage: personalizedShortMessage,
      detailedMessage: personalizedDetailedMessage,
    });
  }
  
  // 🔥 GESTION DES SUPER ADMINS - UNE SEULE NOTIFICATION POUR TOUS
  const otherSuperAdmins = superAdminIds.filter(id => id !== updatedBy.id);
  
  if (otherSuperAdmins.length > 0 && io) {
    // Créer une NOTIFICATION UNIQUE dans la DB (pour le premier super admin)
    const firstSuperAdminId = otherSuperAdmins[0];
    
    const superAdminNotification = await createNotification({
      userId: firstSuperAdminId,
      title: notificationBase.title,
      shortMessage: notificationBase.shortMessage,
      detailedMessage: `La mission "${mission.title}" a été ${actionLabel} par ${updatedBy.fullName}. Statut: "${oldStatusLabel}" → "${newStatusLabel}".`,
      category: notificationBase.category,
      actionType: notificationBase.actionType,
      priority: notificationBase.priority,
      actionLink: notificationBase.actionLink,
      actionLabel: notificationBase.actionLabel,
      relatedMissionId: notificationBase.relatedMissionId,
      relatedUserId: notificationBase.relatedUserId,
      sentBy: notificationBase.sentBy,
    });
    
    if (superAdminNotification) {
      // Émettre UNE SEULE FOIS à la room des super admins
      emitToRoom("role-super_admin", superAdminNotification);
      console.log(`📡 Broadcast UNIQUE à la room role-super_admin (${otherSuperAdmins.length} super admins)`);
    }
  }
  
  console.log(`📡 Notifications envoyées: ${recipients.size} individuelles + ${otherSuperAdmins.length > 0 ? 1 : 0} broadcast aux super admins`);
}
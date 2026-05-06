// app/api/super-admin/missions/[missionId]/delete/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import {
  missions,
  missionAssignments,
  users,
} from "@/drizzle/db/schema";
import { and, desc, eq, isNull } from "drizzle-orm";
import { auth } from "@/auth";
import { createNotification } from "@/lib/notifications/create";
import { emitToUser, emitToRoom } from "@/lib/websocket/emit-notification";

async function sendDeletionNotifications(
  mission: { id: string; title: string; createdBy: string | null; divisionId: string },
  updatedBy: { id: string; fullName: string },
  io: any
) {
  // Récupérer tous les super admins
  const allSuperAdmins = await db
    .select({ id: users.id, fullName: users.fullName })
    .from(users)
    .where(and(isNull(users.deletedAt), eq(users.role, "super_admin")));

  const superAdminIds = allSuperAdmins.map(sa => sa.id);
  
  // Récupérer le dernier employé assigné
  const [lastAssignment] = await db
    .select({ userId: missionAssignments.userId, userFullName: users.fullName })
    .from(missionAssignments)
    .leftJoin(users, eq(missionAssignments.userId, users.id))
    .where(and(eq(missionAssignments.missionId, mission.id), isNull(missionAssignments.deletedAt)))
    .orderBy(desc(missionAssignments.assignedAt))
    .limit(1);

  const assignedUserId = lastAssignment?.userId;
  const assignedUserName = lastAssignment?.userFullName;
  
  // Récupérer le nom du créateur
  const [creator] = await db
    .select({ fullName: users.fullName })
    .from(users)
    .where(eq(users.id, mission.createdBy || ""));
  const creatorName = creator?.fullName;

  const notificationBase = {
    title: "🗑️ Mission supprimée",
    shortMessage: `La mission "${mission.title}" a été supprimée par ${updatedBy.fullName}`,
    detailedMessage: `La mission "${mission.title}" a été supprimée du système par ${updatedBy.fullName}.`,
    category: "mission" as const,
    actionType: "mission_deleted" as const,
    priority: "haute" as const,
    actionLink: `/dashboard/missions/${mission.id}`,
    actionLabel: "Voir les détails",
    relatedMissionId: mission.id,
    relatedUserId: updatedBy.id,
    sentBy: updatedBy.id,
  };

  // Déterminer les destinataires UNIQUES (sans doublon et sans l'utilisateur qui a fait l'action)
  const recipients = new Set<string>();
  
  // 1. Ajouter le créateur de la mission (si différent de l'utilisateur actuel)
  if (mission.createdBy && mission.createdBy !== updatedBy.id && !superAdminIds.includes(mission.createdBy)) {
    recipients.add(mission.createdBy);
  }
  
  // 2. Ajouter le dernier employé assigné (si différent de l'utilisateur actuel et différent du créateur)
  if (assignedUserId && assignedUserId !== updatedBy.id && assignedUserId !== mission.createdBy && !superAdminIds.includes(assignedUserId)) {
    recipients.add(assignedUserId);
  }
  
  console.log(`📡 Destinataires individuels pour suppression: ${Array.from(recipients).join(', ')}`);
  console.log(`📡 Super admins à notifier: ${superAdminIds.filter(id => id !== updatedBy.id).length}`);
  
  // Envoyer les notifications INDIVIDUELLES (créateur + assigné)
  for (const userId of recipients) {
    let personalizedMessage = notificationBase.detailedMessage;
    
    if (userId === mission.createdBy && creatorName) {
      personalizedMessage = `La mission "${mission.title}" que vous avez créée a été supprimée par ${updatedBy.fullName}.`;
    } else if (userId === assignedUserId && assignedUserName) {
      personalizedMessage = `La mission "${mission.title}" à laquelle vous étiez assigné a été supprimée par ${updatedBy.fullName}.`;
    }
    
    const notification = await createNotification({
      userId,
      title: notificationBase.title,
      shortMessage: notificationBase.shortMessage,
      detailedMessage: personalizedMessage,
      category: notificationBase.category,
      actionType: notificationBase.actionType,
      priority: notificationBase.priority,
      actionLink: notificationBase.actionLink,
      actionLabel: notificationBase.actionLabel,
      relatedMissionId: notificationBase.relatedMissionId,
      relatedUserId: notificationBase.relatedUserId,
      sentBy: notificationBase.sentBy,
    });
    
    if (notification) {
      emitToUser(userId, notification);
      console.log(`📡 Notification de suppression envoyée à l'utilisateur: ${userId}`);
    }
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
      detailedMessage: `La mission "${mission.title}" a été supprimée par ${updatedBy.fullName}.`,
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
      console.log(`📡 Broadcast suppression à la room role-super_admin (${otherSuperAdmins.length} super admins)`);
    }
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ missionId: string }> }
) {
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

    const { missionId } = await params;
    const body = await request.json();
    const { selectedYear } = body as { selectedYear?: number };

    // Vérifier si la mission existe
    const [existingMission] = await db
      .select({
        id: missions.id,
        title: missions.title,
        status: missions.status,
        createdBy: missions.createdBy,
        divisionId: missions.divisionId,
        deletedAt: missions.deletedAt,
      })
      .from(missions)
      .where(eq(missions.id, missionId));

    if (!existingMission) {
      return NextResponse.json({ error: "Mission non trouvée" }, { status: 404 });
    }

    // Vérifier si la mission est annulée
    if (existingMission.status !== "annulee") {
      return NextResponse.json(
        { 
          error: "Suppression impossible", 
          message: "Seules les missions annulées peuvent être supprimées" 
        },
        { status: 400 }
      );
    }

    // Vérifier si déjà supprimée
    if (existingMission.deletedAt) {
      return NextResponse.json({ error: "Mission déjà supprimée" }, { status: 400 });
    }

    // Soft delete : mettre à jour deletedAt
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    await db
      .update(missions)
      .set({ deletedAt: now })
      .where(eq(missions.id, missionId));

    // ==================== SOCKET.IO ÉMISSIONS ====================
    const io = (global as any).io;
    if (io) {
      // Émettre l'événement de suppression
      const deleteEventData = {
        missionId: missionId,
        missionTitle: existingMission.title,
        missionStatus: existingMission.status,
        divisionId: existingMission.divisionId,
        createdBy: existingMission.createdBy,
        deletedBy: { id: session.user.id, fullName: session.user.fullName },
        deletedAt: now,
      };

      // Émettre à toutes les rooms concernées
      io.to("super-admin-room").emit("mission-deleted", deleteEventData);
      io.to("admin-room").emit("mission-deleted", deleteEventData);
      
      // Émettre à la division concernée
      if (existingMission.divisionId) {
        io.to(`division-${existingMission.divisionId}`).emit("mission-deleted", deleteEventData);
      }
      
      // Émettre au créateur de la mission
      if (existingMission.createdBy && existingMission.createdBy !== session.user.id) {
        io.to(`user-${existingMission.createdBy}`).emit("mission-deleted", deleteEventData);
      }

      // Émettre à l'employé assigné
      const [lastAssignment] = await db
        .select({ userId: missionAssignments.userId })
        .from(missionAssignments)
        .where(and(eq(missionAssignments.missionId, missionId), isNull(missionAssignments.deletedAt)))
        .orderBy(desc(missionAssignments.assignedAt))
        .limit(1);
      
      if (lastAssignment?.userId && lastAssignment.userId !== session.user.id) {
        io.to(`user-${lastAssignment.userId}`).emit("mission-deleted", deleteEventData);
      }

      console.log("📡 Événement mission-deleted émis");

      // Envoyer les notifications (création DB + émission socket)
      await sendDeletionNotifications(
        { 
          id: missionId, 
          title: existingMission.title, 
          createdBy: existingMission.createdBy,
          divisionId: existingMission.divisionId 
        },
        { id: session.user.id, fullName: session.user.fullName },
        io
      );
    }

    return NextResponse.json({
      success: true,
      message: `Mission "${existingMission.title}" supprimée avec succès`,
      data: {
        missionId: missionId,
        deletedAt: now,
      },
    });
  } catch (error) {
    console.error("Error deleting mission:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression de la mission" },
      { status: 500 }
    );
  }
}
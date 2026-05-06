// app/api/super-admin/missions/[missionId]/restore/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import {
  missions,
  missionAssignments,
  users,
} from "@/drizzle/db/schema";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { auth } from "@/auth";
import { createNotification } from "@/lib/notifications/create";
import { emitToUser, emitToRoom } from "@/lib/websocket/emit-notification";

// ✅ Fonction pour envoyer les notifications de restauration
async function sendRestoreNotifications(
  mission: { 
    id: string; 
    title: string; 
    createdBy: string | null; 
    divisionId: string;
    lastAssignment?: { userId: string; userFullName?: string } | null;
  },
  restoredBy: { id: string; fullName: string },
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
    title: "🔄 Mission restaurée",
    shortMessage: `La mission "${mission.title}" a été restaurée par ${restoredBy.fullName}`,
    detailedMessage: `La mission "${mission.title}" a été restaurée et est à nouveau active par ${restoredBy.fullName}.`,
    category: "mission" as const,
    actionType: "mission_reactivated" as const,
    priority: "moyenne" as const,
    actionLink: `/dashboard/missions/${mission.id}`,
    actionLabel: "Voir la mission",
    relatedMissionId: mission.id,
    relatedUserId: restoredBy.id,
    sentBy: restoredBy.id,
  };

  // Déterminer les destinataires UNIQUES (sans doublon et sans l'utilisateur qui a fait l'action)
  const recipients = new Set<string>();
  
  // 1. Ajouter le créateur de la mission (si différent de l'utilisateur actuel)
  if (mission.createdBy && mission.createdBy !== restoredBy.id && !superAdminIds.includes(mission.createdBy)) {
    recipients.add(mission.createdBy);
  }
  
  // 2. Ajouter le dernier employé assigné (si différent de l'utilisateur actuel et différent du créateur)
  if (assignedUserId && assignedUserId !== restoredBy.id && assignedUserId !== mission.createdBy && !superAdminIds.includes(assignedUserId)) {
    recipients.add(assignedUserId);
  }
  
  console.log(`📡 Destinataires individuels pour restauration: ${Array.from(recipients).join(', ')}`);
  console.log(`📡 Super admins à notifier: ${superAdminIds.filter(id => id !== restoredBy.id).length}`);
  
  // Envoyer les notifications INDIVIDUELLES (créateur + assigné)
  for (const userId of recipients) {
    let personalizedMessage = notificationBase.detailedMessage;
    
    if (userId === mission.createdBy && creatorName) {
      personalizedMessage = `La mission "${mission.title}" que vous avez créée a été restaurée par ${restoredBy.fullName}. Elle est à nouveau active dans le système.`;
    } else if (userId === assignedUserId && assignedUserName) {
      personalizedMessage = `La mission "${mission.title}" à laquelle vous étiez assigné a été restaurée par ${restoredBy.fullName}. Vous pouvez à nouveau y accéder.`;
    }
    
    const notification = await createNotification({
      userId,
      title: notificationBase.title,
      shortMessage: userId === mission.createdBy ? `Votre mission "${mission.title}" a été restaurée par ${restoredBy.fullName}` : notificationBase.shortMessage,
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
      console.log(`📡 Notification de restauration envoyée à l'utilisateur: ${userId}`);
    }
  }
  
  // 🔥 GESTION DES SUPER ADMINS - UNE SEULE NOTIFICATION POUR TOUS
  const otherSuperAdmins = superAdminIds.filter(id => id !== restoredBy.id);
  
  if (otherSuperAdmins.length > 0 && io) {
    // Créer une NOTIFICATION UNIQUE dans la DB (pour le premier super admin)
    const firstSuperAdminId = otherSuperAdmins[0];
    
    const superAdminNotification = await createNotification({
      userId: firstSuperAdminId,
      title: notificationBase.title,
      shortMessage: notificationBase.shortMessage,
      detailedMessage: `La mission "${mission.title}" a été restaurée par ${restoredBy.fullName}.`,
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
      console.log(`📡 Broadcast restauration à la room role-super_admin (${otherSuperAdmins.length} super admins)`);
    }
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ missionId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    if (session.user.role !== "super_admin") {
      return NextResponse.json(
        { error: "Accès réservé aux super administrateurs" },
        { status: 403 },
      );
    }

    const { missionId } = await params;

    // Récupérer la mission AVANT restauration
    const [existingMission] = await db
      .select({
        id: missions.id,
        title: missions.title,
        status: missions.status,
        priority: missions.priority,
        description: missions.description,
        dueDate: missions.dueDate,
        createdAt: missions.createdAt,
        divisionId: missions.divisionId,
        createdBy: missions.createdBy,
        completedAt: missions.completedAt,
        cloturedAt: missions.cloturedAt,
        satisfaction: missions.satisfaction,
        satisfactionComment: missions.satisfactionComment,
        satisfiedAt: missions.satisfiedAt,
        satisfiedBy: missions.satisfiedBy,
        deletedAt: missions.deletedAt,
        creatorName: users.fullName,
      })
      .from(missions)
      .leftJoin(users, eq(missions.createdBy, users.id))
      .where(eq(missions.id, missionId));

    if (!existingMission) {
      return NextResponse.json({ error: "Mission non trouvée" }, { status: 404 });
    }

    // Vérifier si la mission est bien supprimée
    if (!existingMission.deletedAt) {
      return NextResponse.json(
        { error: "Cette mission n'est pas supprimée" },
        { status: 400 }
      );
    }

    // Restaurer la mission : mettre deletedAt à null
    await db
      .update(missions)
      .set({ deletedAt: null })
      .where(eq(missions.id, missionId));

    // Récupérer la mission complète après restauration
    const getLastAssignmentDone = () => sql<any>`(
      SELECT JSON_OBJECT('userId', ma.user_id, 'userFullName', u.full_name, 'doneAt', ma.done_at)
      FROM mission_assignments ma
      LEFT JOIN users u ON ma.user_id = u.id
      WHERE ma.mission_id = missions.id AND ma.is_done = true AND ma.deleted_at IS NULL
      ORDER BY ma.done_at DESC LIMIT 1
    )`;

    const getLastAssignment = () => sql<any>`(
      SELECT JSON_OBJECT('userId', ma.user_id, 'userFullName', u.full_name, 'doneAt', ma.done_at)
      FROM mission_assignments ma
      LEFT JOIN users u ON ma.user_id = u.id
      WHERE ma.mission_id = missions.id AND ma.deleted_at IS NULL
      ORDER BY ma.done_at DESC LIMIT 1
    )`;

    const [fullMission] = await db
      .select({
        id: missions.id,
        title: missions.title,
        description: missions.description,
        status: missions.status,
        priority: missions.priority,
        dueDate: missions.dueDate,
        createdAt: missions.createdAt,
        divisionId: missions.divisionId,
        createdBy: missions.createdBy,
        creatorName: users.fullName,
        divisionName: sql<string>`(SELECT name FROM divisions WHERE id = ${missions.divisionId})`,
        solution: missions.solution,
        completedAt: missions.completedAt,
        cloturedAt: missions.cloturedAt,
        satisfaction: missions.satisfaction,
        satisfactionComment: missions.satisfactionComment,
        satisfiedAt: missions.satisfiedAt,
        deletedAt: missions.deletedAt,
        satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
        completedByName: sql<string>`(
          SELECT u.full_name FROM mission_assignments ma 
          LEFT JOIN users u ON ma.user_id = u.id 
          WHERE ma.mission_id = missions.id AND ma.is_done = true AND ma.deleted_at IS NULL 
          ORDER BY ma.done_at DESC LIMIT 1
        )`,
        subMissionsCount: sql<number>`(SELECT COUNT(*) FROM missions sub WHERE sub.parent_mission_id = missions.id AND sub.deleted_at IS NULL)`,
        lastAssignment:
          existingMission.status === "terminee" || existingMission.status === "cloturee"
            ? getLastAssignmentDone()
            : getLastAssignment(),
      })
      .from(missions)
      .leftJoin(users, eq(missions.createdBy, users.id))
      .where(eq(missions.id, missionId));

    // ==================== SOCKET.IO ÉMISSIONS ====================
    const io = (global as any).io;
    if (io) {
      const restoreEventData = {
        mission: fullMission,
        restoredBy: { id: session.user.id, fullName: session.user.fullName },
        restoredAt: new Date().toISOString(),
      };

      // 1. Émettre aux super admins
      io.to("super-admin-room").emit("mission-restored", restoreEventData);
      console.log("📡 Restore émis à super-admin-room");

      // 2. Émettre à la division concernée
      if (fullMission.divisionId) {
        io.to(`division-${fullMission.divisionId}`).emit("mission-restored", restoreEventData);
        console.log(`📡 Restore émis à division-${fullMission.divisionId}`);
      }

      // 3. Émettre à l'employé assigné
      if (fullMission.lastAssignment?.userId && fullMission.lastAssignment.userId !== session.user.id) {
        io.to(`user-${fullMission.lastAssignment.userId}`).emit("mission-restored", restoreEventData);
        console.log(`📡 Restore émis à l'employé: user-${fullMission.lastAssignment.userId}`);
      }

      // 4. Émettre au créateur (seulement si pas déjà couvert par division)
      if (fullMission.createdBy && fullMission.createdBy !== session.user.id) {
        const [creator] = await db
          .select({ role: users.role, divisionId: users.divisionId })
          .from(users)
          .where(eq(users.id, fullMission.createdBy));
        
        const isAdminOfThisDivision = creator?.role === "admin" && creator?.divisionId === fullMission.divisionId;
        
        if (!isAdminOfThisDivision) {
          io.to(`user-${fullMission.createdBy}`).emit("mission-restored", restoreEventData);
          console.log(`📡 Restore émis au créateur: user-${fullMission.createdBy}`);
        } else {
          console.log(`⏭️ Créateur déjà couvert par division-${fullMission.divisionId}`);
        }
      }

      // ✅ ENVOYER LES NOTIFICATIONS (DB + broadcast)
      await sendRestoreNotifications(
        {
          id: fullMission.id,
          title: fullMission.title,
          createdBy: fullMission.createdBy,
          divisionId: fullMission.divisionId,
          lastAssignment: fullMission.lastAssignment as any,
        },
        { id: session.user.id, fullName: session.user.fullName },
        io
      );
    }

    return NextResponse.json({
      success: true,
      message: `Mission "${existingMission.title}" restaurée avec succès`,
      data: {
        mission: fullMission,
      },
    });
  } catch (error) {
    console.error("Error restoring mission:", error);
    return NextResponse.json(
      { error: "Erreur lors de la restauration" },
      { status: 500 },
    );
  }
}
// app/api/admin/missions/[missionId]/delete/route.ts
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
import { emitStatsUpdate } from "@/lib/websocket/emit-stats";
import { emitToUser, emitToRoom } from "@/lib/websocket/emit-notification";

// Helper pour récupérer les stats mises à jour pour l'admin (scopées à sa division)
async function getUpdatedStatsForAdmin(yearFilter: number | null, divisionId: string) {
  const getYearlyFilter = () => {
    if (yearFilter) {
      return sql`YEAR(${missions.createdAt}) = ${yearFilter}`;
    }
    return sql`1=1`;
  };

  const [allTimeUsersStats, allTimeMissionsStats, allTimeDeletedMissionsStats, yearlyUsersStats, yearlyMissionsStats, monthlyStatsData] = await Promise.all([
    db.select({
      total: sql<number>`count(*)`,
      admin: sql<number>`sum(case when role = 'admin' then 1 else 0 end)`,
      employe: sql<number>`sum(case when role = 'employe' then 1 else 0 end)`,
      actifs: sql<number>`sum(case when deleted_at is null then 1 else 0 end)`,
    }).from(users).where(and(isNull(users.deletedAt), eq(users.divisionId, divisionId))),

    db.select({
      total: sql<number>`count(*)`,
      enCours: sql<number>`sum(case when status = 'en_cours' then 1 else 0 end)`,
      terminee: sql<number>`sum(case when status = 'terminee' then 1 else 0 end)`,
      annulee: sql<number>`sum(case when status = 'annulee' then 1 else 0 end)`,
      cloturee: sql<number>`sum(case when status = 'cloturee' then 1 else 0 end)`,
    }).from(missions).where(and(isNull(missions.deletedAt), eq(missions.divisionId, divisionId))),

    db.select({ total: sql<number>`count(*)` }).from(missions).where(and(sql`${missions.deletedAt} IS NOT NULL`, eq(missions.divisionId, divisionId))),

    db.select({
      total: sql<number>`count(*)`,
      actifs: sql<number>`sum(case when deleted_at is null then 1 else 0 end)`,
    }).from(users).where(and(isNull(users.deletedAt), eq(users.divisionId, divisionId), yearFilter ? sql`YEAR(${users.createdAt}) = ${yearFilter}` : sql`1=1`)),

    db.select({
      total: sql<number>`count(*)`,
      enCours: sql<number>`sum(case when status = 'en_cours' then 1 else 0 end)`,
      terminee: sql<number>`sum(case when status = 'terminee' then 1 else 0 end)`,
      annulee: sql<number>`sum(case when status = 'annulee' then 1 else 0 end)`,
      cloturee: sql<number>`sum(case when status = 'cloturee' then 1 else 0 end)`,
      urgent: sql<number>`sum(case when priority = 'urgent' then 1 else 0 end)`,
      normal: sql<number>`sum(case when priority = 'normal' then 1 else 0 end)`,
      faible: sql<number>`sum(case when priority = 'faible' then 1 else 0 end)`,
    }).from(missions).where(and(isNull(missions.deletedAt), eq(missions.divisionId, divisionId), getYearlyFilter())),

    db
      .select({
        month: sql<number>`MONTH(${missions.createdAt})`,
        total: sql<number>`count(*)`,
        completed: sql<number>`sum(case when status = 'terminee' then 1 else 0 end)`,
        inProgress: sql<number>`sum(case when status = 'en_cours' then 1 else 0 end)`,
        cancelled: sql<number>`sum(case when status = 'annulee' then 1 else 0 end)`,
        closed: sql<number>`sum(case when status = 'cloturee' then 1 else 0 end)`,
      })
      .from(missions)
      .where(and(isNull(missions.deletedAt), eq(missions.divisionId, divisionId), getYearlyFilter()))
      .groupBy(sql`MONTH(${missions.createdAt})`),
  ]);

  const totalMissionsYearly = yearlyMissionsStats[0]?.total || 0;
  const closedMissionsYearly = yearlyMissionsStats[0]?.cloturee || 0;
  const closureRate = totalMissionsYearly > 0 ? Math.round((closedMissionsYearly / totalMissionsYearly) * 100) : 0;

  const yearlyStats = [
    { title: "Utilisateurs", value: yearlyUsersStats[0]?.total || 0, icon: "Users", textColor: "text-blue-600", bgColor: "bg-blue-100" },
    { title: "Total Tickets", value: totalMissionsYearly, icon: "Ticket", textColor: "text-indigo-600", bgColor: "bg-indigo-100" },
    { title: "Taux clôture", value: closureRate, icon: "TrendingUp", textColor: "text-orange-600", bgColor: "bg-orange-100", subText: `sur ${totalMissionsYearly} tickets` },
    { title: "Tickets clôturés", value: yearlyMissionsStats[0]?.cloturee || 0, icon: "Archive", textColor: "text-gray-600", bgColor: "bg-gray-100" },
    { title: "Tickets terminés", value: yearlyMissionsStats[0]?.terminee || 0, icon: "CheckCircle", textColor: "text-green-600", bgColor: "bg-green-100" },
    { title: "Tickets en cours", value: yearlyMissionsStats[0]?.enCours || 0, icon: "Clock", textColor: "text-yellow-600", bgColor: "bg-yellow-100" },
    { title: "Tickets annulés", value: yearlyMissionsStats[0]?.annulee || 0, icon: "XCircle", textColor: "text-red-600", bgColor: "bg-red-100" },
  ];

  const allTimeStats = [
    { title: "Total Utilisateurs", value: allTimeUsersStats[0]?.total || 0, icon: "Users", textColor: "text-blue-600", bgColor: "bg-blue-100" },
    { title: "Total Tickets", value: allTimeMissionsStats[0]?.total || 0, icon: "Ticket", textColor: "text-green-600", bgColor: "bg-green-100" },
    { title: "Tickets Supprimés", value: allTimeDeletedMissionsStats[0]?.total || 0, icon: "Trash2", textColor: "text-red-600", bgColor: "bg-red-100" },
  ];

  const monthlyStats = [];
  for (let i = 1; i <= 12; i++) {
    const monthData = monthlyStatsData.find((m) => m.month === i);
    monthlyStats.push({
      month: i,
      monthName: new Date(2000, i - 1, 1).toLocaleString("fr-FR", { month: "long" }),
      total: monthData?.total || 0,
      completed: monthData?.completed || 0,
      inProgress: monthData?.inProgress || 0,
      cancelled: monthData?.cancelled || 0,
      closed: monthData?.closed || 0,
    });
  }

  return { yearlyStats, allTimeStats, monthlyStats };
}

async function sendDeletionNotificationsForAdmin(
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
    detailedMessage: `La mission "${mission.title}" a été supprimée de la division par ${updatedBy.fullName}.`,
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
  
  console.log(`📡 Destinataires individuels pour suppression (admin): ${Array.from(recipients).join(', ')}`);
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
    const firstSuperAdminId = otherSuperAdmins[0];
    
    const superAdminNotification = await createNotification({
      userId: firstSuperAdminId,
      title: notificationBase.title,
      shortMessage: notificationBase.shortMessage,
      detailedMessage: `La mission "${mission.title}" a été supprimée par ${updatedBy.fullName} (Admin).`,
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
      emitToRoom("role-super_admin", superAdminNotification);
      console.log(`📡 Broadcast suppression (admin) à la room role-super_admin (${otherSuperAdmins.length} super admins)`);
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

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Accès réservé aux administrateurs" },
        { status: 403 }
      );
    }

    const { missionId } = await params;
    const body = await request.json();
    const { selectedYear, divisionId } = body as { selectedYear?: number; divisionId?: string };

    // Vérifier que l'admin appartient à cette division
    if (!session.user.divisionId || session.user.divisionId !== divisionId) {
      return NextResponse.json(
        { error: "Vous n'avez pas accès à cette division" },
        { status: 403 }
      );
    }

    // Vérifier si la mission existe ET appartient à la division de l'admin
    const [existingMission] = await db
      .select({
        id: missions.id,
        title: missions.title,
        status: missions.status,
        createdBy: missions.createdBy,
        divisionId: missions.divisionId,
      })
      .from(missions)
      .where(eq(missions.id, missionId));

    if (!existingMission) {
      return NextResponse.json({ error: "Mission non trouvée" }, { status: 404 });
    }

    // Vérifier que la mission appartient à la division de l'admin
    if (existingMission.divisionId !== divisionId) {
      return NextResponse.json(
        { error: "Cette mission n'appartient pas à votre division" },
        { status: 403 }
      );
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
    const [deletedMission] = await db
      .select({ deletedAt: missions.deletedAt })
      .from(missions)
      .where(and(eq(missions.id, missionId), sql`${missions.deletedAt} IS NOT NULL`));

    if (deletedMission) {
      return NextResponse.json({ error: "Mission déjà supprimée" }, { status: 400 });
    }

    // Soft delete
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    await db
      .update(missions)
      .set({ deletedAt: now })
      .where(eq(missions.id, missionId));

    // ==================== SOCKET.IO ÉMISSIONS ====================
    const io = (global as any).io;
    if (io) {
      const yearFilter = selectedYear || new Date().getFullYear();
      const updatedStats = await getUpdatedStatsForAdmin(yearFilter, divisionId);

      // Émettre les stats aux admins et super admins
      emitStatsUpdate(io, {
        stats: updatedStats.yearlyStats,
        allTimeStats: updatedStats.allTimeStats,
        monthlyStats: updatedStats.monthlyStats,
      });

      // Émettre l'événement de suppression
      const deleteEventData = {
        missionId: missionId,
        missionTitle: existingMission.title,
        divisionId: divisionId,
        deletedBy: { id: session.user.id, fullName: session.user.fullName },
        deletedAt: now,
      };

      io.to("super-admin-room").emit("mission-deleted", deleteEventData);
      io.to("admin-room").emit("mission-deleted", deleteEventData);
      io.to(`division-${divisionId}`).emit("mission-deleted", deleteEventData);

      // Envoyer les notifications
      await sendDeletionNotificationsForAdmin(
        { id: missionId, title: existingMission.title, createdBy: existingMission.createdBy, divisionId },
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
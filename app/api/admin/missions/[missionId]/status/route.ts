// app/api/admin/missions/[missionId]/status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import {
  missions,
  missionAssignments,
  users,
  divisions,
} from "@/drizzle/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { auth } from "@/auth";
import type { MissionStatus } from "@/drizzle/db/schema";
import { normalizeStatus } from "@/lib/statusTransitions";
import { sendStatusChangeNotifications } from "@/lib/websocket/emit-status-change";
import { emitMissionStatusChange } from "@/lib/websocket/emit-stats";

// Transitions autorisées pour l'admin
const adminAllowedTransitions: Record<string, string[]> = {
  en_cours: ["annulee"],
  annulee: ["en_cours"],
  terminee: ["en_cours"],
  cloturee: ["en_cours"],
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ missionId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Accès réservé aux administrateurs" },
        { status: 403 },
      );
    }

    const { missionId } = await params;
    const body = await request.json();
    const { newStatus, divisionId } = body as {
      newStatus?: string;
      divisionId?: string;
    };

    // Vérifier que l'admin appartient à cette division
    if (!session.user.divisionId || session.user.divisionId !== divisionId) {
      return NextResponse.json(
        { error: "Vous n'avez pas accès à cette division" },
        { status: 403 },
      );
    }

    const targetStatus = normalizeStatus(newStatus || "");
    if (!targetStatus) {
      return NextResponse.json(
        { error: `Statut invalide: "${newStatus}"` },
        { status: 400 },
      );
    }

    // Récupérer la mission existante
    const [existingMission] = await db
      .select({
        id: missions.id,
        title: missions.title,
        status: missions.status,
        deletedAt: missions.deletedAt,
        divisionId: missions.divisionId,
        createdBy: missions.createdBy,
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
        { status: 403 },
      );
    }

    // Vérifier si la mission est supprimée
    if (existingMission.deletedAt !== null) {
      return NextResponse.json(
        {
          error: "Action impossible",
          message: "Cette mission a été supprimée et ne peut plus être modifiée",
        },
        { status: 400 },
      );
    }

    const currentStatus = existingMission.status as MissionStatus;
    const allowedNextStatuses = adminAllowedTransitions[currentStatus] || [];

    if (!allowedNextStatuses.includes(targetStatus)) {
      return NextResponse.json(
        {
          error: "Transition non autorisée",
          message: `Impossible de passer de "${currentStatus}" à "${targetStatus}" pour un admin`,
        },
        { status: 400 },
      );
    }

    // Mise à jour
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const updateData: any = { status: targetStatus };

    if (targetStatus === "en_cours") {
      updateData.completedAt = null;
      updateData.cloturedAt = null;
    }

    await db.update(missions).set(updateData).where(eq(missions.id, missionId));

    // Gestion des assignations
    if (targetStatus === "annulee") {
      await db
        .update(missionAssignments)
        .set({ isDone: false, doneAt: null })
        .where(
          and(
            eq(missionAssignments.missionId, missionId),
            isNull(missionAssignments.deletedAt),
          ),
        );
    }

    if (targetStatus === "en_cours" && currentStatus === "terminee") {
      const [lastCompleted] = await db
        .select({ id: missionAssignments.id })
        .from(missionAssignments)
        .where(
          and(
            eq(missionAssignments.missionId, missionId),
            eq(missionAssignments.isDone, true),
            isNull(missionAssignments.deletedAt),
          ),
        )
        .limit(1);
      if (lastCompleted) {
        await db
          .update(missionAssignments)
          .set({ isDone: false, doneAt: null })
          .where(eq(missionAssignments.id, lastCompleted.id));
      }
    }

    // Récupérer la mission complète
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
        divisionName: divisions.name,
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
        lastAssignment: getLastAssignment(),
      })
      .from(missions)
      .leftJoin(users, eq(missions.createdBy, users.id))
      .leftJoin(divisions, eq(missions.divisionId, divisions.id))
      .where(eq(missions.id, missionId));

    // ==================== SOCKET.IO ÉMISSIONS ====================
    const io = (global as any).io;
    if (io) {
      const nowDateTime = new Date().toISOString().slice(0, 19).replace("T", " ");

      // Émettre le changement de statut
      emitMissionStatusChange(io, {
        mission: fullMission,
        oldStatus: currentStatus,
        newStatus: targetStatus,
        updatedBy: { id: session.user.id, fullName: session.user.fullName },
        updatedAt: nowDateTime,
      });

      // Envoyer les notifications (création DB + émission socket)
      await sendStatusChangeNotifications({
        mission: {
          id: fullMission.id,
          title: fullMission.title,
          createdBy: fullMission.createdBy,
          lastAssignment: fullMission.lastAssignment as any,
        },
        oldStatus: currentStatus,
        newStatus: targetStatus,
        updatedBy: { id: session.user.id, fullName: session.user.fullName },
        io,
      });
    }

    const successMessages: Record<string, string> = {
      annulee: `Mission "${existingMission.title}" annulée avec succès`,
      en_cours: `Mission "${existingMission.title}" remise en cours avec succès`,
    };

    return NextResponse.json({
      success: true,
      message: successMessages[targetStatus] || "Statut mis à jour avec succès",
      data: {
        mission: fullMission,
        oldStatus: currentStatus,
        newStatus: targetStatus,
      },
    });
  } catch (error) {
    console.error("Error updating mission status:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du statut" },
      { status: 500 },
    );
  }
}
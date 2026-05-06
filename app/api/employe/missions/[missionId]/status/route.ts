// app/api/employe/missions/[missionId]/status/route.ts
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

const employeAllowedTransitions: Record<string, string[]> = {
  en_cours: ["terminee"],
  terminee: ["en_cours"],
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

    if (session.user.role !== "employe") {
      return NextResponse.json(
        { error: "Accès réservé aux employés" },
        { status: 403 },
      );
    }

    const { missionId } = await params;
    const body = await request.json();
    const { newStatus, userId, divisionId } = body as {
      newStatus?: string;
      userId?: string;
      divisionId?: string;
    };

    // Vérifier que l'employé est assigné à cette mission
    const [assignment] = await db
      .select({ id: missionAssignments.id })
      .from(missionAssignments)
      .where(
        and(
          eq(missionAssignments.missionId, missionId),
          eq(missionAssignments.userId, userId || session.user.id),
          isNull(missionAssignments.deletedAt),
          isNull(missionAssignments.unassignedAt),
        ),
      )
      .limit(1);

    if (!assignment) {
      return NextResponse.json(
        { error: "Vous n'êtes pas assigné à cette mission" },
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

    // Récupérer la mission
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

    if (existingMission.deletedAt !== null) {
      return NextResponse.json(
        { error: "Cette mission a été supprimée" },
        { status: 400 },
      );
    }

    // Vérifier que la mission appartient à la division de l'employé
    if (existingMission.divisionId !== divisionId) {
      return NextResponse.json(
        { error: "Cette mission n'appartient pas à votre division" },
        { status: 403 },
      );
    }

    const currentStatus = existingMission.status as MissionStatus;
    const allowedNextStatuses = employeAllowedTransitions[currentStatus] || [];

    if (!allowedNextStatuses.includes(targetStatus)) {
      return NextResponse.json(
        {
          error: "Transition non autorisée",
          message: `Un employé ne peut pas passer de "${currentStatus}" à "${targetStatus}"`,
        },
        { status: 400 },
      );
    }

    // Mise à jour
    const now = new Date().toISOString().slice(0, 19).replace("T", " ");
    const updateData: any = { status: targetStatus };

    if (targetStatus === "terminee") {
      updateData.completedAt = now;
    } else if (targetStatus === "en_cours") {
      updateData.completedAt = null;
      updateData.cloturedAt = null;
    }

    await db.update(missions).set(updateData).where(eq(missions.id, missionId));

    // Mettre à jour l'assignation
    if (targetStatus === "terminee") {
      await db
        .update(missionAssignments)
        .set({ isDone: true, doneAt: now })
        .where(
          and(
            eq(missionAssignments.missionId, missionId),
            eq(missionAssignments.userId, userId || session.user.id),
            isNull(missionAssignments.deletedAt),
          ),
        );
    } else if (targetStatus === "en_cours") {
      await db
        .update(missionAssignments)
        .set({ isDone: false, doneAt: null })
        .where(
          and(
            eq(missionAssignments.missionId, missionId),
            eq(missionAssignments.userId, userId || session.user.id),
            isNull(missionAssignments.deletedAt),
          ),
        );
    }

    // Récupérer la mission complète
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
        lastAssignment: getLastAssignment(),
      })
      .from(missions)
      .leftJoin(users, eq(missions.createdBy, users.id))
      .leftJoin(divisions, eq(missions.divisionId, divisions.id))
      .where(eq(missions.id, missionId));

    // ==================== SOCKET.IO ÉMISSIONS ====================
    const io = (global as any).io;
    if (io) {
      const nowStr = new Date().toISOString().slice(0, 19).replace("T", " ");

      // Émettre le changement de statut
      emitMissionStatusChange(io, {
        mission: fullMission,
        oldStatus: currentStatus,
        newStatus: targetStatus,
        updatedBy: { id: session.user.id, fullName: session.user.fullName },
        updatedAt: nowStr,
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

    return NextResponse.json({
      success: true,
      message:
        targetStatus === "terminee"
          ? `Mission "${existingMission.title}" terminée avec succès`
          : `Mission "${existingMission.title}" remise en cours`,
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
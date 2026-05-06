// lib/logs.ts
import { db } from "@/drizzle/index";
import { logs } from "@/drizzle/db/schema";
import type { LogActionType, LoggableType } from "@/drizzle/db/schema";
import { getCurrentMySQLDate } from "@/lib/utils/date";

interface CreateLogParams {
  loggableId: string;
  loggableType: LoggableType;
  action: LogActionType;
  description: string;
  userId: string | null;
}

export async function createLog(params: CreateLogParams) {
  try {
    const now = getCurrentMySQLDate();

    await db.insert(logs).values({
      id: crypto.randomUUID(),
      loggableId: params.loggableId,
      loggableType: params.loggableType,
      action: params.action,
      description: params.description,
      userId: params.userId,
      createdAt: now,
    });

    console.log(`✅ Log créé: ${params.action} pour ${params.loggableType}`);
  } catch (error) {
    console.error("❌ Erreur création log:", error);
  }
}

// ==================== LOGS POUR LES CHANGEMENTS DE STATUT DES MISSIONS ====================

/**
 * Log pour une mission terminée (en_cours → terminee)
 */
export async function logMissionCompleted(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_completed",
    description: `Ticket "${missionTitle}" marqué comme terminé par ${userFullName}`,
    userId,
  });
}

/**
 * Log pour une mission clôturée (terminee → cloturee)
 */
export async function logMissionClotured(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_clotured",
    description: `Ticket "${missionTitle}" clôturé par ${userFullName}`,
    userId,
  });
}

/**
 * Log pour une mission annulée (en_cours → annulee)
 */
export async function logMissionCancelled(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_cancelled", // ✅ type spécifique
    description: `Ticket "${missionTitle}" annulé par ${userFullName}`,
    userId,
  });
}

/**
 * Log pour une mission remise en cours (annulee → en_cours)
 */
export async function logMissionReactivated(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_reactivated", // ✅ type spécifique
    description: `Ticket "${missionTitle}" remis en cours par ${userFullName}`,
    userId,
  });
}

// ==================== AUTRES LOGS POUR LES MISSIONS ====================

export async function logMissionCreated(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_created",
    description: `Ticket "${missionTitle}" créé par ${userFullName}`,
    userId,
  });
}

export async function logMissionUpdated(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
  changes?: string,
) {
  const description = changes
    ? `Ticket "${missionTitle}" mis à jour par ${userFullName}: ${changes}`
    : `Ticket "${missionTitle}" mis à jour par ${userFullName}`;

  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_updated",
    description,
    userId,
  });
}

export async function logMissionDeleted(
  missionId: string,
  missionTitle: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "missions",
    action: "mission_deleted",
    description: `Ticket "${missionTitle}" supprimé par ${userFullName}`,
    userId,
  });
}



// ==================== LOGS POUR LES UTILISATEURS ====================

export async function logUserLogin(
  userId: string,
  userEmail: string,
  success: boolean,
) {
  return createLog({
    loggableId: userId,
    loggableType: "users",
    action: "user_login",
    description: success
      ? `Connexion réussie: ${userEmail}`
      : `Tentative de connexion échouée: ${userEmail}`,
    userId: success ? userId : null,
  });
}

export async function logUserLogout(userId: string, userEmail: string) {
  return createLog({
    loggableId: userId,
    loggableType: "users",
    action: "user_logout",
    description: `Déconnexion: ${userEmail}`,
    userId,
  });
}

export async function logUserCreated(
  userId: string,
  userEmail: string,
  userFullName: string,
  createdBy: string,
  createdByName: string,
) {
  return createLog({
    loggableId: userId,
    loggableType: "users",
    action: "user_created",
    description: `Utilisateur "${userFullName}" (${userEmail}) créé par ${createdByName}`,
    userId: createdBy,
  });
}

export async function logUserUpdated(
  userId: string,
  userEmail: string,
  userFullName: string,
  updatedBy: string,
  updatedByName: string,
  changes?: string,
) {
  const description = changes
    ? `Utilisateur "${userFullName}" (${userEmail}) mis à jour par ${updatedByName}: ${changes}`
    : `Utilisateur "${userFullName}" (${userEmail}) mis à jour par ${updatedByName}`;

  return createLog({
    loggableId: userId,
    loggableType: "users",
    action: "user_updated",
    description,
    userId: updatedBy,
  });
}

export async function logUserDeleted(
  userId: string,
  userEmail: string,
  userFullName: string,
  deletedBy: string,
  deletedByName: string,
) {
  return createLog({
    loggableId: userId,
    loggableType: "users",
    action: "user_deleted",
    description: `Utilisateur "${userFullName}" (${userEmail}) supprimé par ${deletedByName}`,
    userId: deletedBy,
  });
}

// ==================== LOGS POUR LES DIVISIONS ====================

export async function logDivisionCreated(
  divisionId: string,
  divisionName: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: divisionId,
    loggableType: "divisions",
    action: "division_created",
    description: `Division "${divisionName}" créée par ${userFullName}`,
    userId,
  });
}

export async function logDivisionUpdated(
  divisionId: string,
  divisionName: string,
  userId: string,
  userFullName: string,
  changes?: string,
) {
  const description = changes
    ? `Division "${divisionName}" mise à jour par ${userFullName}: ${changes}`
    : `Division "${divisionName}" mise à jour par ${userFullName}`;

  return createLog({
    loggableId: divisionId,
    loggableType: "divisions",
    action: "division_updated",
    description,
    userId,
  });
}

export async function logDivisionDeleted(
  divisionId: string,
  divisionName: string,
  userId: string,
  userFullName: string,
) {
  return createLog({
    loggableId: divisionId,
    loggableType: "divisions",
    action: "division_deleted",
    description: `Division "${divisionName}" supprimée par ${userFullName}`,
    userId,
  });
}

// ==================== LOGS POUR LES ASSIGNATIONS ====================

export async function logMissionAssigned(
  missionId: string,
  missionTitle: string,
  assignedToId: string,
  assignedToName: string,
  assignedById: string,
  assignedByName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "mission_assignments",
    action: "mission_assigned",
    description: `Ticket "${missionTitle}" assigné à ${assignedToName} par ${assignedByName}`,
    userId: assignedById,
  });
}

export async function logMissionUnassigned(
  missionId: string,
  missionTitle: string,
  unassignedFromId: string,
  unassignedFromName: string,
  unassignedById: string,
  unassignedByName: string,
) {
  return createLog({
    loggableId: missionId,
    loggableType: "mission_assignments",
    action: "mission_unassigned",
    description: `Ticket "${missionTitle}" désassigné de ${unassignedFromName} par ${unassignedByName}`,
    userId: unassignedById,
  });
}

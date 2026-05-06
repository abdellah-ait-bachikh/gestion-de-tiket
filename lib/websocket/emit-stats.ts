import type { DashboardData } from "@/types/dashboard";

export interface StatsUpdateData {
  stats: DashboardData["stats"];
  allTimeStats: DashboardData["allTimeStats"];
  monthlyStats: DashboardData["monthlyStats"];
}

// Cache pour éviter les doublons
const recentEvents = new Map<string, number>();

export function emitStatsUpdate(io: any, data: StatsUpdateData): void {
  if (!io) return;
  
  // Créer une clé unique basée sur les données
  const eventKey = JSON.stringify({
    totalTickets: data.stats?.find((s: any) => s.title === "Total Tickets")?.value,
    closedTickets: data.stats?.find((s: any) => s.title === "Tickets clôturés")?.value,
    monthlyHash: data.monthlyStats?.map((m: any) => `${m.month}:${m.total}`).join(","),
  });
  
  const now = Date.now();
  if (recentEvents.has(eventKey) && now - (recentEvents.get(eventKey) || 0) < 500) {
    console.log(`⏭️ Stats update doublon ignoré`);
    return;
  }
  
  recentEvents.set(eventKey, now);
  setTimeout(() => {
    recentEvents.delete(eventKey);
  }, 500);
  
  // Émettre aux super admins
  io.to("super-admin-room").emit("stats-updated", data);
  console.log(`📡 Stats mises à jour émises à super-admin-room`);
  
  // Émettre aux admins
  io.to("admin-room").emit("stats-updated", data);
  console.log(`📡 Stats mises à jour émises à admin-room`);
}

export function emitMissionStatusChange(
  io: any,
  data: {
    mission: any;
    oldStatus: string;
    newStatus: string;
    updatedBy: { id: string; fullName: string };
    updatedAt: string;
  }
): void {
  if (!io) return;

  const { mission, updatedBy, updatedAt } = data;
  
  // Créer une clé unique pour éviter les doublons
  const eventKey = `${mission.id}-${data.newStatus}-${updatedAt}`;
  const now = Date.now();
  
  if (recentEvents.has(eventKey) && now - (recentEvents.get(eventKey) || 0) < 500) {
    console.log(`⏭️ Événement mission-status-changed doublon ignoré: ${eventKey}`);
    return;
  }
  
  recentEvents.set(eventKey, now);
  setTimeout(() => {
    recentEvents.delete(eventKey);
  }, 500);

  // 1. Émettre aux super admins
  io.to("super-admin-room").emit("mission-status-changed", data);
  console.log(`📡 Super admin room: mission-status-changed`);

  // 2. Émettre à l'admin créateur de la mission
  if (mission.createdBy && mission.createdBy !== updatedBy.id) {
    io.to(`user-${mission.createdBy}`).emit("mission-status-changed", data);
    console.log(`📡 Admin créateur (user-${mission.createdBy}): mission-status-changed`);
  }

  // 3. Émettre à l'employé assigné
  if (mission.lastAssignment?.userId && mission.lastAssignment.userId !== updatedBy.id) {
    io.to(`user-${mission.lastAssignment.userId}`).emit("mission-status-changed", data);
    console.log(`📡 Employé assigné (user-${mission.lastAssignment.userId}): mission-status-changed`);
  }

  // 4. Émettre à la room de la division
  if (mission.divisionId) {
    io.to(`division-${mission.divisionId}`).emit("mission-status-changed", data);
    console.log(`📡 Division room (division-${mission.divisionId}): mission-status-changed`);
  }

  // 5. Émettre à tous les admins
  io.to("admin-room").emit("mission-status-changed", data);
  console.log(`📡 Admin room: mission-status-changed`);
}

export function emitToast(
  io: any,
  data: {
    title: string;
    message: string;
    type: "success" | "danger" | "warning" | "info";
    performedBy: string;
    missionId: string;
    oldStatus: string;
    newStatus: string;
    updatedBy: string;
    timestamp: string;
  }
): void {
  if (!io) return;
  
  // Créer une clé unique pour le toast
  const eventKey = `toast-${data.missionId}-${data.newStatus}-${data.timestamp}`;
  const now = Date.now();
  
  if (recentEvents.has(eventKey) && now - (recentEvents.get(eventKey) || 0) < 500) {
    console.log(`⏭️ Toast doublon ignoré`);
    return;
  }
  
  recentEvents.set(eventKey, now);
  setTimeout(() => {
    recentEvents.delete(eventKey);
  }, 500);
  
  // Émettre aux super admins
  io.to("super-admin-room").emit("show-toast", data);
  console.log(`📡 Toast émis à super-admin-room`);
  
  // Émettre aux admins
  io.to("admin-room").emit("show-toast", data);
  console.log(`📡 Toast émis à admin-room`);
}
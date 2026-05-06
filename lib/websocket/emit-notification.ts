// lib/websocket/emit-notification.ts
import type { Notification } from "@/drizzle/db/schema";

export interface NotificationData {
  id: string;
  title: string;
  shortMessage: string;
  detailedMessage?: string | null;
  category: string;
  actionType: string;
  priority: "urgent" | "haute" | "moyenne" | "basse";
  isRead: boolean;
  createdAt: string;
  actionLink?: string | null;
  actionLabel?: string | null;
  relatedMissionId?: string | null;
  relatedUserId?: string | null;
  sentByUser?: {
    fullName: string;
  } | null;
}

export type RecipientType = 
  | { type: "user"; userId: string }
  | { type: "users"; userIds: string[] }
  | { type: "role"; role: "super_admin" | "admin" | "employe" }
  | { type: "roles"; roles: ("super_admin" | "admin" | "employe")[] }
  | { type: "all" }
  | { type: "super-admins" }
  | { type: "admins" }
  | { type: "employes" }
  | { type: "room"; roomName: string };

/**
 * Émettre une notification à un destinataire spécifique via WebSocket
 */
export function emitNotification(
  recipient: RecipientType,
  notification: NotificationData
): boolean {
  const io = (global as any).io;
  
  if (!io) {
    console.warn("⚠️ Socket.IO non initialisé");
    return false;
  }

  const roomNames: string[] = [];

  switch (recipient.type) {
    case "user":
      roomNames.push(`user-${recipient.userId}`);
      break;
    case "users":
      recipient.userIds.forEach(userId => {
        roomNames.push(`user-${userId}`);
      });
      break;
    case "role":
      roomNames.push(`role-${recipient.role}`);
      break;
    case "roles":
      recipient.roles.forEach(role => {
        roomNames.push(`role-${role}`);
      });
      break;
    case "all":
      roomNames.push("all-users");
      break;
    case "super-admins":
      roomNames.push("role-super_admin");
      break;
    case "admins":
      roomNames.push("role-admin");
      break;
    case "employes":
      roomNames.push("role-employe");
      break;
    case "room":
      roomNames.push(recipient.roomName);
      break;
  }

  roomNames.forEach(room => {
    io.to(room).emit("new-notification", notification);
    console.log(`📡 Notification émise à la room: ${room}`);
  });

  return true;
}

export function emitToUser(userId: string, notification: NotificationData): boolean {
  return emitNotification({ type: "user", userId }, notification);
}

export function emitToUsers(userIds: string[], notification: NotificationData): boolean {
  return emitNotification({ type: "users", userIds }, notification);
}

export function emitToRole(role: "super_admin" | "admin" | "employe", notification: NotificationData): boolean {
  return emitNotification({ type: "role", role }, notification);
}

export function emitToSuperAdmins(notification: NotificationData): boolean {
  return emitNotification({ type: "super-admins" }, notification);
}

export function emitToAdmins(notification: NotificationData): boolean {
  return emitNotification({ type: "admins" }, notification);
}

export function emitToEmployes(notification: NotificationData): boolean {
  return emitNotification({ type: "employes" }, notification);
}

export function emitToAll(notification: NotificationData): boolean {
  return emitNotification({ type: "all" }, notification);
}

export function emitToRoom(roomName: string, notification: NotificationData): boolean {
  return emitNotification({ type: "room", roomName }, notification);
}
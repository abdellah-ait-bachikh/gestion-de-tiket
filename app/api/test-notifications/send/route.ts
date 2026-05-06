// app/api/test-notifications/send/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/drizzle";
import { notifications, users } from "@/drizzle/db/schema";
import { eq, and, isNull, inArray } from "drizzle-orm";
import { createNotification } from "@/lib/notifications";
import { emitToAdmins, emitToAll, emitToUser } from "@/lib/websocket/emit-notification";


const notificationConfigs: Record<string, any> = {
  mission_assigned: {
    title: "Nouvelle mission assignée",
    shortMessage: "Une nouvelle mission vous a été assignée.",
    category: "assignment",
    actionType: "mission_assigned",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir la mission",
  },
  mission_completed: {
    title: "Mission terminée",
    shortMessage: "Une mission a été marquée comme terminée.",
    category: "mission",
    actionType: "mission_completed",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir les détails",
  },
  mission_clotured: {
    title: "Mission clôturée",
    shortMessage: "Une mission a été clôturée.",
    category: "mission",
    actionType: "mission_clotured",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir les détails",
  },
  mission_cancelled: {
    title: "Mission annulée",
    shortMessage: "Une mission a été annulée.",
    category: "mission",
    actionType: "mission_cancelled",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir les détails",
  },
  mission_created: {
    title: "Nouvelle mission créée",
    shortMessage: "Une nouvelle mission a été créée.",
    category: "mission",
    actionType: "mission_created",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir la mission",
  },
  mission_due_soon: {
    title: "Échéance imminente",
    shortMessage: "Une mission approche de sa date d'échéance.",
    category: "deadline",
    actionType: "mission_due_soon",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir la mission",
  },
  mission_overdue: {
    title: "Mission en retard",
    shortMessage: "Une mission a dépassé sa date d'échéance.",
    category: "deadline",
    actionType: "mission_overdue",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir la mission",
  },
  mission_reactivated: {
    title: "Mission réactivée",
    shortMessage: "Une mission a été réactivée.",
    category: "mission",
    actionType: "mission_reactivated",
    actionLink: "/dashboard/missions",
    actionLabel: "Voir la mission",
  },
  system_maintenance: {
    title: "Maintenance système",
    shortMessage: "Une maintenance système est planifiée.",
    category: "system",
    actionType: "system_maintenance",
    actionLink: "/dashboard",
    actionLabel: "En savoir plus",
  },
  system_error: {
    title: "Erreur système",
    shortMessage: "Une erreur système a été détectée.",
    category: "system",
    actionType: "system_error",
    actionLink: "/dashboard",
    actionLabel: "Voir les détails",
  },
};

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const {
      recipientType,
      userIds,
      notificationType,
      customMessage,
      priority = "moyenne",
      category,
      actionType,
    } = body;

    const config = notificationConfigs[notificationType] || notificationConfigs.system_maintenance;
    let shortMessage = config.shortMessage;
    if (customMessage) {
      shortMessage = customMessage;
    }

    const notificationsSent = [];

    // Gérer les différents types de destinataires
    if (recipientType === "specific_user" && userIds && userIds.length > 0) {
      // Envoyer à des utilisateurs spécifiques
      for (const userId of userIds) {
        // Créer la notification en DB (optionnel)
        const notification = await createNotification({
          userId,
          title: config.title,
          shortMessage: shortMessage,
          detailedMessage: customMessage || config.shortMessage,
          category: category || config.category,
          actionType: actionType || config.actionType,
          priority: priority,
          actionLink: config.actionLink,
          actionLabel: config.actionLabel,
          sentBy: session.user.id,
        });

        // Émettre via WebSocket à l'utilisateur spécifique
        emitToUser(userId, notification);
        
        notificationsSent.push({ userId, notification });
      }
    } 
    else if (recipientType === "all_admins") {
      // Récupérer tous les admins pour la DB
      const admins = await db
        .select({ id: users.id, fullName: users.fullName })
        .from(users)
        .where(and(isNull(users.deletedAt), inArray(users.role, ["super_admin", "admin"])));

      // Créer les notifications en DB pour chaque admin
      for (const admin of admins) {
        const notification = await createNotification({
          userId: admin.id,
          title: config.title,
          shortMessage: shortMessage,
          detailedMessage: customMessage || config.shortMessage,
          category: category || config.category,
          actionType: actionType || config.actionType,
          priority: priority,
          actionLink: config.actionLink,
          actionLabel: config.actionLabel,
          sentBy: session.user.id,
        });
        notificationsSent.push({ userId: admin.id, notification });
      }

      // Émettre via WebSocket à la room des admins (une seule émission pour tous)
      emitToAdmins(notificationsSent[0]?.notification);
    }
    else if (recipientType === "all_users") {
      // Récupérer tous les utilisateurs pour la DB
      const allUsers = await db
        .select({ id: users.id, fullName: users.fullName })
        .from(users)
        .where(isNull(users.deletedAt));

      // Créer les notifications en DB pour chaque utilisateur
      for (const user of allUsers) {
        const notification = await createNotification({
          userId: user.id,
          title: config.title,
          shortMessage: shortMessage,
          detailedMessage: customMessage || config.shortMessage,
          category: category || config.category,
          actionType: actionType || config.actionType,
          priority: priority,
          actionLink: config.actionLink,
          actionLabel: config.actionLabel,
          sentBy: session.user.id,
        });
        notificationsSent.push({ userId: user.id, notification });
      }

      // Émettre via WebSocket à tous les utilisateurs (une seule émission)
      if (notificationsSent.length > 0) {
        emitToAll(notificationsSent[0].notification);
      }
    }

    return NextResponse.json({
      success: true,
      message: `${notificationsSent.length} notification(s) envoyée(s) avec succès`,
      data: {
        total: notificationsSent.length,
        recipients: notificationsSent.map(n => ({ userId: n.userId })),
        notifications: notificationsSent.map(n => n.notification),
      },
    });
  } catch (error) {
    console.error("Error sending test notification:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi des notifications" },
      { status: 500 }
    );
  }
}

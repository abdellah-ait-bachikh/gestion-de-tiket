// app/actions/login.ts
"use server";

import { z } from "zod";
import { auth, signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import { db } from "@/drizzle/index";
import { users } from "@/drizzle/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { getCurrentMySQLDate } from "@/lib/utils/date";
import { createNotification } from "@/lib/notifications/create";
import {
  emitToUser,
  emitToRoom,
} from "@/lib/websocket/emit-notification";

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "L'adresse email est requise")
    .email(
      "Veuillez entrer une adresse email valide (exemple: nom@domaine.com)",
    ),
  password: z
    .string()
    .min(1, "Le mot de passe est requis")
    .min(6, "Le mot de passe doit contenir au moins 6 caractères")
    .max(50, "Le mot de passe ne peut pas dépasser 50 caractères"),
});

type LoginActionState = {
  success: boolean;
  errors?: {
    email?: string[];
    password?: string[];
    general?: string;
  };
  data?: {
    email: string;
  };
};

export async function loginAction(
  prevState: LoginActionState | null,
  formData: FormData,
): Promise<LoginActionState> {
  // Get raw data from form
  const rawData = {
    email: formData.get("email") as string,
    password: formData.get("password") as string,
  };

  // Validate input on server
  let validatedData: z.infer<typeof loginSchema>;
  try {
    validatedData = loginSchema.parse(rawData);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const fieldErrors: { email?: string[]; password?: string[] } = {};

      error.issues.forEach((issue) => {
        const fieldName = issue.path[0] as keyof typeof fieldErrors;
        if (fieldName) {
          if (!fieldErrors[fieldName]) {
            fieldErrors[fieldName] = [];
          }
          fieldErrors[fieldName]!.push(issue.message);
        }
      });

      return {
        success: false,
        errors: fieldErrors,
      };
    }

    return {
      success: false,
      errors: {
        general: "Une erreur de validation est survenue",
      },
    };
  }

  try {
    // Check if user exists and is not deleted
    const user = await db.query.users.findFirst({
      where: and(
        eq(users.email, validatedData.email.toLowerCase()),
        isNull(users.deletedAt),
      ),
      with: {
        division: true,
      },
    });

    if (!user) {
      return {
        success: false,
        errors: {
          general: "Email ou mot de passe incorrect",
        },
      };
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(
      validatedData.password,
      user.password,
    );

    if (!isValidPassword) {
      return {
        success: false,
        errors: {
          general: "Email ou mot de passe incorrect",
        },
      };
    }

    // Update last login timestamp with proper MySQL format
    await db
      .update(users)
      .set({ lastLoginAt: getCurrentMySQLDate() })
      .where(eq(users.id, user.id));

    // 1. Notification pour l'utilisateur lui-même (toujours)
    const userNotification = await createNotification({
      userId: user.id,
      title: "Connexion réussie",
      shortMessage: `Vous êtes connecté`,
      detailedMessage: `Connexion réussie à ${getCurrentMySQLDate()}`,
      category: "system",
      actionType: "user_login",
      priority: "basse",
      sentBy: user.id,
    });

    if (userNotification) {
      emitToUser(user.id, userNotification);
    }

    // Récupérer tous les super admins
    const allSuperAdmins = await db.query.users.findMany({
      where: and(
        eq(users.role, "super_admin"),
        isNull(users.deletedAt),
      ),
    });

    // Créer la notification socket une seule fois
    let socketNotification = null;

    // 2. Notifications selon le rôle
    if (user.role === "employe") {
      // 2a. Notifier l'admin de la division
      const divisionAdmin = await db.query.users.findFirst({
        where: and(
          eq(users.divisionId, user.divisionId || ""),
          eq(users.role, "admin"),
          isNull(users.deletedAt),
        ),
      });

      if (divisionAdmin) {
        const adminNotification = await createNotification({
          userId: divisionAdmin.id,
          title: "Connexion d'un employé",
          shortMessage: `${user.fullName} s'est connecté`,
          detailedMessage: `${user.fullName} (${user.email}) de la division "${user.division?.name || "Non assigné"}" s'est connecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_connected",
          priority: "moyenne",
          relatedUserId: user.id,
          relatedMissionId: null,
          sentBy: user.id,
        });

        if (adminNotification) {
          emitToUser(divisionAdmin.id, adminNotification);
        }
      }

      // 2b. Créer une notification pour TOUS les super admins (une seule par super admin dans la DB)
      for (const superAdmin of allSuperAdmins) {
        await createNotification({
          userId: superAdmin.id,
          title: "Connexion d'un employé",
          shortMessage: `${user.fullName} s'est connecté`,
          detailedMessage: `${user.fullName} (${user.email}) de la division "${user.division?.name || "Non assigné"}" s'est connecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_connected",
          priority: "moyenne",
          relatedUserId: user.id,
          relatedMissionId: null,
          sentBy: user.id,
        });
      }

      // 2c. Émettre UNE SEULE FOIS à la room des super admins (pas d'émission individuelle)
      socketNotification = {
        id: Date.now().toString(),
        title: "Connexion d'un employé",
        shortMessage: `${user.fullName} s'est connecté`,
        detailedMessage: `${user.fullName} (${user.email}) de la division "${user.division?.name || "Non assigné"}" s'est connecté à ${getCurrentMySQLDate()}`,
        category: "system",
        actionType: "user_connected",
        priority: "moyenne" as const,
        isRead: false,
        createdAt: getCurrentMySQLDate(),
        relatedUserId: user.id,
        sentByUser: { fullName: user.fullName },
      };

      emitToRoom("role-super_admin", socketNotification);
      
    } else if (user.role === "admin") {
      // 2a. Créer une notification pour TOUS les super admins
      for (const superAdmin of allSuperAdmins) {
        await createNotification({
          userId: superAdmin.id,
          title: "Connexion d'un administrateur",
          shortMessage: `${user.fullName} (Admin) s'est connecté`,
          detailedMessage: `${user.fullName} (Admin de la division "${user.division?.name || "Non assigné"}") s'est connecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_connected",
          priority: "basse",
          relatedUserId: user.id,
          sentBy: user.id,
        });
      }

      // 2b. Émettre UNE SEULE FOIS à la room des super admins
      socketNotification = {
        id: Date.now().toString(),
        title: "Connexion d'un administrateur",
        shortMessage: `${user.fullName} (Admin) s'est connecté`,
        detailedMessage: `${user.fullName} (Admin de la division "${user.division?.name || "Non assigné"}") s'est connecté à ${getCurrentMySQLDate()}`,
        category: "system",
        actionType: "user_connected",
        priority: "basse" as const,
        isRead: false,
        createdAt: getCurrentMySQLDate(),
        relatedUserId: user.id,
        sentByUser: { fullName: user.fullName },
      };

      emitToRoom("role-super_admin", socketNotification);
      
    } else if (user.role === "super_admin") {
      // Notifier TOUS LES AUTRES super admins (pas l'utilisateur courant)
      const otherSuperAdmins = allSuperAdmins.filter(sa => sa.id !== user.id);

      // 2a. Créer une notification dans la DB pour chaque autre super admin
      for (const superAdmin of otherSuperAdmins) {
        await createNotification({
          userId: superAdmin.id,
          title: "Super Admin connecté",
          shortMessage: `${user.fullName} (Super Admin) s'est connecté`,
          detailedMessage: `${user.fullName} (Super Admin) s'est connecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_login",
          priority: "basse",
          relatedUserId: user.id,
          sentBy: user.id,
        });
      }

      // 2b. Émettre UNE SEULE FOIS à la room des super admins
      socketNotification = {
        id: Date.now().toString(),
        title: "Super Admin connecté",
        shortMessage: `${user.fullName} (Super Admin) s'est connecté`,
        detailedMessage: `${user.fullName} (Super Admin) s'est connecté à ${getCurrentMySQLDate()}`,
        category: "system",
        actionType: "user_login",
        priority: "basse" as const,
        isRead: false,
        createdAt: getCurrentMySQLDate(),
        relatedUserId: user.id,
        sentByUser: { fullName: user.fullName },
      };

      emitToRoom("role-super_admin", socketNotification);
    }

    // Sign in with NextAuth
    try {
      await signIn("credentials", {
        email: validatedData.email,
        password: validatedData.password,
        redirect: false,
      });

      return {
        success: true,
        data: {
          email: validatedData.email,
        },
      };
    } catch (authError) {
      if (authError instanceof AuthError) {
        console.error("Auth error:", authError);

        return {
          success: false,
          errors: {
            general: "Erreur d'authentification. Veuillez réessayer.",
          },
        };
      }

      throw authError;
    }
  } catch (error) {
    console.error("Login error:", error);

    return {
      success: false,
      errors: {
        general: "Une erreur est survenue. Veuillez réessayer plus tard.",
      },
    };
  }
}

// Helper function for logout
export async function logoutAction() {
  try {
    const session = await auth();

    if (session?.user?.id) {
      // 1. Notification pour l'utilisateur lui-même
      const userNotification = await createNotification({
        userId: session.user.id,
        title: "Déconnexion",
        shortMessage: `Vous êtes déconnecté`,
        detailedMessage: `Déconnexion réussie à ${getCurrentMySQLDate()}`,
        category: "system",
        actionType: "user_logout",
        priority: "basse",
        sentBy: session.user.id,
      });

      if (userNotification) {
        emitToUser(session.user.id, userNotification);
      }

      // Récupérer tous les super admins
      const allSuperAdmins = await db.query.users.findMany({
        where: and(
          eq(users.role, "super_admin"),
          isNull(users.deletedAt),
        ),
      });

      let socketNotification = null;

      // 2. Notifications selon le rôle
      if (session.user.role === "employe") {
        // 2a. Notifier l'admin de la division
        const divisionAdmin = await db.query.users.findFirst({
          where: and(
            eq(users.divisionId, session.user.divisionId || ""),
            eq(users.role, "admin"),
            isNull(users.deletedAt),
          ),
        });

        if (divisionAdmin) {
          const adminNotification = await createNotification({
            userId: divisionAdmin.id,
            title: "Déconnexion d'un employé",
            shortMessage: `${session.user.name} s'est déconnecté`,
            detailedMessage: `${session.user.name} (${session.user.email}) s'est déconnecté à ${getCurrentMySQLDate()}`,
            category: "system",
            actionType: "user_disconnected",
            priority: "basse",
            relatedUserId: session.user.id,
            sentBy: session.user.id,
          });

          if (adminNotification) {
            emitToUser(divisionAdmin.id, adminNotification);
          }
        }

        // 2b. Créer une notification dans la DB pour chaque super admin
        for (const superAdmin of allSuperAdmins) {
          await createNotification({
            userId: superAdmin.id,
            title: "Déconnexion d'un employé",
            shortMessage: `${session.user.name} s'est déconnecté`,
            detailedMessage: `${session.user.name} (${session.user.email}) s'est déconnecté à ${getCurrentMySQLDate()}`,
            category: "system",
            actionType: "user_disconnected",
            priority: "basse",
            relatedUserId: session.user.id,
            sentBy: session.user.id,
          });
        }

        // 2c. Émettre UNE SEULE FOIS à la room des super admins
        socketNotification = {
          id: Date.now().toString(),
          title: "Déconnexion d'un employé",
          shortMessage: `${session.user.name} s'est déconnecté`,
          detailedMessage: `${session.user.name} (${session.user.email}) s'est déconnecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_disconnected",
          priority: "basse" as const,
          isRead: false,
          createdAt: getCurrentMySQLDate(),
          relatedUserId: session.user.id,
          sentByUser: { fullName: session.user.name || "" },
        };

        emitToRoom("role-super_admin", socketNotification);
        
      } else if (session.user.role === "admin") {
        // 2a. Créer une notification dans la DB pour chaque super admin
        for (const superAdmin of allSuperAdmins) {
          await createNotification({
            userId: superAdmin.id,
            title: "Déconnexion d'un administrateur",
            shortMessage: `${session.user.name} (Admin) s'est déconnecté`,
            detailedMessage: `${session.user.name} (Admin) s'est déconnecté à ${getCurrentMySQLDate()}`,
            category: "system",
            actionType: "user_disconnected",
            priority: "basse",
            relatedUserId: session.user.id,
            sentBy: session.user.id,
          });
        }

        // 2b. Émettre UNE SEULE FOIS à la room des super admins
        socketNotification = {
          id: Date.now().toString(),
          title: "Déconnexion d'un administrateur",
          shortMessage: `${session.user.name} (Admin) s'est déconnecté`,
          detailedMessage: `${session.user.name} (Admin) s'est déconnecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_disconnected",
          priority: "basse" as const,
          isRead: false,
          createdAt: getCurrentMySQLDate(),
          relatedUserId: session.user.id,
          sentByUser: { fullName: session.user.name || "" },
        };

        emitToRoom("role-super_admin", socketNotification);
        
      } else if (session.user.role === "super_admin") {
        // Notifier TOUS LES AUTRES super admins
        const otherSuperAdmins = allSuperAdmins.filter(sa => sa.id !== session.user.id);

        // 2a. Créer une notification dans la DB pour chaque autre super admin
        for (const superAdmin of otherSuperAdmins) {
          await createNotification({
            userId: superAdmin.id,
            title: "Super Admin déconnecté",
            shortMessage: `${session.user.name} (Super Admin) s'est déconnecté`,
            detailedMessage: `${session.user.name} (Super Admin) s'est déconnecté à ${getCurrentMySQLDate()}`,
            category: "system",
            actionType: "user_logout",
            priority: "basse",
            relatedUserId: session.user.id,
            sentBy: session.user.id,
          });
        }

        // 2b. Émettre UNE SEULE FOIS à la room des super admins
        socketNotification = {
          id: Date.now().toString(),
          title: "Super Admin déconnecté",
          shortMessage: `${session.user.name} (Super Admin) s'est déconnecté`,
          detailedMessage: `${session.user.name} (Super Admin) s'est déconnecté à ${getCurrentMySQLDate()}`,
          category: "system",
          actionType: "user_logout",
          priority: "basse" as const,
          isRead: false,
          createdAt: getCurrentMySQLDate(),
          relatedUserId: session.user.id,
          sentByUser: { fullName: session.user.name || "" },
        };

        emitToRoom("role-super_admin", socketNotification);
      }

      // Update last logout timestamp
      await db
        .update(users)
        .set({ lastLogoutAt: getCurrentMySQLDate() })
        .where(eq(users.id, session.user.id));
    }

    await signOut({ redirect: false });

    return { success: true };
  } catch (error) {
    console.error("Logout error:", error);
    return { success: false, error: "Erreur lors de la déconnexion" };
  }
}
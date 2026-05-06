// schema.ts - Version avec auto-référencement pour les sous-missions

import { relations, sql } from "drizzle-orm";
import {
  boolean,
  char,
  text,
  timestamp,
  varchar,
  mysqlEnum,
  mysqlTable,
  index,
  foreignKey,
  bigint,
  unique,
} from "drizzle-orm/mysql-core";

// -------------------- Enums -----------------------

export const USER_ROLES = mysqlEnum("role", [
  "super_admin",
  "admin",
  "employe",
]);

export const MISSION_STATUS = mysqlEnum("status", [
  "en_cours",
  "terminee",
  "annulee",
  "cloturee",
]);

export const MISSION_PRIORITY = mysqlEnum("priority", [
  "urgent",
  "normal",
  "faible",
]);

export const MISSION_SATISFACTION = mysqlEnum("satisfaction", [
  "satisfait",
  "moyen",
  "non_satisfait",
]);

// -------------------- Type Exports -----------------------
export type UserRole = "super_admin" | "admin" | "employe";
export type MissionStatus = "en_cours" | "terminee" | "annulee" | "cloturee";
export type MissionPriority = "urgent" | "normal" | "faible";
export type MissionSatisfaction = "satisfait" | "moyen" | "non_satisfait";

// -------------------- Tables -----------------------

export const divisions = mysqlTable(
  "divisions",
  {
    id: char("id", { length: 36 })
      .primaryKey()
      .default(sql`(UUID())`)
      .notNull(),
    name: varchar("name", { length: 100 }).unique().notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "string" })
      .defaultNow()
      .onUpdateNow()
      .notNull(),
    deletedAt: timestamp("deleted_at", { mode: "string" }),
  },
  (table) => [
    index("name_index").on(table.name),
    index("deleted_at_index").on(table.deletedAt),
  ],
);

export const users = mysqlTable(
  "users",
  {
    id: char("id", { length: 36 })
      .primaryKey()
      .default(sql`(UUID())`)
      .notNull(),
    fullName: text("full_name").notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    password: varchar("password", { length: 255 }).notNull(),
    role: USER_ROLES.default("employe").notNull(),
    divisionId: char("division_id", { length: 36 }),
    createdAt: timestamp("created_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "string" })
      .defaultNow()
      .onUpdateNow()
      .notNull(),
    deletedAt: timestamp("deleted_at", { mode: "string" }),
    lastLoginAt: timestamp("last_login_at", { mode: "string" }),
    lastLogoutAt: timestamp("last_logout_at", { mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.divisionId],
      foreignColumns: [divisions.id],
      name: "fk_users_division",
    }).onDelete("cascade"),
    index("role_index").on(table.role),
    index("division_id_index").on(table.divisionId),
    index("email_index").on(table.email),
    index("deleted_at_index").on(table.deletedAt),
    index("last_login_at_index").on(table.lastLoginAt),
  ],
);

// Missions table with self-reference for sub-missions
export const missions = mysqlTable(
  "missions",
  {
    id: char("id", { length: 36 })
      .primaryKey()
      .default(sql`(UUID())`)
      .notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    status: MISSION_STATUS.default("en_cours").notNull(),
    priority: MISSION_PRIORITY.default("normal").notNull(),
    dueDate: timestamp("due_date", { mode: "string" }),
    solution: text("solution"),
    orderIndex: bigint("order_index", { mode: "number" }).default(0), // Pour l'ordre des sous-missions
    parentMissionId: char("parent_mission_id", { length: 36 }), // Auto-référencement
    divisionId: char("division_id", { length: 36 }).notNull(),
    createdBy: char("created_by", { length: 36 }).notNull(),
    createdAt: timestamp("created_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "string" })
      .defaultNow()
      .onUpdateNow()
      .notNull(),
    deletedAt: timestamp("deleted_at", { mode: "string" }),
    completedAt: timestamp("completed_at", { mode: "string" }),
    cloturedAt: timestamp("clotured_at", { mode: "string" }),
    satisfaction: MISSION_SATISFACTION,
    satisfactionComment: text("satisfaction_comment"),
    satisfiedBy: char("satisfied_by", { length: 36 }),
    satisfiedAt: timestamp("satisfied_at", { mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.parentMissionId],
      foreignColumns: [table.id],
      name: "fk_missions_parent",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.divisionId],
      foreignColumns: [divisions.id],
      name: "fk_missions_division",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [users.id],
      name: "fk_missions_creator",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.satisfiedBy],
      foreignColumns: [users.id],
      name: "fk_missions_satisfied_by",
    }).onDelete("cascade"),
    index("division_id_index").on(table.divisionId),
    index("created_by_index").on(table.createdBy),
    index("satisfied_by_index").on(table.satisfiedBy),
    index("status_index").on(table.status),
    index("priority_index").on(table.priority),
    index("satisfaction_index").on(table.satisfaction),
    index("created_at_index").on(table.createdAt),
    index("deleted_at_index").on(table.deletedAt),
    index("parent_mission_id_index").on(table.parentMissionId),
    index("order_index_index").on(table.orderIndex),
    index("status_division_index").on(table.status, table.divisionId),
    index("parent_mission_status_index").on(
      table.parentMissionId,
      table.status,
    ),
  ],
);

// Mission assignments (pour missions principales ET sous-missions)
export const missionAssignments = mysqlTable(
  "mission_assignments",
  {
    id: char("id", { length: 36 })
      .primaryKey()
      .default(sql`(UUID())`)
      .notNull(),
    missionId: char("mission_id", { length: 36 }).notNull(),
    userId: char("user_id", { length: 36 }).notNull(),
    assignedBy: char("assigned_by", { length: 36 }).notNull(),
    isDone: boolean("is_done").default(false).notNull(),
    doneAt: timestamp("done_at", { mode: "string" }),
    assignedAt: timestamp("assigned_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    unassignedAt: timestamp("unassigned_at", { mode: "string" }),
    resignedAt: timestamp("resigned_at", { mode: "string" }),
    reason: text("reason"),
    deletedAt: timestamp("deleted_at", { mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.missionId],
      foreignColumns: [missions.id],
      name: "fk_assignments_mission",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "fk_assignments_user",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.assignedBy],
      foreignColumns: [users.id],
      name: "fk_assignments_assigner",
    }).onDelete("cascade"),
    index("mission_id_index").on(table.missionId),
    index("user_id_index").on(table.userId),
    index("assigned_by_index").on(table.assignedBy),
    index("is_done_index").on(table.isDone),
    index("assigned_at_index").on(table.assignedAt),
    index("deleted_at_index").on(table.deletedAt),
    index("mission_user_active_index").on(table.missionId, table.userId),
    unique("active_assignment_unique").on(table.missionId, table.userId),
  ],
);

// Mission resignations (pour missions principales ET sous-missions)
export const missionResignations = mysqlTable(
  "mission_resignations",
  {
    id: char("id", { length: 36 })
      .primaryKey()
      .default(sql`(UUID())`)
      .notNull(),
    missionId: char("mission_id", { length: 36 }).notNull(),
    fromUserId: char("from_user_id", { length: 36 }).notNull(),
    toUserId: char("to_user_id", { length: 36 }).notNull(),
    resignedBy: char("resigned_by", { length: 36 }).notNull(),
    reason: text("reason"),
    notes: text("notes"),
    resignedAt: timestamp("resigned_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    deletedAt: timestamp("deleted_at", { mode: "string" }),
  },
  (table) => [
    foreignKey({
      columns: [table.missionId],
      foreignColumns: [missions.id],
      name: "fk_resignations_mission",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.fromUserId],
      foreignColumns: [users.id],
      name: "fk_resignations_from_user",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.toUserId],
      foreignColumns: [users.id],
      name: "fk_resignations_to_user",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.resignedBy],
      foreignColumns: [users.id],
      name: "fk_resignations_resigned_by",
    }).onDelete("cascade"),
    index("mission_id_index").on(table.missionId),
    index("from_user_id_index").on(table.fromUserId),
    index("to_user_id_index").on(table.toUserId),
    index("resigned_by_index").on(table.resignedBy),
    index("resigned_at_index").on(table.resignedAt),
    index("deleted_at_index").on(table.deletedAt),
  ],
);

// À ajouter après vos autres enums (vers ligne 20-30)

export const NOTIFICATION_PRIORITY = mysqlEnum("priority", [
  "urgent",
  "haute",
  "moyenne",
  "basse",
]);

export const NOTIFICATION_CATEGORY = mysqlEnum("category", [
  "mission", // Missions
  "assignment", // Assignations
  "resignation", // Démissions
  "deadline", // Échéances
  "system", // Système
  "mention", // Mentions
  "comment", // Commentaires
]);

export const NOTIFICATION_ACTION_TYPE = mysqlEnum("action_type", [
  "user_login",
  "user_logout",
  "user_connected",
  "user_disconnected",
  "mission_created",
  "mission_updated",
  "mission_deleted",
  "mission_restored",
  "mission_completed",
  "mission_clotured",
  "mission_cancelled",
  "mission_reactivated",
  "mission_assigned",
  "mission_unassigned",
  "mission_resigned",
  "user_created",
  "user_updated",
  "user_deleted",
  "division_created",
  "division_updated",
  "division_deleted",
  "mission_due_soon",
  "mission_overdue",
  "mission_satisfaction_request",
  "user_mentioned",
  "user_assigned_as_assigner",
  "system_maintenance",
  "system_error",
]);

export const NOTIFICATION_LOGGABLE_TYPE = mysqlEnum("loggable_type", [
  "divisions",
  "users",
  "missions",
  "mission_assignments",
  "mission_resignations",
]);

// Table des notifications
export const notifications = mysqlTable(
  "notifications",
  {
    id: char("id", { length: 36 })
      .primaryKey()
      .default(sql`(UUID())`)
      .notNull(),

    // Destinataire
    userId: char("user_id", { length: 36 }).notNull(),

    // Type et catégorie
    category: NOTIFICATION_CATEGORY.notNull(),
    actionType: NOTIFICATION_ACTION_TYPE.notNull(),
    priority: NOTIFICATION_PRIORITY.default("moyenne").notNull(),

    // Contenu riche
    title: varchar("title", { length: 255 }).notNull(),
    shortMessage: varchar("short_message", { length: 500 }).notNull(),
    detailedMessage: text("detailed_message"),

    // Liens et actions
    actionLink: varchar("action_link", { length: 500 }),
    actionLabel: varchar("action_label", { length: 100 }),
    secondaryActionLink: varchar("secondary_action_link", { length: 500 }),
    secondaryActionLabel: varchar("secondary_action_label", { length: 100 }),

    // Métadonnées structurées pour contexte riche
    metadata: text("metadata"), // JSON: { missionId, assignmentId, userId, oldValue, newValue, etc. }

    // Entités concernées (pour référence rapide)
    relatedMissionId: char("related_mission_id", { length: 36 }),
    relatedUserId: char("related_user_id", { length: 36 }),
    relatedAssignmentId: char("related_assignment_id", { length: 36 }),
    relatedDivisionId: char("related_division_id", { length: 36 }),

    // Loggable (pour l'historique)
    loggableId: char("loggable_id", { length: 36 }),
    loggableType: NOTIFICATION_LOGGABLE_TYPE,

    // Statut
    isRead: boolean("is_read").default(false).notNull(),
    isArchived: boolean("is_archived").default(false).notNull(),
    isDismissed: boolean("is_dismissed").default(false).notNull(),

    // Horodatage
    readAt: timestamp("read_at", { mode: "string" }),
    archivedAt: timestamp("archived_at", { mode: "string" }),
    expiresAt: timestamp("expires_at", { mode: "string" }),

    // Émetteur
    sentBy: char("sent_by", { length: 36 }),

    createdAt: timestamp("created_at", { mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "string" })
      .defaultNow()
      .onUpdateNow()
      .notNull(),
  },
  (table) => [
    // Foreign keys
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "fk_notifications_user",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.sentBy],
      foreignColumns: [users.id],
      name: "fk_notifications_sent_by",
    }).onDelete("set null"),
    foreignKey({
      columns: [table.relatedMissionId],
      foreignColumns: [missions.id],
      name: "fk_notifications_mission",
    }).onDelete("set null"),
    foreignKey({
      columns: [table.relatedUserId],
      foreignColumns: [users.id],
      name: "fk_notifications_related_user",
    }).onDelete("set null"),
    foreignKey({
      columns: [table.relatedAssignmentId],
      foreignColumns: [missionAssignments.id],
      name: "fk_notifications_assignment",
    }).onDelete("set null"),
    foreignKey({
      columns: [table.relatedDivisionId],
      foreignColumns: [divisions.id],
      name: "fk_notifications_division",
    }).onDelete("set null"),

    // Index pour performances
    index("user_id_index").on(table.userId),
    index("user_unread_index").on(table.userId, table.isRead),
    index("user_unarchived_index").on(table.userId, table.isArchived),
    index("user_priority_index").on(table.userId, table.priority),
    index("category_index").on(table.category),
    index("action_type_index").on(table.actionType),
    index("created_at_index").on(table.createdAt),
    index("expires_at_index").on(table.expiresAt),
    index("related_mission_index").on(table.relatedMissionId),
    index("related_user_index").on(table.relatedUserId),
    index("user_created_at_index").on(table.userId, table.createdAt),
    index("loggable_lookup_index").on(table.loggableType, table.loggableId),
  ],
);
// -------------------- Relations -----------------------

export const divisionsRelations = relations(divisions, ({ many }) => ({
  users: many(users, { relationName: "division_users" }),
  missions: many(missions, { relationName: "division_missions" }),
  notificationReferences: many(notifications, {
    relationName: "division_notifications",
  }),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  division: one(divisions, {
    fields: [users.divisionId],
    references: [divisions.id],
    relationName: "division_users",
  }),
  createdMissions: many(missions, { relationName: "mission_creator" }),
  assignedMissions: many(missionAssignments, { relationName: "assigned_user" }),
  assignedByMissions: many(missionAssignments, {
    relationName: "assigner_user",
  }),
  resignedFromMissions: many(missionResignations, {
    relationName: "from_user",
  }),
  resignedToMissions: many(missionResignations, {
    relationName: "to_user",
  }),
  resignedByMissions: many(missionResignations, {
    relationName: "resigned_by_user",
  }),
  satisfiedMissions: many(missions, { relationName: "mission_satisfied_by" }),
  notifications: many(notifications, { relationName: "user_notifications" }),
  sentNotifications: many(notifications, {
    relationName: "sent_notifications",
  }),
  mentionedInNotifications: many(notifications, {
    relationName: "mentioned_user",
  }),
}));

export const missionsRelations = relations(missions, ({ one, many }) => ({
  division: one(divisions, {
    fields: [missions.divisionId],
    references: [divisions.id],
    relationName: "division_missions",
  }),
  creator: one(users, {
    fields: [missions.createdBy],
    references: [users.id],
    relationName: "mission_creator",
  }),
  satisfiedByUser: one(users, {
    fields: [missions.satisfiedBy],
    references: [users.id],
    relationName: "mission_satisfied_by",
  }),
  // Auto-référencement pour les sous-missions
  parentMission: one(missions, {
    fields: [missions.parentMissionId],
    references: [missions.id],
    relationName: "parent_mission",
  }),
  subMissions: many(missions, {
    relationName: "parent_mission",
  }),
  assignments: many(missionAssignments, {
    relationName: "mission_assignments",
  }),
  resignations: many(missionResignations, {
    relationName: "mission_resignations",
  }),
  notificationReferences: many(notifications, {
    relationName: "mission_notifications",
  }),
}));

export const missionAssignmentsRelations = relations(
  missionAssignments,
  ({ one, many }) => ({
    mission: one(missions, {
      fields: [missionAssignments.missionId],
      references: [missions.id],
      relationName: "mission_assignments",
    }),
    user: one(users, {
      fields: [missionAssignments.userId],
      references: [users.id],
      relationName: "assigned_user",
    }),
    assigner: one(users, {
      fields: [missionAssignments.assignedBy],
      references: [users.id],
      relationName: "assigner_user",
    }),
    notificationReferences: many(notifications, {
      relationName: "assignment_notifications",
    }),
  }),
);

export const missionResignationsRelations = relations(
  missionResignations,
  ({ one }) => ({
    mission: one(missions, {
      fields: [missionResignations.missionId],
      references: [missions.id],
      relationName: "mission_resignations",
    }),
    fromUser: one(users, {
      fields: [missionResignations.fromUserId],
      references: [users.id],
      relationName: "from_user",
    }),
    toUser: one(users, {
      fields: [missionResignations.toUserId],
      references: [users.id],
      relationName: "to_user",
    }),
    resignedByUser: one(users, {
      fields: [missionResignations.resignedBy],
      references: [users.id],
      relationName: "resigned_by_user",
    }),
  }),
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
    relationName: "user_notifications",
  }),
  sentByUser: one(users, {
    fields: [notifications.sentBy],
    references: [users.id],
    relationName: "sent_notifications",
  }),
  relatedMission: one(missions, {
    fields: [notifications.relatedMissionId],
    references: [missions.id],
    relationName: "mission_notifications",
  }),
  relatedUser: one(users, {
    fields: [notifications.relatedUserId],
    references: [users.id],
    relationName: "mentioned_user",
  }),
  relatedAssignment: one(missionAssignments, {
    fields: [notifications.relatedAssignmentId],
    references: [missionAssignments.id],
    relationName: "assignment_notifications",
  }),
  relatedDivision: one(divisions, {
    fields: [notifications.relatedDivisionId],
    references: [divisions.id],
    relationName: "division_notifications",
  }),
}));
// -------------------- TypeScript Types for Insert and Select -----------------------

export type Division = typeof divisions.$inferSelect;
export type InsertDivision = typeof divisions.$inferInsert;

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type Mission = typeof missions.$inferSelect;
export type InsertMission = typeof missions.$inferInsert;

export type MissionAssignment = typeof missionAssignments.$inferSelect;
export type InsertMissionAssignment = typeof missionAssignments.$inferInsert;

export type MissionResignation = typeof missionResignations.$inferSelect;
export type InsertMissionResignation = typeof missionResignations.$inferInsert;

// -------------------- Notification Types -----------------------

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
export type NotificationPriority = "urgent" | "haute" | "moyenne" | "basse";
export type NotificationCategory = "mission" | "assignment" | "resignation" | "deadline" | "system" | "mention" | "comment";
export type NotificationActionType = 
  | "user_login"
  | "user_logout"
  | "user_connected"
  | "user_disconnected"
  | "mission_created"
  | "mission_updated"
  | "mission_deleted"
  | "mission_restored"
  | "mission_completed"
  | "mission_clotured"
  | "mission_cancelled"
  | "mission_reactivated"
  | "mission_assigned"
  | "mission_unassigned"
  | "mission_resigned"
  | "user_created"
  | "user_updated"
  | "user_deleted"
  | "division_created"
  | "division_updated"
  | "division_deleted"
  | "mission_due_soon"
  | "mission_overdue"
  | "mission_satisfaction_request"
  | "user_mentioned"
  | "user_assigned_as_assigner"
  | "system_maintenance"
  | "system_error";
export type NotificationLoggableType =
  | "divisions"
  | "users"
  | "missions"
  | "mission_assignments"
  | "mission_resignations";

// -------------------- Helper Types for Relations -----------------------

export type DivisionWithRelations = Division & {
  users?: User[];
  missions?: Mission[];
};

export type UserWithRelations = User & {
  division?: Division;
  createdMissions?: Mission[];
  assignedMissions?: MissionAssignment[];
  assignedByMissions?: MissionAssignment[];
  resignedFromMissions?: MissionResignation[];
  resignedToMissions?: MissionResignation[];
  resignedByMissions?: MissionResignation[];
  satisfiedMissions?: Mission[];
};

export type MissionWithRelations = Mission & {
  division?: Division;
  creator?: User;
  satisfiedByUser?: User;
  parentMission?: Mission;
  subMissions?: Mission[];
  assignments?: MissionAssignment[];
  resignations?: MissionResignation[];
};

export type MissionAssignmentWithRelations = MissionAssignment & {
  mission?: Mission;
  user?: User;
  assigner?: User;
};

export type MissionResignationWithRelations = MissionResignation & {
  mission?: Mission;
  fromUser?: User;
  toUser?: User;
  resignedByUser?: User;
};

export type NotificationWithRelations = Notification & {
  user?: User;
  sentByUser?: User;
  relatedMission?: Mission;
  relatedUser?: User;
  relatedAssignment?: MissionAssignment;
  relatedDivision?: Division;
};

// -------------------- Union Types for Polymorphic Relations -----------------------

export type LoggableEntity =
  | Division
  | User
  | Mission
  | MissionAssignment
  | MissionResignation;

// -------------------- Complete Response Types for API -----------------------

export type NotificationResponse = {
  id: string;
  actionType: NotificationActionType;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  shortMessage: string;
  detailedMessage: string | null;
  actionLink: string | null;
  actionLabel: string | null;
  isRead: boolean;
  isArchived: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  sentBy: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  loggable: {
    type: NotificationLoggableType | null;
    data: LoggableEntity | null;
  };
  relatedMission?: {
    id: string;
    title: string;
    status: MissionStatus;
  } | null;
  relatedUser?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
};

export type MissionWithFullDetails = MissionWithRelations & {
  division?: Division;
  creator?: Pick<User, "id" | "fullName" | "email">;
  satisfiedByUser?: Pick<User, "id" | "fullName" | "email">;
  assignments?: (MissionAssignmentWithRelations & {
    user?: Pick<User, "id" | "fullName" | "email">;
    assigner?: Pick<User, "id" | "fullName" | "email">;
  })[];
  subMissions?: MissionWithRelations[];
};

export type UserWithFullDetails = UserWithRelations & {
  division?: Pick<Division, "id" | "name">;
  createdMissions?: Pick<Mission, "id" | "title" | "status">[];
  assignedMissions?: (MissionAssignmentWithRelations & {
    mission?: Pick<Mission, "id" | "title" | "status">;
  })[];
};
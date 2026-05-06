// scripts/seed.ts
import bcrypt from "bcryptjs";
import {
  divisions,
  users,
  missions,
  missionAssignments,
  missionResignations,
  notifications,
} from "@/drizzle/db/schema";
import { db } from "@/drizzle/index";
import dayjs from "dayjs";
import { sql } from "drizzle-orm";

interface MissionTemplate {
  titles: string[];
  desc: string;
}

interface MissionInput {
  title: string;
  description: string;
  status: "en_cours" | "terminee" | "annulee" | "cloturee";
  priority: "urgent" | "normal" | "faible";
  dueDate: string;
  solution: string | null;
  divisionId: string;
  createdBy: string;
  completedAt: string | null;
  cloturedAt: string | null;
  createdAt: string;
  parentMissionId?: string | null;
  orderIndex?: number | null;
  satisfaction?: "satisfait" | "moyen" | "non_satisfait" | null;
  satisfactionComment?: string | null;
  satisfiedBy?: string | null;
  satisfiedAt?: string | null;
}

interface NotificationInput {
  userId: string;
  category: "mission" | "assignment" | "resignation" | "deadline" | "system" | "mention" | "comment";
  actionType: 
    | "mission_assigned"
    | "mission_unassigned"
    | "mission_resigned"
    | "mission_completed"
    | "mission_clotured"
    | "mission_cancelled"
    | "mission_reactivated"
    | "mission_updated"
    | "mission_created"
    | "mission_deleted"
    | "mission_due_soon"
    | "mission_overdue"
    | "mission_satisfaction_request"
    | "user_mentioned"
    | "user_assigned_as_assigner"
    | "system_maintenance"
    | "system_error";
  priority: "urgent" | "haute" | "moyenne" | "basse";
  title: string;
  shortMessage: string;
  detailedMessage?: string | null;
  actionLink?: string | null;
  actionLabel?: string | null;
  secondaryActionLink?: string | null;
  secondaryActionLabel?: string | null;
  metadata?: string | null;
  relatedMissionId?: string | null;
  relatedUserId?: string | null;
  relatedAssignmentId?: string | null;
  relatedDivisionId?: string | null;
  isRead?: boolean;
  readAt?: string | null;
  expiresAt?: string | null;
  sentBy?: string | null;
  createdAt?: string;
}

// Helper pour générer des dates aléatoires
function randomDate(start: dayjs.Dayjs, end: dayjs.Dayjs): string {
  return start.add(Math.random() * end.diff(start, "second"), "second").format("YYYY-MM-DD HH:mm:ss");
}

async function seed() {
  console.log("🌱 Starting database seeding...");

  // ==================== DELETE EXISTING DATA ====================
  console.log("🗑️ Deleting existing data...");
  await db.delete(notifications);
  await db.delete(missionResignations);
  await db.delete(missionAssignments);
  await db.delete(missions);
  await db.delete(users);
  await db.delete(divisions);
  console.log("✅ All existing data deleted");

  // ==================== HASH PASSWORD ====================
  const hashedPassword = await bcrypt.hash("123456789", 10);

  // ==================== CREATE DIVISIONS ====================
  console.log("📁 Creating divisions...");
  const divisionsData = [
    {
      name: "Informatique (IT)",
      description: "Division des technologies de l'information",
    },
    {
      name: "Ressources Humaines (RH)",
      description: "Division de la gestion du personnel",
    },
    {
      name: "Comptabilité & Finance",
      description: "Division de la comptabilité et des finances",
    },
    {
      name: "Marketing & Communication",
      description: "Division du marketing et de la communication",
    },
    {
      name: "Ventes & Commercial",
      description: "Division des ventes et du développement commercial",
    },
    {
      name: "Logistique & Supply Chain",
      description: "Division de la logistique",
    },
    {
      name: "R&D Innovation",
      description: "Division de la recherche et développement",
    },
    {
      name: "Juridique & Conformité",
      description: "Division des affaires juridiques",
    },
    {
      name: "Qualité & Processus",
      description: "Division de la gestion de la qualité",
    },
  ];
  await db.insert(divisions).values(divisionsData);
  const allDivisions = await db.select().from(divisions);

  const getDivision = (name: string) =>
    allDivisions.find((d) => d.name.includes(name))!;
  const itDivision = getDivision("Informatique");
  const rhDivision = getDivision("Ressources Humaines");
  const comptaDivision = getDivision("Comptabilité");
  const marketingDivision = getDivision("Marketing");
  const ventesDivision = getDivision("Ventes");
  const logistiqueDivision = getDivision("Logistique");
  const rndDivision = getDivision("R&D");
  const juridiqueDivision = getDivision("Juridique");
  const qualiteDivision = getDivision("Qualité");

  // ==================== CREATE USERS ====================
  console.log("👤 Creating users...");

  const usersToInsert: (typeof users.$inferInsert)[] = [];

  // Super Admins
  const superAdmin1 = {
    fullName: "Super Admin Système 1",
    email: "superadmin1@systeme.fr",
    password: hashedPassword,
    role: "super_admin" as const,
    divisionId: null,
  };
  const superAdmin2 = {
    fullName: "Super Admin Système 2",
    email: "superadmin2@systeme.fr",
    password: hashedPassword,
    role: "super_admin" as const,
    divisionId: null,
  };
  
  usersToInsert.push(superAdmin1, superAdmin2);

  // Admins pour chaque division
  const adminsData = [
    {
      fullName: "Thomas Martin",
      email: "thomas.martin@example.com",
      division: itDivision,
    },
    {
      fullName: "Sophie Dubois",
      email: "sophie.dubois@example.com",
      division: rhDivision,
    },
    {
      fullName: "Pierre Lambert",
      email: "pierre.lambert@example.com",
      division: comptaDivision,
    },
    {
      fullName: "Julie Rousseau",
      email: "julie.rousseau@example.com",
      division: marketingDivision,
    },
    {
      fullName: "Nicolas Girard",
      email: "nicolas.girard@example.com",
      division: ventesDivision,
    },
    {
      fullName: "Marie Lefevre",
      email: "marie.lefevre@example.com",
      division: logistiqueDivision,
    },
    {
      fullName: "Alexis Moreau",
      email: "alexis.moreau@example.com",
      division: rndDivision,
    },
    {
      fullName: "Camille Bernard",
      email: "camille.bernard@example.com",
      division: juridiqueDivision,
    },
    {
      fullName: "Lucas Petit",
      email: "lucas.petit@example.com",
      division: qualiteDivision,
    },
  ];

  for (const admin of adminsData) {
    usersToInsert.push({
      fullName: admin.fullName,
      email: admin.email,
      password: hashedPassword,
      role: "admin" as const,
      divisionId: admin.division.id,
    });
  }

  // Employés pour toutes les divisions
  const employeesByDivision = [
    {
      division: itDivision,
      names: [
        "Emma Laurent",
        "Louis Robert",
        "Chloe Bernard",
        "Hugo Simon",
        "Lea Michel",
        "Jules Blanc",
      ],
    },
    {
      division: rhDivision,
      names: [
        "Sophie Martinez",
        "Lucas Dubois",
        "Julie Bernard",
        "Pierre Durand",
      ],
    },
    {
      division: comptaDivision,
      names: [
        "Nicolas Petit",
        "Marie Robert",
        "Thomas Leroy",
        "Camille Moreau",
      ],
    },
    {
      division: marketingDivision,
      names: ["Sarah Lopez", "Hugo Garcia", "Lea Martin", "Jules Rodriguez"],
    },
    {
      division: ventesDivision,
      names: ["Manon Wilson", "Adam Taylor", "Ines Moore", "Raphael Jackson"],
    },
    {
      division: logistiqueDivision,
      names: ["Chloe Brown", "Louis Davis", "Emma Miller", "Lucas Wilson"],
    },
    {
      division: rndDivision,
      names: ["Leo Moore", "Alice Taylor", "Maxime Anderson", "Julie Thomas"],
    },
    {
      division: juridiqueDivision,
      names: [
        "Camille Jackson",
        "Thomas White",
        "Sophie Harris",
        "Nicolas Martin",
      ],
    },
    {
      division: qualiteDivision,
      names: [
        "Pierre Garcia",
        "Marie Martinez",
        "Lucas Rodriguez",
        "Emma Martinez",
      ],
    },
  ];

  for (const group of employeesByDivision) {
    for (const name of group.names) {
      usersToInsert.push({
        fullName: name,
        email: `${name.toLowerCase().replace(/ /g, ".")}@${group.division.name.split(" ")[0].toLowerCase()}.com`,
        password: hashedPassword,
        role: "employe" as const,
        divisionId: group.division.id,
      });
    }
  }

  await db.insert(users).values(usersToInsert);
  const allUsers = await db.select().from(users);

  const superAdmins = allUsers.filter((u) => u.role === "super_admin");
  const admins = allUsers.filter((u) => u.role === "admin");
  const employees = allUsers.filter((u) => u.role === "employe");

  console.log(
    `✅ Created: ${allDivisions.length} divisions, ${allUsers.length} users`,
  );
  console.log(`   • Super Admins: ${superAdmins.length}`);
  console.log(`   • Admins: ${admins.length}`);
  console.log(`   • Employees: ${employees.length}`);

  // ==================== GENERATE MISSIONS ====================
  console.log("📋 Generating realistic missions...");

  const currentYear = dayjs().year();
  const startDate = dayjs(`${currentYear}-01-01`);
  const today = dayjs();
  const weekStart = today.startOf("week");

  const missionsData: MissionInput[] = [];

  const missionTemplates: Record<string, MissionTemplate> = {
    [itDivision.id]: {
      titles: [
        "Migration serveur",
        "Mise à jour sécurité",
        "Développement API",
        "Base de données",
        "Cloud migration",
        "Cybersécurité audit",
        "Support technique",
        "Installation matériel",
        "Configuration réseau",
      ],
      desc: "Infrastructure IT",
    },
    [rhDivision.id]: {
      titles: [
        "Recrutement",
        "Formation continue",
        "Évaluation annuelle",
        "Plan de carrière",
        "Onboarding",
        "Gestion des talents",
        "Entretien annuel",
      ],
      desc: "Process RH",
    },
    [comptaDivision.id]: {
      titles: [
        "Clôture comptable",
        "Déclaration fiscale",
        "Budget annuel",
        "Audit financier",
        "Trésorerie",
      ],
      desc: "Gestion financière",
    },
    [marketingDivision.id]: {
      titles: [
        "Campagne publicitaire",
        "Réseaux sociaux",
        "SEO optimisation",
        "Email marketing",
        "Étude de marché",
      ],
      desc: "Stratégie marketing",
    },
    [ventesDivision.id]: {
      titles: [
        "Prospection commerciale",
        "Développement client",
        "Négociation contrat",
        "Reporting ventes",
        "Fidélisation client",
      ],
      desc: "Activité commerciale",
    },
    [logistiqueDivision.id]: {
      titles: [
        "Gestion stock",
        "Livraison client",
        "Optimisation transport",
        "Chaîne logistique",
        "Inventaire",
      ],
      desc: "Opérations logistiques",
    },
    [rndDivision.id]: {
      titles: [
        "Prototypage produit",
        "Recherche techno",
        "Test & validation",
        "Innovation produit",
        "Veille technologique",
      ],
      desc: "Recherche & innovation",
    },
    [juridiqueDivision.id]: {
      titles: [
        "Contrat fournisseur",
        "Conformité RGPD",
        "Droit social",
        "Propriété intellectuelle",
        "Litige commercial",
      ],
      desc: "Affaires juridiques",
    },
    [qualiteDivision.id]: {
      titles: [
        "Audit qualité",
        "Certification ISO",
        "Process amélioration",
        "Contrôle qualité",
        "Non-conformité",
      ],
      desc: "Management qualité",
    },
  };

  const totalDays = today.diff(startDate, "day");

  // Missions historiques
  for (const division of allDivisions) {
    const divisionAdmin = admins.find((a) => a.divisionId === division.id);
    const divisionEmployees = employees.filter(
      (e) => e.divisionId === division.id,
    );

    if (!divisionAdmin || divisionEmployees.length === 0) continue;

    const template =
      missionTemplates[division.id] || missionTemplates[itDivision.id];

    for (let day = 0; day <= totalDays; day += 7) {
      const currentDate = startDate.add(day, "day");
      if (currentDate.isAfter(today)) continue;

      const titleIndex = Math.floor(Math.random() * template.titles.length);
      const dueDate = currentDate.add(
        Math.floor(Math.random() * 14) + 5,
        "day",
      );

      let status: "en_cours" | "terminee" | "annulee" | "cloturee" = "en_cours";
      let completedAt: string | null = null;
      let cloturedAt: string | null = null;
      let satisfaction: "satisfait" | "moyen" | "non_satisfait" | null = null;
      let satisfactionComment: string | null = null;
      let satisfiedBy: string | null = null;
      let satisfiedAt: string | null = null;

      if (dueDate.isBefore(today)) {
        const rand = Math.random();
        if (rand < 0.6) {
          status = "terminee";
          completedAt = dueDate
            .subtract(Math.floor(Math.random() * 3), "day")
            .format("YYYY-MM-DD HH:mm:ss");
        } else if (rand < 0.8) {
          status = "cloturee";
          completedAt = dueDate
            .subtract(Math.floor(Math.random() * 3), "day")
            .format("YYYY-MM-DD HH:mm:ss");
          cloturedAt = dueDate
            .add(Math.floor(Math.random() * 2), "day")
            .format("YYYY-MM-DD HH:mm:ss");
        } else if (rand < 0.9) {
          status = "annulee";
        }
      }

      const priority: "urgent" | "normal" | "faible" =
        Math.random() < 0.2
          ? "urgent"
          : Math.random() < 0.3
            ? "faible"
            : "normal";

      missionsData.push({
        title: `${template.titles[titleIndex]} - ${currentDate.format("MM/YYYY")}`,
        description: `${template.desc}: ${template.titles[titleIndex].toLowerCase()}`,
        status,
        priority,
        dueDate: dueDate.format("YYYY-MM-DD HH:mm:ss"),
        solution:
          status === "terminee" || status === "cloturee"
            ? "Mission réalisée selon les procédures établies"
            : null,
        divisionId: division.id,
        createdBy: divisionAdmin.id,
        completedAt,
        cloturedAt,
        createdAt: currentDate.format("YYYY-MM-DD HH:mm:ss"),
        satisfaction,
        satisfactionComment,
        satisfiedBy,
        satisfiedAt,
      });
    }
  }

  // Missions de la semaine courante
  for (let i = 0; i < 35; i++) {
    const division = allDivisions[i % allDivisions.length];
    const divisionAdmin = admins.find((a) => a.divisionId === division.id);
    const divisionEmployees = employees.filter(
      (e) => e.divisionId === division.id,
    );

    if (!divisionAdmin || divisionEmployees.length === 0) continue;

    const template =
      missionTemplates[division.id] || missionTemplates[itDivision.id];
    const creationDate = weekStart.add(i % 7, "day");
    if (creationDate.isAfter(today)) continue;

    const randomStatus = Math.random();
    let status: "en_cours" | "terminee" | "cloturee" | "annulee" = "en_cours";
    let completedAt: string | null = null;
    let cloturedAt: string | null = null;

    if (randomStatus < 0.3) {
      status = "terminee";
      completedAt = creationDate
        .add(Math.floor(Math.random() * 3) + 1, "day")
        .format("YYYY-MM-DD HH:mm:ss");
    } else if (randomStatus < 0.45) {
      status = "cloturee";
      completedAt = creationDate
        .add(Math.floor(Math.random() * 3) + 1, "day")
        .format("YYYY-MM-DD HH:mm:ss");
      cloturedAt = creationDate
        .add(Math.floor(Math.random() * 5) + 3, "day")
        .format("YYYY-MM-DD HH:mm:ss");
    } else if (randomStatus < 0.55) {
      status = "annulee";
    }

    missionsData.push({
      title: `[Semaine] ${template.titles[i % template.titles.length]}`,
      description: `Mission prioritaire de la semaine - ${template.desc}`,
      status,
      priority: i < 12 ? "urgent" : i < 24 ? "normal" : "faible",
      dueDate: today.add((i % 7) + 1, "day").format("YYYY-MM-DD HH:mm:ss"),
      solution:
        status === "terminee" || status === "cloturee"
          ? "Mission traitée dans les délais"
          : null,
      divisionId: division.id,
      createdBy: divisionAdmin.id,
      completedAt,
      cloturedAt,
      createdAt: creationDate.format("YYYY-MM-DD HH:mm:ss"),
      satisfaction: null,
      satisfactionComment: null,
      satisfiedBy: null,
      satisfiedAt: null,
    });
  }

  await db.insert(missions).values(missionsData);
  const allMissions = await db.select().from(missions);
  console.log(`✅ Created: ${allMissions.length} missions`);

  // ==================== CREATE ASSIGNMENTS ====================
  console.log("🔄 Creating mission assignments...");
  const assignmentsData: (typeof missionAssignments.$inferInsert)[] = [];

  for (const mission of allMissions) {
    const divisionEmployees = employees.filter(
      (e) => e.divisionId === mission.divisionId,
    );

    if (divisionEmployees.length === 0) continue;

    const assignedEmployee =
      divisionEmployees[Math.floor(Math.random() * divisionEmployees.length)];

    const isMissionCompleted =
      mission.status === "terminee" || mission.status === "cloturee";

    let doneAt: string | null = null;
    if (isMissionCompleted) {
      if (mission.completedAt) {
        doneAt = mission.completedAt;
      } else if (mission.cloturedAt) {
        doneAt = mission.cloturedAt;
      }
    }

    const assignedAt = dayjs(mission.createdAt)
      .add(1, "day")
      .format("YYYY-MM-DD HH:mm:ss");

    assignmentsData.push({
      missionId: mission.id,
      userId: assignedEmployee.id,
      assignedBy: mission.createdBy,
      isDone: isMissionCompleted,
      doneAt: doneAt,
      assignedAt: assignedAt,
      reason: null,
      unassignedAt: null,
      resignedAt: null,
      deletedAt: null,
    });
  }

  if (assignmentsData.length > 0) {
    await db.insert(missionAssignments).values(assignmentsData);
    console.log(`✅ Created: ${assignmentsData.length} mission assignments`);
  }

  const allAssignments = await db.select().from(missionAssignments);

  // ==================== CREATE NOTIFICATIONS - BEAUCOUP POUR SUPER ADMIN ====================
  console.log("🔔 Creating notifications (MANY for super admins)...");
  const notificationsData: NotificationInput[] = [];
  
  const superAdmin = superAdmins[0];
  const otherSuperAdmin = superAdmins[1];
  const randomAdmin = admins[0];
  const randomEmployee = employees[0];
  const randomMission = allMissions[0];
  const randomAssignment = allAssignments[0];

  // Helper pour créer des notifications avec dates aléatoires
  const dateRange = { start: dayjs().subtract(30, "day"), end: dayjs() };

  // ========== 1. NOTIFICATIONS DE MISSION ASSIGNÉE (urgent, haute) ==========
  const assignMessages = [
    { title: "Mission urgente: Sécurité critique", msg: "Une faille de sécurité critique nécessite votre attention immédiate", priority: "urgent" as const },
    { title: "Migration serveur en urgence", msg: "La migration du serveur principal doit être effectuée aujourd'hui", priority: "urgent" as const },
    { title: "Nouvelle mission: Audit IT", msg: "Vous êtes assigné à l'audit complet de l'infrastructure", priority: "haute" as const },
    { title: "Développement API REST", msg: "Nouvelle mission de développement API pour le portail client", priority: "haute" as const },
    { title: "Mise à jour sécurité", msg: "Patch de sécurité critique à installer sur tous les serveurs", priority: "urgent" as const },
  ];

  for (let i = 0; i < 15; i++) {
    const msg = assignMessages[i % assignMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "assignment",
      actionType: "mission_assigned",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Une nouvelle mission vous a été assignée. Merci de la traiter dans les plus brefs délais.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir la mission",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 2. MISSIONS COMPLÉTÉES (success) ==========
  const completedMessages = [
    { title: "Mission terminée: Migration cloud", msg: "La migration vers le cloud est terminée avec succès", priority: "moyenne" as const },
    { title: "Audit sécurité terminé", msg: "L'audit de sécurité a été complété, aucun incident majeur détecté", priority: "moyenne" as const },
    { title: "Développement frontend finalisé", msg: "Le nouveau dashboard est prêt pour la mise en production", priority: "basse" as const },
    { title: "Base de données optimisée", msg: "Les performances de la base de données ont été améliorées de 40%", priority: "moyenne" as const },
  ];

  for (let i = 0; i < 10; i++) {
    const msg = completedMessages[i % completedMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_completed",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `La mission a été complétée par l'équipe. Vous pouvez consulter les résultats.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir les détails",
      relatedMissionId: randomMission?.id,
      relatedUserId: randomEmployee?.id,
      sentBy: randomEmployee?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 3. MISSIONS CLÔTURÉES (warning) ==========
  const cloturedMessages = [
    { title: "Mission clôturée: Projet X", msg: "Le projet X a été officiellement clôturé", priority: "moyenne" as const },
    { title: "Cycle de développement terminé", msg: "Le sprint 24 est clôturé, bilan positif", priority: "basse" as const },
  ];

  for (let i = 0; i < 8; i++) {
    const msg = cloturedMessages[i % cloturedMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_clotured",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `La mission a été clôturée. Le rapport final est disponible.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir le rapport",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 4. MISSIONS ANNULÉES (danger) ==========
  const cancelledMessages = [
    { title: "Mission annulée: Déploiement", msg: "Le déploiement est annulé suite à des problèmes techniques", priority: "haute" as const },
    { title: "Projet suspendu", msg: "Le projet a été annulé pour raisons budgétaires", priority: "moyenne" as const },
  ];

  for (let i = 0; i < 6; i++) {
    const msg = cancelledMessages[i % cancelledMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_cancelled",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `La mission a été annulée. Contactez le responsable pour plus d'informations.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "En savoir plus",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 5. ÉCHÉANCES IMMINENTES (warning) ==========
  const dueSoonMessages = [
    { title: "Échéance dans 2 jours", msg: "La mission 'Migration serveur' doit être terminée sous 2 jours", priority: "haute" as const },
    { title: "Deadline approche", msg: "Plus que 3 jours pour finaliser l'audit de sécurité", priority: "haute" as const },
    { title: "Rappel: Échéance demain", msg: "La mission 'Déploiement' est due demain", priority: "urgent" as const },
  ];

  for (let i = 0; i < 12; i++) {
    const msg = dueSoonMessages[i % dueSoonMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "deadline",
      actionType: "mission_due_soon",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `La date limite approche. Veuillez finaliser la mission dans les temps impartis.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir la mission",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 6. MISSIONS EN RETARD (danger urgent) ==========
  const overdueMessages = [
    { title: "Mission en retard: Sécurité", msg: "La mission de sécurité est en retard de 5 jours", priority: "urgent" as const },
    { title: "Dépassement délai", msg: "Le projet est en retard de 3 jours", priority: "urgent" as const },
    { title: "Action requise: Retard critique", msg: "La mission critique est en retard de 7 jours", priority: "urgent" as const },
  ];

  for (let i = 0; i < 10; i++) {
    const msg = overdueMessages[i % overdueMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "deadline",
      actionType: "mission_overdue",
      priority: "urgent",
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `La mission est en retard. Une action immédiate est requise.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Traiter maintenant",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 7. MENTIONS (accent) ==========
  const mentionMessages = [
    { title: "Vous avez été mentionné", msg: "Thomas vous a mentionné dans une discussion sur la sécurité", priority: "basse" as const },
    { title: "Mention dans un ticket", msg: "Sophie vous a mentionné concernant le bug critique", priority: "moyenne" as const },
    { title: "Nouvelle mention", msg: "Pierre vous a mentionné dans le projet de migration", priority: "basse" as const },
  ];

  for (let i = 0; i < 10; i++) {
    const msg = mentionMessages[i % mentionMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mention",
      actionType: "user_mentioned",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Vous avez été mentionné dans une conversation. Cliquez pour voir le message.`,
      actionLink: `/discussions`,
      actionLabel: "Voir la discussion",
      relatedUserId: randomAdmin?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 8. RÉASSIGNATIONS (warning) ==========
  const resignationMessages = [
    { title: "Mission réassignée", msg: "La mission 'Migration serveur' vous a été réassignée", priority: "haute" as const },
    { title: "Changement d'assignation", msg: "Vous êtes maintenant responsable du projet X", priority: "moyenne" as const },
  ];

  for (let i = 0; i < 8; i++) {
    const msg = resignationMessages[i % resignationMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "resignation",
      actionType: "mission_resigned",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Suite au départ de l'ancien responsable, la mission vous a été réassignée.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir la mission",
      relatedMissionId: randomMission?.id,
      relatedUserId: randomEmployee?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 9. CRÉATION DE MISSIONS (success) ==========
  const createdMessages = [
    { title: "Nouvelle mission créée", msg: "Une nouvelle mission 'Audit de sécurité' a été créée", priority: "basse" as const },
    { title: "Projet initié", msg: "Le projet 'Migration cloud' a été lancé", priority: "moyenne" as const },
  ];

  for (let i = 0; i < 8; i++) {
    const msg = createdMessages[i % createdMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_created",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Une nouvelle mission a été créée dans votre division.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir la mission",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 10. MISES À JOUR (accent) ==========
  const updatedMessages = [
    { title: "Mission mise à jour", msg: "La priorité de la mission 'Sécurité' a été changée en Urgent", priority: "haute" as const },
    { title: "Champ modifié", msg: "La date d'échéance a été repoussée de 3 jours", priority: "moyenne" as const },
  ];

  for (let i = 0; i < 6; i++) {
    const msg = updatedMessages[i % updatedMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_updated",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Des modifications ont été apportées à la mission.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir les changements",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 11. RÉACTIVATIONS (info) ==========
  const reactivatedMessages = [
    { title: "Mission réactivée", msg: "La mission 'Migration' a été réactivée après suspension", priority: "moyenne" as const },
    { title: "Projet relancé", msg: "Le projet suspendu a été relancé", priority: "basse" as const },
  ];

  for (let i = 0; i < 5; i++) {
    const msg = reactivatedMessages[i % reactivatedMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_reactivated",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `La mission a été réactivée. Veuillez reprendre les travaux.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir la mission",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 12. NOTIFICATIONS SYSTÈME (default) ==========
  const systemMessages = [
    { title: "Maintenance planifiée", msg: "Une maintenance système aura lieu ce weekend", priority: "basse" as const, actionType: "system_maintenance" as const },
    { title: "Nouvelle version disponible", msg: "La version 2.0.0 est prête à être déployée", priority: "basse" as const, actionType: "system_maintenance" as const },
    { title: "Erreur détectée", msg: "Une anomalie a été détectée dans le système de logs", priority: "urgent" as const, actionType: "system_error" as const },
    { title: "Backup réussi", msg: "La sauvegarde quotidienne a été effectuée avec succès", priority: "basse" as const, actionType: "system_maintenance" as const },
  ];

  for (let i = 0; i < 8; i++) {
    const msg = systemMessages[i % systemMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "system",
      actionType: msg.actionType,
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Notification système automatique.`,
      actionLink: msg.actionType === "system_error" ? "/logs" : "/settings",
      actionLabel: msg.actionType === "system_error" ? "Voir les logs" : "En savoir plus",
      sentBy: otherSuperAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 13. DÉSASSIGNATIONS (warning) ==========
  const unassignedMessages = [
    { title: "Mission désassignée", msg: "Vous n'êtes plus responsable de la mission 'Migration'", priority: "moyenne" as const },
    { title: "Changement d'équipe", msg: "La mission a été retirée de votre charge de travail", priority: "basse" as const },
  ];

  for (let i = 0; i < 5; i++) {
    const msg = unassignedMessages[i % unassignedMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "assignment",
      actionType: "mission_unassigned",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Vous avez été désassigné de cette mission.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir les détails",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 14. DEMANDES DE SATISFACTION (accent) ==========
  const satisfactionMessages = [
    { title: "Demande de satisfaction", msg: "Veuillez évaluer la mission 'Migration cloud'", priority: "moyenne" as const },
    { title: "Votre avis compte", msg: "Donnez votre avis sur la mission terminée", priority: "basse" as const },
  ];

  for (let i = 0; i < 4; i++) {
    const msg = satisfactionMessages[i % satisfactionMessages.length];
    notificationsData.push({
      userId: superAdmin.id,
      category: "mission",
      actionType: "mission_satisfaction_request",
      priority: msg.priority,
      title: msg.title,
      shortMessage: msg.msg,
      detailedMessage: `Votre retour est important pour améliorer nos processus.`,
      actionLink: `/missions/${randomMission?.id}/satisfaction`,
      actionLabel: "Donner mon avis",
      relatedMissionId: randomMission?.id,
      sentBy: randomEmployee?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 15. QUELQUES NOTIFICATIONS POUR L'AUTRE SUPER ADMIN ==========
  for (let i = 0; i < 8; i++) {
    notificationsData.push({
      userId: otherSuperAdmin.id,
      category: "system",
      actionType: "system_maintenance",
      priority: "basse",
      title: "Mise à jour du système",
      shortMessage: "Une nouvelle mise à jour est disponible",
      detailedMessage: `Version 2.1.0 disponible avec corrections de bugs.`,
      actionLink: "/changelog",
      actionLabel: "Voir les nouveautés",
      sentBy: superAdmin.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 16. QUELQUES NOTIFICATIONS POUR LES ADMINS ==========
  for (let i = 0; i < 5 && admins.length > 0; i++) {
    const admin = admins[i % admins.length];
    notificationsData.push({
      userId: admin.id,
      category: "assignment",
      actionType: "mission_assigned",
      priority: "haute",
      title: "Nouvelle mission pour votre division",
      shortMessage: "Une nouvelle mission a été créée dans votre division",
      detailedMessage: `Veuillez assigner cette mission à un membre de votre équipe.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir la mission",
      relatedMissionId: randomMission?.id,
      sentBy: superAdmin.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  // ========== 17. QUELQUES NOTIFICATIONS POUR LES EMPLOYÉS ==========
  for (let i = 0; i < 3 && employees.length > 0; i++) {
    const employee = employees[i % employees.length];
    notificationsData.push({
      userId: employee.id,
      category: "deadline",
      actionType: "mission_due_soon",
      priority: "haute",
      title: "Mission bientôt due",
      shortMessage: "Votre mission doit être terminée sous peu",
      detailedMessage: `Pensez à finaliser votre mission dans les délais impartis.`,
      actionLink: `/missions/${randomMission?.id}`,
      actionLabel: "Voir ma mission",
      relatedMissionId: randomMission?.id,
      sentBy: randomAdmin?.id,
      createdAt: randomDate(dateRange.start, dateRange.end),
    });
  }

  if (notificationsData.length > 0) {
    await db.insert(notifications).values(notificationsData);
    console.log(`✅ Created: ${notificationsData.length} notifications`);
    console.log(`   • Pour SUPER ADMIN: ~${notificationsData.filter(n => n.userId === superAdmin.id).length} notifications`);
    console.log(`   • Tous types inclus: assignment, mission, deadline, mention, resignation, system`);
    console.log(`   • Priorités: urgent, haute, moyenne, basse`);
    console.log(`   • Catégories: mission, assignment, resignation, deadline, system, mention`);
  }

  // ==================== FINAL VERIFICATION ====================
  const finalMissionsCount = await db.select({ count: sql<number>`count(*)` }).from(missions);
  const finalNotificationsCount = await db.select({ count: sql<number>`count(*)` }).from(notifications);
  const superAdminNotifications = await db.select({ count: sql<number>`count(*)` }).from(notifications).where(sql`user_id = ${superAdmin.id}`);

  // ==================== SUMMARY ====================
  console.log("\n📊 SEEDING SUMMARY:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`📁 Divisions: ${allDivisions.length}`);
  console.log(`👤 Users: ${allUsers.length} (${superAdmins.length} super admins, ${admins.length} admins, ${employees.length} employees)`);
  console.log(`📋 Missions: ${finalMissionsCount[0]?.count || 0}`);
  console.log(`🔄 Mission Assignments: ${assignmentsData.length}`);
  console.log(`🔔 Notifications: ${finalNotificationsCount[0]?.count || 0}`);
  console.log(`   • Pour Super Admin: ${superAdminNotifications[0]?.count || 0} notifications`);
  console.log(`   • Types inclus:`);
  console.log(`     - mission_assigned (urgence/haute)`);
  console.log(`     - mission_completed (succès)`);
  console.log(`     - mission_clotured (warning)`);
  console.log(`     - mission_cancelled (danger)`);
  console.log(`     - mission_due_soon (warning/haute)`);
  console.log(`     - mission_overdue (urgent)`);
  console.log(`     - user_mentioned (accent)`);
  console.log(`     - mission_resigned (warning)`);
  console.log(`     - mission_created (succès)`);
  console.log(`     - mission_updated (accent)`);
  console.log(`     - mission_reactivated (info)`);
  console.log(`     - system_maintenance/error (default/danger)`);
  console.log(`     - mission_unassigned (warning)`);
  console.log(`     - mission_satisfaction_request (accent)`);

  console.log("\n🔑 LOGIN CREDENTIALS:");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("👑 SUPER ADMINS (BEAUCOUP DE NOTIFICATIONS):");
  superAdmins.forEach((admin) => {
    console.log(`   • ${admin.email} (Password: 123456789) - ${superAdminNotifications[0]?.count || 0} notifications`);
  });
  console.log("\n📁 DIVISION ADMINS:");
  adminsData.slice(0, 3).forEach((admin) => {
    console.log(`   • ${admin.division.name}: ${admin.email}`);
  });
  console.log("   • ... et autres admins");
  console.log("\n👥 EMPLOYÉS:");
  employeesByDivision.slice(0, 2).forEach((group) => {
    console.log(`   • ${group.division.name}: ${group.names[0].toLowerCase().replace(/ /g, ".")}@${group.division.name.split(" ")[0].toLowerCase()}.com`);
  });
  console.log(`   • Password pour tous: 123456789`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  console.log("\n✅ Database seeding completed successfully!");
}

seed().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
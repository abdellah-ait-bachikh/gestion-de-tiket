// app/api/admin/dashboard/home/route.ts
import { NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import {
  users,
  divisions,
  missions,
 
} from "@/drizzle/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { auth } from "@/auth";

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const selectedYear = searchParams.get("year");
    const divisionId = searchParams.get("divisionId");

    if (!divisionId) {
      return NextResponse.json(
        { error: "Division ID requis" },
        { status: 400 },
      );
    }

    // Verify admin belongs to this division
    if (session.user.divisionId !== divisionId) {
      return NextResponse.json(
        { error: "Vous n'avez pas accès à cette division" },
        { status: 403 },
      );
    }

    const yearFilter =
      selectedYear && selectedYear !== "all" ? parseInt(selectedYear) : null;

    const getYearlyFilter = () => {
      if (yearFilter) {
        return sql`YEAR(${missions.createdAt}) = ${yearFilter}`;
      }
      return sql`1=1`;
    };

    const now = new Date();
    const nowStr = now.toISOString().slice(0, 19).replace("T", " ");

    const currentDate = new Date();
    const dayOfWeek = currentDate.getDay();
    const daysToSunday = dayOfWeek;
    const weekStart = new Date(currentDate);
    weekStart.setDate(currentDate.getDate() - daysToSunday);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);
    const weekStartStr = weekStart.toISOString().slice(0, 19).replace("T", " ");
    const weekEndStr = weekEnd.toISOString().slice(0, 19).replace("T", " ");

    // Helper pour récupérer la dernière assignation
    const getLastAssignmentDone = () => sql<any>`(
      SELECT JSON_OBJECT(
        'userId', ma.user_id,
        'userFullName', u.full_name,
        'doneAt', ma.done_at
      )
      FROM mission_assignments ma
      LEFT JOIN users u ON ma.user_id = u.id
      WHERE ma.mission_id = missions.id
        AND ma.is_done = true
        AND ma.deleted_at IS NULL
      ORDER BY ma.done_at DESC
      LIMIT 1
    )`;
    
    const getLastAssignment = () => sql<any>`(
      SELECT JSON_OBJECT(
        'userId', ma.user_id,
        'userFullName', u.full_name,
        'doneAt', ma.done_at
      )
      FROM mission_assignments ma
      LEFT JOIN users u ON ma.user_id = u.id
      WHERE ma.mission_id = missions.id
        AND ma.deleted_at IS NULL
      ORDER BY ma.done_at DESC
      LIMIT 1
    )`;

    const [
      allTimeUsersStats,
      allTimeMissionsStats,
      allTimeDeletedMissionsStats,
      yearlyUsersStats,
      yearlyMissionsStats,
      inProgressMissionsList,
      completedMissionsList,
      cancelledMissionsList,
      closedMissionsList,
      urgentMissionsList,
      normalMissionsList,
      faibleMissionsList,
      availableYears,
      monthlyStatsData,
      currentWeekMissions,
      
    ] = await Promise.all([
      // ALL-TIME STATS - Users (only from this division)
      db
        .select({
          total: sql<number>`count(*)`,
          admin: sql<number>`sum(case when role = 'admin' then 1 else 0 end)`,
          employe: sql<number>`sum(case when role = 'employe' then 1 else 0 end)`,
          actifs: sql<number>`sum(case when deleted_at is null then 1 else 0 end)`,
        })
        .from(users)
        .where(
          and(
            isNull(users.deletedAt),
            eq(users.divisionId, divisionId),
          ),
        ),

      // ALL-TIME STATS - Missions (only from this division)
      db
        .select({
          total: sql<number>`count(*)`,
          enCours: sql<number>`sum(case when status = 'en_cours' then 1 else 0 end)`,
          terminee: sql<number>`sum(case when status = 'terminee' then 1 else 0 end)`,
          annulee: sql<number>`sum(case when status = 'annulee' then 1 else 0 end)`,
          cloturee: sql<number>`sum(case when status = 'cloturee' then 1 else 0 end)`,
        })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
          ),
        ),

      // ALL-TIME STATS - Deleted Missions (only from this division)
      db
        .select({
          total: sql<number>`count(*)`,
        })
        .from(missions)
        .where(
          and(
            sql`${missions.deletedAt} IS NOT NULL`,
            eq(missions.divisionId, divisionId),
          ),
        ),

      // YEARLY STATS - Users (only from this division)
      db
        .select({
          total: sql<number>`count(*)`,
          actifs: sql<number>`sum(case when deleted_at is null then 1 else 0 end)`,
        })
        .from(users)
        .where(
          and(
            isNull(users.deletedAt),
            eq(users.divisionId, divisionId),
            yearFilter
              ? sql`YEAR(${users.createdAt}) = ${yearFilter}`
              : sql`1=1`,
          ),
        ),

      // YEARLY STATS - Missions (only from this division)
      db
        .select({
          total: sql<number>`count(*)`,
          enCours: sql<number>`sum(case when status = 'en_cours' then 1 else 0 end)`,
          terminee: sql<number>`sum(case when status = 'terminee' then 1 else 0 end)`,
          annulee: sql<number>`sum(case when status = 'annulee' then 1 else 0 end)`,
          cloturee: sql<number>`sum(case when status = 'cloturee' then 1 else 0 end)`,
          urgent: sql<number>`sum(case when priority = 'urgent' then 1 else 0 end)`,
          normal: sql<number>`sum(case when priority = 'normal' then 1 else 0 end)`,
          faible: sql<number>`sum(case when priority = 'faible' then 1 else 0 end)`,
          overdue: sql<number>`sum(case when due_date is not null and due_date < ${nowStr} and status != 'terminee' and status != 'annulee' and status != 'cloturee' then 1 else 0 end)`,
        })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            getYearlyFilter(),
          ),
        ),

      // Missions EN COURS de la semaine (division scoped)
      db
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
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.status, "en_cours"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Missions TERMINÉES (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
          completedByName: sql<string>`(
            SELECT u.full_name 
            FROM mission_assignments ma 
            LEFT JOIN users u ON ma.user_id = u.id 
            WHERE ma.mission_id = missions.id 
            AND ma.is_done = true 
            AND ma.deleted_at IS NULL 
            ORDER BY ma.done_at DESC 
            LIMIT 1
          )`,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignmentDone(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.status, "terminee"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Missions ANNULÉES (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.status, "annulee"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Missions CLÔTURÉES (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
          completedByName: sql<string>`(
            SELECT u.full_name 
            FROM mission_assignments ma 
            LEFT JOIN users u ON ma.user_id = u.id 
            WHERE ma.mission_id = missions.id 
            AND ma.is_done = true 
            AND ma.deleted_at IS NULL 
            ORDER BY ma.done_at DESC 
            LIMIT 1
          )`,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignmentDone(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.status, "cloturee"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Missions URGENTES (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
          completedByName: sql<string>`CASE 
            WHEN missions.status IN ('terminee', 'cloturee') THEN (
              SELECT u.full_name 
              FROM mission_assignments ma 
              LEFT JOIN users u ON ma.user_id = u.id 
              WHERE ma.mission_id = missions.id 
              AND ma.is_done = true 
              AND ma.deleted_at IS NULL 
              ORDER BY ma.done_at DESC 
              LIMIT 1
            )
            ELSE NULL
          END`,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.priority, "urgent"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Missions NORMALES (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
          completedByName: sql<string>`CASE 
            WHEN missions.status IN ('terminee', 'cloturee') THEN (
              SELECT u.full_name 
              FROM mission_assignments ma 
              LEFT JOIN users u ON ma.user_id = u.id 
              WHERE ma.mission_id = missions.id 
              AND ma.is_done = true 
              AND ma.deleted_at IS NULL 
              ORDER BY ma.done_at DESC 
              LIMIT 1
            )
            ELSE NULL
          END`,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.priority, "normal"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Missions FAIBLES (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
          completedByName: sql<string>`CASE 
            WHEN missions.status IN ('terminee', 'cloturee') THEN (
              SELECT u.full_name 
              FROM mission_assignments ma 
              LEFT JOIN users u ON ma.user_id = u.id 
              WHERE ma.mission_id = missions.id 
              AND ma.is_done = true 
              AND ma.deleted_at IS NULL 
              ORDER BY ma.done_at DESC 
              LIMIT 1
            )
            ELSE NULL
          END`,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.priority, "faible"),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Available years (division scoped)
      db
        .select({
          year: sql<number>`DISTINCT YEAR(${missions.createdAt})`,
        })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
          ),
        ),

      // Monthly stats (division scoped)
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
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            getYearlyFilter(),
          ),
        )
        .groupBy(sql`MONTH(${missions.createdAt})`),

      // Toutes les missions de la semaine (division scoped)
      db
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
          completedAt: missions.completedAt,
          cloturedAt: missions.cloturedAt,
          solution: missions.solution,
          satisfaction: missions.satisfaction,
          satisfactionComment: missions.satisfactionComment,
          satisfiedAt: missions.satisfiedAt,
          deletedAt: missions.deletedAt,
          satisfiedByName: sql<string>`(SELECT full_name FROM users WHERE id = ${missions.satisfiedBy})`,
          completedByName: sql<string>`CASE 
            WHEN missions.status IN ('terminee', 'cloturee') THEN (
              SELECT u.full_name 
              FROM mission_assignments ma 
              LEFT JOIN users u ON ma.user_id = u.id 
              WHERE ma.mission_id = missions.id 
              AND ma.is_done = true 
              AND ma.deleted_at IS NULL 
              ORDER BY ma.done_at DESC 
              LIMIT 1
            )
            ELSE NULL
          END`,
          subMissionsCount: sql<number>`(
            SELECT COUNT(*) 
            FROM missions sub
            WHERE sub.parent_mission_id = missions.id 
            AND sub.deleted_at IS NULL
          )`,
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            sql`${missions.createdAt} >= ${weekStartStr}`,
            sql`${missions.createdAt} <= ${weekEndStr}`,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

     
    ]);

    // Calculer le taux de clôture
    const totalMissionsYearly = yearlyMissionsStats[0]?.total || 0;
    const closedMissionsYearly = yearlyMissionsStats[0]?.cloturee || 0;
    const closureRate =
      totalMissionsYearly > 0
        ? Math.round((closedMissionsYearly / totalMissionsYearly) * 100)
        : 0;

    // Traiter les stats mensuelles
    const monthlyStats = [];
    for (let i = 1; i <= 12; i++) {
      const monthData = monthlyStatsData.find((m) => m.month === i);
      monthlyStats.push({
        month: i,
        monthName: new Date(2000, i - 1, 1).toLocaleString("fr-FR", {
          month: "long",
        }),
        total: monthData?.total || 0,
        completed: monthData?.completed || 0,
        inProgress: monthData?.inProgress || 0,
        cancelled: monthData?.cancelled || 0,
        closed: monthData?.closed || 0,
      });
    }

    // Formater les années disponibles
    const years = availableYears
      .map((y) => y.year)
      .filter((y) => y !== null && !isNaN(y))
      .sort((a, b) => b - a);

    if (years.length === 0) {
      years.push(new Date().getFullYear());
    }

    // Statistiques annuelles
    const yearlyStats = [
      {
        title: "Utilisateurs",
        value: yearlyUsersStats[0]?.total || 0,
        icon: "Users",
        textColor: "text-blue-600",
        bgColor: "bg-blue-100",
      },
      {
        title: "Total Tickets",
        value: totalMissionsYearly,
        icon: "Ticket",
        textColor: "text-indigo-600",
        bgColor: "bg-indigo-100",
      },
      {
        title: "Taux clôture",
        value: closureRate,
        icon: "TrendingUp",
        textColor: "text-orange-600",
        bgColor: "bg-orange-100",
        subText: `sur ${totalMissionsYearly} tickets`,
      },
      {
        title: "Tickets clôturés",
        value: yearlyMissionsStats[0]?.cloturee || 0,
        icon: "Archive",
        textColor: "text-gray-600",
        bgColor: "bg-gray-100",
      },
      {
        title: "Tickets terminés",
        value: yearlyMissionsStats[0]?.terminee || 0,
        icon: "CheckCircle",
        textColor: "text-green-600",
        bgColor: "bg-green-100",
      },
      {
        title: "Tickets en cours",
        value: yearlyMissionsStats[0]?.enCours || 0,
        icon: "Clock",
        textColor: "text-yellow-600",
        bgColor: "bg-yellow-100",
      },
      {
        title: "Tickets annulés",
        value: yearlyMissionsStats[0]?.annulee || 0,
        icon: "XCircle",
        textColor: "text-red-600",
        bgColor: "bg-red-100",
      },
    ];

    // Statistiques globales
    const allTimeStats = [
      {
        title: "Total Utilisateurs",
        value: allTimeUsersStats[0]?.total || 0,
        icon: "Users",
        textColor: "text-blue-600",
        bgColor: "bg-blue-100",
      },
      {
        title: "Total Tickets",
        value: allTimeMissionsStats[0]?.total || 0,
        icon: "Ticket",
        textColor: "text-green-600",
        bgColor: "bg-green-100",
      },
      {
        title: "Tickets Supprimés",
        value: allTimeDeletedMissionsStats[0]?.total || 0,
        icon: "Trash2",
        textColor: "text-red-600",
        bgColor: "bg-red-100",
      },
    ];

    // Formater les dates pour l'affichage
    const formatDateForDisplay = (date: Date) => {
      return date.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    };

    return NextResponse.json({
      success: true,
      data: {
        stats: yearlyStats,
        allTimeStats: allTimeStats,
        inProgressMissions: inProgressMissionsList,
        completedMissions: completedMissionsList,
        cancelledMissions: cancelledMissionsList,
        closedMissions: closedMissionsList,
        urgentMissions: urgentMissionsList,
        normalMissions: normalMissionsList,
        faibleMissions: faibleMissionsList,
        monthlyStats,
        availableYears: years,
        selectedYear: yearFilter || years[0] || new Date().getFullYear(),
        currentWeekMissions: currentWeekMissions,
        weekRange: {
          start: formatDateForDisplay(weekStart),
          end: formatDateForDisplay(weekEnd),
        },
        
      },
    });
  } catch (error) {
    console.error("Error fetching admin dashboard stats:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des statistiques" },
      { status: 500 },
    );
  }
}
// app/api/employe/dashboard/home/route.ts
import { NextResponse } from "next/server";
import { db } from "@/drizzle/index";
import {
  users,
  divisions,
  missions,
  missionAssignments,
} from "@/drizzle/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { auth } from "@/auth";

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const selectedYear = searchParams.get("year");
    const userId = searchParams.get("userId");
    const divisionId = searchParams.get("divisionId");

    if (!userId || !divisionId) {
      return NextResponse.json(
        { error: "userId et divisionId requis" },
        { status: 400 },
      );
    }

    // Vérifier que l'employé appartient à cette division
    if (session.user.divisionId !== divisionId) {
      return NextResponse.json(
        { error: "Vous n'avez pas accès à cette division" },
        { status: 403 },
      );
    }

    // ✅ Récupérer les infos de la division
    const [divisionInfo] = await db
      .select({
        id: divisions.id,
        name: divisions.name,
        description: divisions.description,
      })
      .from(divisions)
      .where(eq(divisions.id, divisionId));

    const yearFilter =
      selectedYear && selectedYear !== "all" ? parseInt(selectedYear) : null;

    const getYearlyFilter = () => {
      if (yearFilter) {
        return sql`YEAR(${missions.createdAt}) = ${yearFilter}`;
      }
      return sql`1=1`;
    };

    // Dates de la semaine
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

    // Helper pour les assignations avec indication "assigné à moi"
    const getLastAssignment = () => sql<any>`(
      SELECT JSON_OBJECT(
        'userId', ma.user_id,
        'userFullName', u.full_name,
        'doneAt', ma.done_at,
        'isAssignedToMe', CASE WHEN ma.user_id = ${userId} THEN true ELSE false END
      )
      FROM mission_assignments ma
      LEFT JOIN users u ON ma.user_id = u.id
      WHERE ma.mission_id = missions.id
        AND ma.deleted_at IS NULL
      ORDER BY ma.done_at DESC
      LIMIT 1
    )`;

    // Sous-requête : missions assignées à cet employé
    const assignedMissionCondition = sql`${missions.id} IN (
      SELECT mission_id FROM mission_assignments 
      WHERE user_id = ${userId} AND deleted_at IS NULL
    )`;

    const [
      allTimeAssignedMissions,
      allTimeCompletedMissions,
      allTimeClosedMissions,
      yearlyAssignedMissions,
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
      // ALL-TIME - Total assigné
      db
        .select({ total: sql<number>`count(*)` })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            assignedMissionCondition,
          ),
        ),

      // ALL-TIME - Total complété (terminee)
      db
        .select({ total: sql<number>`count(*)` })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.status, "terminee"),
            assignedMissionCondition,
          ),
        ),

      // ✅ ALL-TIME - Total clôturé
      db
        .select({ total: sql<number>`count(*)` })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            eq(missions.status, "cloturee"),
            assignedMissionCondition,
          ),
        ),

      // YEARLY - Stats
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
            getYearlyFilter(),
            assignedMissionCondition,
          ),
        ),

      // EN COURS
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
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // TERMINÉES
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
          completedByName: sql<string>`(
            SELECT u.full_name FROM mission_assignments ma 
            LEFT JOIN users u ON ma.user_id = u.id 
            WHERE ma.mission_id = missions.id AND ma.is_done = true AND ma.deleted_at IS NULL 
            ORDER BY ma.done_at DESC LIMIT 1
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
            eq(missions.status, "terminee"),
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // ANNULÉES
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
          deletedAt: missions.deletedAt,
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
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // ✅ CLÔTURÉES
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
          completedByName: sql<string>`(
            SELECT u.full_name FROM mission_assignments ma 
            LEFT JOIN users u ON ma.user_id = u.id 
            WHERE ma.mission_id = missions.id AND ma.is_done = true AND ma.deleted_at IS NULL 
            ORDER BY ma.done_at DESC LIMIT 1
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
            eq(missions.status, "cloturee"),
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // URGENTES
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
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // NORMALES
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
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // FAIBLES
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
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

      // Available years
      db
        .select({ year: sql<number>`DISTINCT YEAR(${missions.createdAt})` })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            assignedMissionCondition,
          ),
        ),

      // Monthly stats
      db
        .select({
          month: sql<number>`MONTH(${missions.createdAt})`,
          total: sql<number>`count(*)`,
          completed: sql<number>`sum(case when status IN ('terminee', 'cloturee') then 1 else 0 end)`,
          inProgress: sql<number>`sum(case when status = 'en_cours' then 1 else 0 end)`,
        })
        .from(missions)
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            getYearlyFilter(),
            assignedMissionCondition,
          ),
        )
        .groupBy(sql`MONTH(${missions.createdAt})`),

      // Toutes les missions de la semaine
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
          lastAssignment: getLastAssignment(),
        })
        .from(missions)
        .leftJoin(users, eq(missions.createdBy, users.id))
        .leftJoin(divisions, eq(missions.divisionId, divisions.id))
        .where(
          and(
            isNull(missions.deletedAt),
            eq(missions.divisionId, divisionId),
            sql`${missions.id} IN (
  SELECT ma.mission_id FROM mission_assignments ma 
  WHERE ma.user_id = ${userId} 
  AND ma.deleted_at IS NULL 
  AND ma.assigned_at >= ${weekStartStr} 
  AND ma.assigned_at <= ${weekEndStr}
)`,
            assignedMissionCondition,
          ),
        )
        .orderBy(sql`${missions.updatedAt} DESC`),

    
    ]);

    // Monthly stats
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
        cancelled: 0,
        closed: 0,
      });
    }

    // Years
    const years = availableYears
      .map((y) => y.year)
      .filter((y) => y !== null && !isNaN(y))
      .sort((a, b) => b - a);

    if (years.length === 0) {
      years.push(new Date().getFullYear());
    }

    // ✅ Yearly stats avec Tickets clôturés
    const yearlyStats = [
      {
        title: "Mes tickets",
        value: yearlyAssignedMissions[0]?.total || 0,
        icon: "Ticket",
        textColor: "text-indigo-600",
        bgColor: "bg-indigo-100",
      },
      {
        title: "En cours",
        value: yearlyAssignedMissions[0]?.enCours || 0,
        icon: "Clock",
        textColor: "text-yellow-600",
        bgColor: "bg-yellow-100",
      },
      {
        title: "Terminés",
        value: yearlyAssignedMissions[0]?.terminee || 0,
        icon: "CheckCircle",
        textColor: "text-green-600",
        bgColor: "bg-green-100",
      },
      {
        title: "Clôturés",
        value: yearlyAssignedMissions[0]?.cloturee || 0,
        icon: "Archive",
        textColor: "text-gray-600",
        bgColor: "bg-gray-100",
      },
    ];

    // ✅ All time stats avec Tickets clôturés
    const allTimeStats = [
      {
        title: "Total Assignés",
        value: allTimeAssignedMissions[0]?.total || 0,
        icon: "Ticket",
        textColor: "text-blue-600",
        bgColor: "bg-blue-100",
      },
      {
        title: "Terminés",
        value: allTimeCompletedMissions[0]?.total || 0,
        icon: "CheckCircle",
        textColor: "text-green-600",
        bgColor: "bg-green-100",
      },
      {
        title: "Clôturés",
        value: allTimeClosedMissions[0]?.total || 0,
        icon: "Archive",
        textColor: "text-gray-600",
        bgColor: "bg-gray-100",
      },
    ];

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
        allTimeStats,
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
        currentWeekMissions,
        weekRange: {
          start: formatDateForDisplay(weekStart),
          end: formatDateForDisplay(weekEnd),
        },
       
        division: divisionInfo || null,
      },
    });
  } catch (error) {
    console.error("Error fetching employe dashboard:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des données" },
      { status: 500 },
    );
  }
}

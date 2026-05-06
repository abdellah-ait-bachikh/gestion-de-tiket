"use client";

import { useEffect } from "react";
import { toast, Alert, Button } from "@heroui/react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchDashboardData,
  setSelectedYear,
  updateMissionInState,
  updateStats,
  updateLogs,
  setLastUpdated,
  updateMissionStatusThunk,
  updateLocalStatsAfterStatusChange,
  clearFetchError,
  removeMissionFromState,
  updateMissionDeletedAt,
  updateLocalStatsAfterDelete,
  restoreMissionInState,
  restoreMissionThunk,
} from "@/store/slices/dashboard/dashboardSlice";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import AllTimeStatsSection from "@/components/dashboard/AllTimeStatsSection";
import WeeklyMissionsSection from "@/components/dashboard/WeeklyMissionsSection";
import RecentActivitiesSection from "@/components/dashboard/RecentActivitiesSection";
import AnnualStatsSection from "@/components/dashboard/AnnualStatsSection";
import MonthlyChartSection from "@/components/dashboard/MonthlyChartSection";
import TrendChart from "@/components/dashboard/TrendChart";
import { useSocket } from "@/hooks/useSocket";
import { useToastWebSocket } from "@/hooks/useToastWebSocket";
import type { Mission } from "@/types/dashboard";
import { Division, MissionStatus, UserRole } from "@/drizzle/db/schema";

const SuperAdminDashboard = ({
  user,
}: {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    fullName: string;
    divisionId: string | null;
    division?: Division | null;
    createdAt: string;
    updatedAt: string;
    lastLoginAt: string | null;
  };
}) => {
  const dispatch = useAppDispatch();
  const {
    data,
    loading,
    selectedYear,
    updatingMissionId,
    lastUpdated,
    fetchError,
  } = useAppSelector((state) => state.dashboard);
  const { isConnected, on, off, joinRoom } = useSocket({
    userId: user.id,
    userRole: user.role,
  });

  useToastWebSocket(user.id, user.role);

  // Fetch initial data
  useEffect(() => {
    dispatch(fetchDashboardData(selectedYear));
  }, [dispatch, selectedYear]);

  // WebSocket listeners
  useEffect(() => {
    if (!isConnected) {
      console.log("🔌 Socket non connecté");
      return;
    }

    console.log("🔌 Socket connecté, configuration des listeners...");

    joinRoom("super-admin-room");
    joinRoom(`user-${user.id}`);

    const handleStatusChange = (data: any) => {
      console.log("📡 Mise à jour temps réel REÇUE:", data);
      dispatch(
        updateMissionInState({
          mission: data.mission,
          oldStatus: data.oldStatus,
          newStatus: data.newStatus,
        }),
      );
      dispatch(
        updateLocalStatsAfterStatusChange({
          oldStatus: data.oldStatus,
          newStatus: data.newStatus,
          mission: data.mission,
        }),
      );
      dispatch(setLastUpdated(new Date().toISOString()));

      if (data.updatedBy?.id !== user.id) {
        const statusMessages: Record<string, string> = {
          terminee: "a été terminée",
          cloturee: "a été clôturée",
          annulee: "a été annulée",
          en_cours: "a été remise en cours",
        };
        toast.info(
          `Mission "${data.mission?.title}" ${statusMessages[data.newStatus] || "a été mise à jour"}`,
          {
            description: `Par : ${data.updatedBy?.fullName || "un administrateur"}`,
            timeout: 5000,
          },
        );
      }
    };

    const handleStatsUpdate = (data: any) => {
      console.log("📊 Stats mises à jour via WebSocket", data);
      dispatch(updateStats(data));
      dispatch(setLastUpdated(new Date().toISOString()));
    };

    const handleLogsUpdate = (data: any) => {
      console.log("📝 Logs mis à jour via WebSocket", data);
      dispatch(updateLogs(data.recentLogs));
      dispatch(setLastUpdated(new Date().toISOString()));
    };
   // Dans SuperAdminDashboard.tsx - Modifier le handler handleMissionDeleted

const handleMissionDeleted = (data: any) => {
  console.log("🗑️ Mission supprimée en temps réel:", data);

  // 1. Mettre à jour la mission dans l'état (ajouter deletedAt)
  dispatch(
    updateMissionDeletedAt({
      missionId: data.missionId,
      deletedAt: data.deletedAt,
    }),
  );

  // 2. Mettre à jour les stats localement (sans appel API)
  dispatch(
    updateLocalStatsAfterDelete({
      missionId: data.missionId,
      missionStatus: data.missionStatus,
    }),
  );

  dispatch(setLastUpdated(new Date().toISOString()));

  // Toast pour les autres utilisateurs
  if (data.deletedBy?.id !== user.id) {
    toast.info(`Mission "${data.missionTitle}" a été supprimée`, {
      description: `Par : ${data.deletedBy?.fullName || "un administrateur"}`,
      timeout: 5000,
    });
  }
};
const handleMissionRestored = (data: any) => {
  console.log("🔄 Mission restaurée en temps réel:", data);
  
  dispatch(restoreMissionInState(data.mission));
  dispatch(setLastUpdated(new Date().toISOString()));

  if (data.restoredBy?.id !== user.id) {
    toast.success(`Mission "${data.mission?.title}" a été restaurée`, {
      description: `Par : ${data.restoredBy?.fullName || "un administrateur"}`,
      timeout: 5000,
    });
  }
};

    on("mission-status-changed", handleStatusChange);
    on("stats-updated", handleStatsUpdate);
    on("logs-updated", handleLogsUpdate);
    on("mission-deleted", handleMissionDeleted);
on("mission-restored", handleMissionRestored);

    return () => {
      console.log("🔌 Nettoyage des listeners");
      off("mission-status-changed", handleStatusChange);
      off("stats-updated", handleStatsUpdate);
      off("logs-updated", handleLogsUpdate);

      off("mission-deleted", handleMissionDeleted);
      off("mission-restored", handleMissionRestored);

    };
  }, [isConnected, on, off, joinRoom, dispatch, user.id]);

  const handleYearChange = (value: string) => {
    dispatch(setSelectedYear(parseInt(value)));
  };

  // Dans SuperAdminDashboard
  const handleStatusChange = async (
    mission: Mission,
    newStatus: MissionStatus,
  ) => {
    const result = await dispatch(
      updateMissionStatusThunk({ mission, newStatus, selectedYear }),
    );

    if (updateMissionStatusThunk.rejected.match(result)) {
      toast.danger(result.payload as string, {
        description: "Le changement de statut n'a pas pu être effectué",
        timeout: 5000,
      });
    }
  };

  const handleRetry = () => {
    dispatch(clearFetchError());
    dispatch(fetchDashboardData(selectedYear));
  };
const handleRestore = async (mission: Mission) => {
  const result = await dispatch(restoreMissionThunk({ missionId: mission.id }));
  
  if (restoreMissionThunk.fulfilled.match(result)) {
    // Le reducer restoreMissionInState s'en occupe déjà via le extraReducer
    // Mais on peut ajouter un toast de succès
    toast.success(`Mission "${mission.title}" restaurée avec succès`);
  } else {
    toast.danger("Erreur lors de la restauration", {
      description: result.payload as string,
    });
  }
};
  const safeData = {
    ...data,
    allTimeStats: data?.allTimeStats || [],
    stats: data?.stats || [],
    inProgressMissions: data?.inProgressMissions || [],
    completedMissions: data?.completedMissions || [],
    cancelledMissions: data?.cancelledMissions || [],
    closedMissions: data?.closedMissions || [],
    urgentMissions: data?.urgentMissions || [],
    normalMissions: data?.normalMissions || [],
    faibleMissions: data?.faibleMissions || [],
    currentWeekMissions: data?.currentWeekMissions || [],
    recentLogs: data?.recentLogs || [],
    monthlyStats: data?.monthlyStats || [],
    availableYears: data?.availableYears || [new Date().getFullYear()],
  };

  // Afficher l'Alert en cas d'erreur de connexion
  if (fetchError) {
    return (
      <div className="p-4 md:p-8 flex items-center justify-center min-h-[400px]">
        <Alert status="danger" className="max-w-md">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Impossible de se connecter au serveur</Alert.Title>
            <Alert.Description>
              Nous rencontrons des problèmes de connexion. Veuillez essayer les
              solutions suivantes :
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                <li>Vérifiez votre connexion internet</li>
                <li>Rafraîchissez la page</li>
                <li>Videz le cache de votre navigateur</li>
              </ul>
            </Alert.Description>
            <Button
              className="mt-2 sm:hidden"
              size="sm"
              variant="danger"
              onPress={handleRetry}
            >
              Réessayer
            </Button>
          </Alert.Content>
          <Button
            className="hidden sm:block"
            size="sm"
            variant="danger"
            onPress={handleRetry}
          >
            Réessayer
          </Button>
        </Alert>
      </div>
    );
  }

  if (loading && !data?.currentWeekMissions?.length) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="p-4 md:p-8">
      <div className="mb-4 flex justify-end">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
          />
          <span>{isConnected ? "Temps réel actif" : "Reconnexion..."}</span>
          <span className="mx-1">•</span>
          <span>
            Dernière MAJ:{" "}
            {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : "---"}
          </span>
        </div>
      </div>

      <div className="mb-6 md:mb-8">
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100">
          Tableau de bord Admin
        </h1>
        <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
          Bienvenue, {user.fullName || user.email}!
        </p>
      </div>

      <AllTimeStatsSection allTimeStats={safeData.allTimeStats} />

      <WeeklyMissionsSection
        currentWeekMissions={safeData.currentWeekMissions}
        weekRange={safeData.weekRange || { start: "", end: "" }}
        inProgressMissions={safeData.inProgressMissions}
        completedMissions={safeData.completedMissions}
        cancelledMissions={safeData.cancelledMissions}
        closedMissions={safeData.closedMissions}
        urgentMissions={safeData.urgentMissions}
        normalMissions={safeData.normalMissions}
        faibleMissions={safeData.faibleMissions}
        updatingMissionId={updatingMissionId}
        onStatusChange={handleStatusChange}
        selectedYear={selectedYear}
          onRestore={handleRestore} userRole="super_admin"

      />

      <RecentActivitiesSection recentLogs={safeData.recentLogs} />

      <AnnualStatsSection
        stats={safeData.stats}
        selectedYear={selectedYear}
        availableYears={safeData.availableYears}
        onYearChange={handleYearChange}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <MonthlyChartSection
          monthlyStats={safeData.monthlyStats}
          selectedYear={selectedYear}
        />
        <TrendChart
          monthlyStats={safeData.monthlyStats}
          selectedYear={selectedYear}
        />
      </div>
    </div>
  );
};

export default SuperAdminDashboard;

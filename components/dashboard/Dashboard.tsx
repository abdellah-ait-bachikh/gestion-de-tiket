"use client";

import { useEffect, useRef } from "react";
import { toast, Alert, Button } from "@heroui/react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchDashboardData,
  setSelectedYear,
  setRole,
  updateMissionInState,
  updateStats,
  setLastUpdated,
  updateMissionStatusThunk,
  updateLocalStatsAfterStatusChange,
  clearFetchError,
  updateMissionDeletedAt,
  updateLocalStatsAfterDelete,
  restoreMissionInState,
  restoreMissionThunk,
  deleteMissionThunk,
  removeMissionFromState,
  updateLocalStatsAfterRestore,
} from "@/store/slices/dashboardSlice";
import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import AllTimeStatsSection from "@/components/dashboard/AllTimeStatsSection";
import WeeklyMissionsSection from "@/components/dashboard/WeeklyMissionsSection";
import AnnualStatsSection from "@/components/dashboard/AnnualStatsSection";
import MonthlyChartSection from "@/components/dashboard/MonthlyChartSection";
import TrendChart from "@/components/dashboard/TrendChart";
import { useSocket } from "@/hooks/useSocket";
import { useToastWebSocket } from "@/hooks/useToastWebSocket";
import type { Mission } from "@/types/dashboard";
import { Division, MissionStatus, UserRole } from "@/drizzle/db/schema";
import { Building2 } from "lucide-react";

interface DashboardProps {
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
}

const Dashboard = ({ user }: DashboardProps) => {
  const dispatch = useAppDispatch();
  const {
    data,
    loading,
    selectedYear,
    updatingMissionId,
    lastUpdated,
    fetchError,
    role,
  } = useAppSelector((state) => state.dashboard);
  const { isConnected, on, off, joinRoom } = useSocket({
    userId: user.id,
    userRole: user.role,
  });

  useToastWebSocket(user.id, user.role);

  // Ref pour dédoublonner les événements
  const processedEvents = useRef<Map<string, number>>(new Map());

  const isEventProcessed = (eventKey: string): boolean => {
    const now = Date.now();
    const lastProcessed = processedEvents.current.get(eventKey);
    
    if (lastProcessed && (now - lastProcessed) < 500) {
      console.log(`⏭️ Événement déjà traité: ${eventKey}`);
      return true;
    }
    
    processedEvents.current.set(eventKey, now);
    setTimeout(() => {
      if (processedEvents.current.get(eventKey) === now) {
        processedEvents.current.delete(eventKey);
      }
    }, 500);
    
    return false;
  };

  // Set role on mount
  useEffect(() => {
    dispatch(setRole(user.role));
  }, [dispatch, user.role]);

  // Fetch initial data
  useEffect(() => {
    const params: any = { year: selectedYear, role: user.role };
    if (user.role === "admin" && user.divisionId) {
      params.divisionId = user.divisionId;
    } else if (user.role === "employe") {
      params.userId = user.id;
      params.divisionId = user.divisionId || "";
    }
    dispatch(fetchDashboardData(params));
  }, [dispatch, selectedYear, user.role, user.id, user.divisionId]);

  // WebSocket listeners
  useEffect(() => {
    if (!isConnected) {
      console.log("🔌 Socket non connecté");
      return;
    }

    console.log("🔌 Socket connecté, configuration des listeners...");

    // Rejoindre les rooms selon le rôle
    if (user.role === "super_admin") {
      joinRoom("super-admin-room");
    } else if (user.role === "admin") {
      joinRoom("admin-room");
      if (user.divisionId) {
        joinRoom(`division-${user.divisionId}`);
      }
    } else if (user.role === "employe") {
      if (user.divisionId) {
        joinRoom(`division-${user.divisionId}`);
      }
    }
    joinRoom(`user-${user.id}`);

    const handleStatusChange = (data: any) => {
      const eventKey = `status-${data.mission?.id}-${data.newStatus}-${data.updatedAt}`;
      if (isEventProcessed(eventKey)) return;
      
      let shouldUpdate = false;
      
      if (user.role === "super_admin") {
        shouldUpdate = true;
      } else if (user.role === "admin") {
        shouldUpdate = data.mission?.divisionId === user.divisionId;
      } else if (user.role === "employe") {
        const isAssignedToMe = data.mission?.lastAssignment?.userId === user.id;
        const isCreatedByMe = data.mission?.createdBy === user.id;
        shouldUpdate = isAssignedToMe || isCreatedByMe;
      }

      if (shouldUpdate) {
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
      }
    };

    const handleStatsUpdate = (data: any) => {
      const statsHash = JSON.stringify({
        totalTickets: data.stats?.find((s: any) => s.title === "Total Tickets")?.value,
        closedTickets: data.stats?.find((s: any) => s.title === "Tickets clôturés")?.value,
        deletedTickets: data.allTimeStats?.find((s: any) => s.title === "Tickets Supprimés")?.value,
        monthlyStats: data.monthlyStats?.map((m: any) => `${m.month}:${m.total}`).join(","),
      });
      
      const eventKey = `stats-${statsHash}`;
      if (isEventProcessed(eventKey)) return;
      
      console.log("📊 Stats mises à jour via WebSocket", data);
      dispatch(updateStats(data));
      dispatch(setLastUpdated(new Date().toISOString()));
    };

    const handleMissionDeleted = (data: any) => {
      const eventKey = `delete-${data.missionId}-${data.deletedAt}`;
      if (isEventProcessed(eventKey)) return;
      
      console.log("🗑️ Mission supprimée en temps réel:", data);
      
      let shouldUpdate = false;
      let shouldUpdateStats = false;
      
      if (user.role === "super_admin") {
        shouldUpdate = true;
        dispatch(
          updateMissionDeletedAt({
            missionId: data.missionId,
            deletedAt: data.deletedAt,
          })
        );
        shouldUpdateStats = false;
      } else if (user.role === "admin") {
        if (data.divisionId === user.divisionId) {
          shouldUpdate = true;
          dispatch(removeMissionFromState(data.missionId));
          
          if (data.missionStatus && data.deletedBy?.id !== user.id) {
            shouldUpdateStats = true;
          }
        }
      } else if (user.role === "employe") {
        if (data.divisionId === user.divisionId) {
          shouldUpdate = true;
          dispatch(removeMissionFromState(data.missionId));
          
          if (data.missionStatus && data.deletedBy?.id !== user.id) {
            shouldUpdateStats = true;
          }
        }
      }
      
      if (shouldUpdateStats) {
        dispatch(
          updateLocalStatsAfterDelete({
            missionId: data.missionId,
            missionStatus: data.missionStatus,
          })
        );
      }
      
      if (shouldUpdate) {
        dispatch(setLastUpdated(new Date().toISOString()));

        if (data.deletedBy?.id !== user.id) {
          toast.info(`Mission "${data.missionTitle}" a été supprimée`, {
            description: `Par : ${data.deletedBy?.fullName || "un administrateur"}`,
            timeout: 5000,
          });
        }
      }
    };

    const handleMissionRestored = (data: any) => {
      const eventKey = `restore-${data.mission?.id}-${data.restoredAt}`;
      if (isEventProcessed(eventKey)) return;
      
      console.log("🔄 Mission restaurée en temps réel:", data);
      
      let shouldUpdate = false;
      if (user.role === "super_admin") {
        shouldUpdate = true;
      } else if (user.role === "admin") {
        shouldUpdate = data.mission?.divisionId === user.divisionId;
      } else if (user.role === "employe") {
        shouldUpdate = data.mission?.divisionId === user.divisionId;
      }

      if (shouldUpdate) {
        dispatch(restoreMissionInState(data.mission));
        dispatch(
          updateLocalStatsAfterRestore({
            mission: data.mission,
          })
        );
        dispatch(setLastUpdated(new Date().toISOString()));

        if (data.restoredBy?.id !== user.id) {
          toast.success(`Mission "${data.mission?.title}" a été restaurée`, {
            description: `Par : ${data.restoredBy?.fullName || "un administrateur"}`,
            timeout: 5000,
          });
        }
      }
    };

    on("mission-status-changed", handleStatusChange);
    on("stats-updated", handleStatsUpdate);
    on("mission-deleted", handleMissionDeleted);
    on("mission-restored", handleMissionRestored);

    return () => {
      console.log("🔌 Nettoyage des listeners");
      off("mission-status-changed", handleStatusChange);
      off("stats-updated", handleStatsUpdate);
      off("mission-deleted", handleMissionDeleted);
      off("mission-restored", handleMissionRestored);
    };
  }, [isConnected, on, off, joinRoom, dispatch, user.id, user.role, user.divisionId]);

  const handleYearChange = (value: string) => {
    dispatch(setSelectedYear(parseInt(value)));
  };

  const handleStatusChange = async (mission: Mission, newStatus: MissionStatus) => {
    const params: any = {
      mission,
      newStatus,
      selectedYear,
      role: user.role,
    };
    
    if (user.role === "admin" && user.divisionId) {
      params.divisionId = user.divisionId;
    } else if (user.role === "employe") {
      params.userId = user.id;
      params.divisionId = user.divisionId || "";
    }
    
    const result = await dispatch(updateMissionStatusThunk(params));

    if (updateMissionStatusThunk.rejected.match(result)) {
      toast.danger(result.payload as string, {
        description: "Le changement de statut n'a pas pu être effectué",
        timeout: 5000,
      });
    }
  };

  const handleDelete = async (missionId: string) => {
    if (user.role === "employe") {
      toast.danger("Action non autorisée");
      return;
    }
    
    const params: any = {
      missionId,
      selectedYear,
      role: user.role,
    };
    
    if (user.role === "admin" && user.divisionId) {
      params.divisionId = user.divisionId;
    }
    
    const result = await dispatch(deleteMissionThunk(params));
    
    if (deleteMissionThunk.rejected.match(result)) {
      toast.danger(result.payload as string, {
        description: "La suppression n'a pas pu être effectuée",
        timeout: 5000,
      });
    }
  };

  const handleRestore = async (mission: Mission) => {
    if (user.role !== "super_admin") {
      toast.danger("Action non autorisée");
      return;
    }
    
    const result = await dispatch(restoreMissionThunk({ 
      missionId: mission.id,
      role: user.role 
    }));
    
    if (restoreMissionThunk.fulfilled.match(result)) {
      toast.success(`Mission "${mission.title}" restaurée avec succès`);
    } else {
      toast.danger("Erreur lors de la restauration", {
        description: result.payload as string,
      });
    }
  };

  const handleRetry = () => {
    dispatch(clearFetchError());
    const params: any = { year: selectedYear, role: user.role };
    if (user.role === "admin" && user.divisionId) {
      params.divisionId = user.divisionId;
    } else if (user.role === "employe") {
      params.userId = user.id;
      params.divisionId = user.divisionId || "";
    }
    dispatch(fetchDashboardData(params));
  };

  const getDashboardTitle = () => {
    switch (user.role) {
      case "super_admin":
        return "Tableau de bord Super Admin";
      case "admin":
        return `Tableau de bord Admin - ${user.division?.name || "Division"}`;
      case "employe":
        return "Mon tableau de bord";
      default:
        return "Tableau de bord";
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
    monthlyStats: data?.monthlyStats || [],
    availableYears: data?.availableYears || [new Date().getFullYear()],
  };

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
          {getDashboardTitle()}
        </h1>
        <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 mt-1">
          Bienvenue, {user.fullName || user.email}!
        </p>
        {user.role === "employe" && user.division && (
          <div className="flex items-center gap-2 mt-2">
            <Building2 className="w-4 h-4 text-purple-500" />
            <p className="text-sm text-purple-600 dark:text-purple-400">
              Division : <span className="font-medium">{user.division.name}</span>
            </p>
            {user.division.description && (
              <span className="text-xs text-gray-400">- {user.division.description}</span>
            )}
          </div>
        )}
        {user.role === "employe" && (
          <div className="flex items-center gap-2 mt-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Vous voyez uniquement les missions qui vous sont assignées
            </p>
          </div>
        )}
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
        onDelete={user.role !== "employe" ? handleDelete : undefined}
        onRestore={user.role === "super_admin" ? handleRestore : undefined}
        selectedYear={selectedYear}
        userRole={user.role}
      />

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

export default Dashboard;
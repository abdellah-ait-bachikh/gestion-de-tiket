// store/slices/dashboardSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { DashboardData, Mission, MonthlyStat } from "@/types/dashboard";

// ==================== TYPES ====================

export type UserRole = "super_admin" | "admin" | "employe";

interface DashboardState {
  data: DashboardData;
  loading: boolean;
  selectedYear: number;
  lastUpdated: string | null;
  updatingMissionId: string | null;
  fetchError: string | null;
  role: UserRole;
}

interface FetchDashboardParams {
  year: number;
  role: UserRole;
  userId?: string;
  divisionId?: string;
}

interface UpdateMissionPayload {
  mission: Mission;
  oldStatus: string;
  newStatus: string;
}

interface UpdateStatsPayload {
  stats: DashboardData["stats"];
  allTimeStats: DashboardData["allTimeStats"];
  monthlyStats: DashboardData["monthlyStats"];
}

interface UpdateMissionStatusArgs {
  mission: Mission;
  newStatus: string;
  selectedYear: number;
  role: UserRole;
  userId?: string;
  divisionId?: string | null;
}

interface UpdateMissionStatusResponse {
  mission: Mission;
  oldStatus: string;
  newStatus: string;
}

interface DeleteMissionArgs {
  missionId: string;
  selectedYear: number;
  role: UserRole;
  divisionId?: string | null;
}

interface RestoreMissionArgs {
  missionId: string;
  role: UserRole;
}

// ==================== INITIAL STATE ====================

const defaultDashboardData: DashboardData = {
  stats: [],
  allTimeStats: [],
  inProgressMissions: [],
  completedMissions: [],
  cancelledMissions: [],
  closedMissions: [],
  urgentMissions: [],
  normalMissions: [],
  faibleMissions: [],
  monthlyStats: [],
  availableYears: [new Date().getFullYear()],
  currentWeekMissions: [],
  weekRange: { start: "", end: "" },
  selectedYear: new Date().getFullYear(),
};

const initialState: DashboardState = {
  data: defaultDashboardData,
  loading: true,
  selectedYear: new Date().getFullYear(),
  lastUpdated: null,
  updatingMissionId: null,
  fetchError: null,
  role: "super_admin",
};

// ==================== ASYNC THUNKS ====================

// Fetch dashboard data selon le rôle
export const fetchDashboardData = createAsyncThunk<
  DashboardData,
  FetchDashboardParams,
  { rejectValue: string }
>(
  "dashboard/fetchData",
  async ({ year, role, userId, divisionId }, { rejectWithValue }) => {
    try {
      let url = "";
      switch (role) {
        case "super_admin":
          url = `/api/super-admin/dashboard/home?year=${year}`;
          break;
        case "admin":
          url = `/api/admin/dashboard/home?year=${year}&divisionId=${divisionId}`;
          break;
        case "employe":
          url = `/api/employe/dashboard/home?year=${year}&userId=${userId}&divisionId=${divisionId}`;
          break;
      }
      
      const response = await fetch(url);
      const result = await response.json();
      if (!result.success) {
        return rejectWithValue(result.error || "Erreur lors du chargement");
      }
      return result.data as DashboardData;
    } catch (error) {
      return rejectWithValue("Impossible de se connecter au serveur");
    }
  },
);

// Update mission status selon le rôle
export const updateMissionStatusThunk = createAsyncThunk<
  UpdateMissionStatusResponse,
  UpdateMissionStatusArgs,
  { rejectValue: string }
>(
  "dashboard/updateMissionStatus",
  async ({ mission, newStatus, selectedYear, role, userId, divisionId }, { rejectWithValue }) => {
    try {
      let url = "";
      let body: any = { newStatus, selectedYear };
      
      switch (role) {
        case "super_admin":
          url = `/api/super-admin/missions/${mission.id}/status`;
          break;
        case "admin":
          url = `/api/admin/missions/${mission.id}/status`;
          body.divisionId = divisionId;
          break;
        case "employe":
          url = `/api/employe/missions/${mission.id}/status`;
          body.userId = userId;
          body.divisionId = divisionId;
          break;
      }
      
      const response = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!result.success) {
        return rejectWithValue(
          result.error || result.message || "Erreur lors de la mise à jour",
        );
      }
      return {
        mission: result.data.mission as Mission,
        oldStatus: mission.status,
        newStatus: result.data.newStatus,
      };
    } catch (error) {
      return rejectWithValue("Une erreur réseau est survenue");
    }
  },
);

// Delete mission selon le rôle
export const deleteMissionThunk = createAsyncThunk<
  { missionId: string; deletedAt: string },
  DeleteMissionArgs,
  { rejectValue: string }
>(
  "dashboard/deleteMission",
  async ({ missionId, selectedYear, role, divisionId }, { rejectWithValue }) => {
    try {
      let url = "";
      let body: any = { selectedYear };
      
      switch (role) {
        case "super_admin":
          url = `/api/super-admin/missions/${missionId}/delete`;
          break;
        case "admin":
          url = `/api/admin/missions/${missionId}/delete`;
          body.divisionId = divisionId;
          break;
        case "employe":
          // Les employés ne peuvent pas supprimer
          return rejectWithValue("Action non autorisée");
      }
      
      const response = await fetch(url, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!result.success) {
        return rejectWithValue(
          result.error || result.message || "Erreur lors de la suppression",
        );
      }
      return {
        missionId,
        deletedAt: result.data?.deletedAt || new Date().toISOString(),
      };
    } catch (error) {
      return rejectWithValue("Une erreur réseau est survenue");
    }
  },
);

// Restore mission (uniquement pour super_admin)
export const restoreMissionThunk = createAsyncThunk<
  { mission: Mission },
  RestoreMissionArgs,
  { rejectValue: string }
>(
  "dashboard/restoreMission",
  async ({ missionId, role }, { rejectWithValue }) => {
    try {
      if (role !== "super_admin") {
        return rejectWithValue("Action non autorisée");
      }
      
      const response = await fetch(
        `/api/super-admin/missions/${missionId}/restore`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        },
      );
      const result = await response.json();
      if (!result.success) {
        return rejectWithValue(
          result.error || result.message || "Erreur lors de la restauration",
        );
      }
      return {
        mission: result.data.mission as Mission,
      };
    } catch (error) {
      return rejectWithValue("Une erreur réseau est survenue");
    }
  },
);

// ==================== SLICE ====================

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setRole: (state, action: PayloadAction<UserRole>) => {
      state.role = action.payload;
    },
    setSelectedYear: (state, action: PayloadAction<number>) => {
      state.selectedYear = action.payload;
    },
    setUpdatingMissionId: (state, action: PayloadAction<string | null>) => {
      state.updatingMissionId = action.payload;
    },
    updateMissionInState: (
      state,
      action: PayloadAction<UpdateMissionPayload>,
    ) => {
      const { mission, newStatus } = action.payload;
      const missionId = mission.id;

      const filterMission = (list: Mission[] = []) =>
        list.filter((m) => m.id !== missionId);

      const addMissionToTop = (list: Mission[]) => [mission, ...list];

      // Filtrer de toutes les listes
      state.data.inProgressMissions = filterMission(
        state.data.inProgressMissions,
      );
      state.data.completedMissions = filterMission(
        state.data.completedMissions,
      );
      state.data.cancelledMissions = filterMission(
        state.data.cancelledMissions,
      );
      state.data.closedMissions = filterMission(state.data.closedMissions);
      state.data.urgentMissions = filterMission(state.data.urgentMissions);
      state.data.normalMissions = filterMission(state.data.normalMissions);
      state.data.faibleMissions = filterMission(state.data.faibleMissions);
      state.data.currentWeekMissions = filterMission(
        state.data.currentWeekMissions,
      );

      // Ajouter selon le nouveau statut
      switch (newStatus) {
        case "en_cours":
          state.data.inProgressMissions = addMissionToTop(
            state.data.inProgressMissions,
          );
          break;
        case "terminee":
          state.data.completedMissions = addMissionToTop(
            state.data.completedMissions,
          );
          break;
        case "annulee":
          state.data.cancelledMissions = addMissionToTop(
            state.data.cancelledMissions,
          );
          break;
        case "cloturee":
          state.data.closedMissions = addMissionToTop(
            state.data.closedMissions,
          );
          break;
      }

      // Ajouter selon la priorité
      switch (mission.priority) {
        case "urgent":
          state.data.urgentMissions = addMissionToTop(
            state.data.urgentMissions,
          );
          break;
        case "normal":
          state.data.normalMissions = addMissionToTop(
            state.data.normalMissions,
          );
          break;
        case "faible":
          state.data.faibleMissions = addMissionToTop(
            state.data.faibleMissions,
          );
          break;
        default:
          state.data.normalMissions = addMissionToTop(
            state.data.normalMissions,
          );
      }

      state.data.currentWeekMissions = addMissionToTop(
        state.data.currentWeekMissions,
      );
    },
    updateStats: (state, action: PayloadAction<UpdateStatsPayload>) => {
      state.data.stats = action.payload.stats;
      state.data.allTimeStats = action.payload.allTimeStats;
      state.data.monthlyStats = action.payload.monthlyStats;
    },
    setLastUpdated: (state, action: PayloadAction<string>) => {
      state.lastUpdated = action.payload;
    },
    removeMissionFromState: (state, action: PayloadAction<string>) => {
      const missionId = action.payload;
      const filterMission = (list: Mission[] = []) =>
        list.filter((m) => m.id !== missionId);

      state.data.inProgressMissions = filterMission(
        state.data.inProgressMissions,
      );
      state.data.completedMissions = filterMission(
        state.data.completedMissions,
      );
      state.data.cancelledMissions = filterMission(
        state.data.cancelledMissions,
      );
      state.data.closedMissions = filterMission(state.data.closedMissions);
      state.data.urgentMissions = filterMission(state.data.urgentMissions);
      state.data.normalMissions = filterMission(state.data.normalMissions);
      state.data.faibleMissions = filterMission(state.data.faibleMissions);
      state.data.currentWeekMissions = filterMission(
        state.data.currentWeekMissions,
      );
    },
    addMissionToState: (state, action: PayloadAction<Mission>) => {
      const mission = action.payload;
      state.data.currentWeekMissions = [
        mission,
        ...state.data.currentWeekMissions,
      ];

      switch (mission.status) {
        case "en_cours":
          state.data.inProgressMissions = [
            mission,
            ...state.data.inProgressMissions,
          ];
          break;
        case "terminee":
          state.data.completedMissions = [
            mission,
            ...state.data.completedMissions,
          ];
          break;
        case "annulee":
          state.data.cancelledMissions = [
            mission,
            ...state.data.cancelledMissions,
          ];
          break;
        case "cloturee":
          state.data.closedMissions = [mission, ...state.data.closedMissions];
          break;
      }

      switch (mission.priority) {
        case "urgent":
          state.data.urgentMissions = [mission, ...state.data.urgentMissions];
          break;
        case "normal":
          state.data.normalMissions = [mission, ...state.data.normalMissions];
          break;
        case "faible":
          state.data.faibleMissions = [mission, ...state.data.faibleMissions];
          break;
      }
    },
    updateMissionDeletedAt: (
      state,
      action: PayloadAction<{ missionId: string; deletedAt: string }>,
    ) => {
      const { missionId, deletedAt } = action.payload;

      const updateAndMoveToTop = (list: Mission[] = []) => {
        const missionIndex = list.findIndex((m) => m.id === missionId);
        if (missionIndex === -1) return list;
        const updatedMission = { ...list[missionIndex], deletedAt };
        const filteredList = list.filter((m) => m.id !== missionId);
        return [updatedMission, ...filteredList];
      };

      state.data.inProgressMissions = updateAndMoveToTop(
        state.data.inProgressMissions,
      );
      state.data.completedMissions = updateAndMoveToTop(
        state.data.completedMissions,
      );
      state.data.cancelledMissions = updateAndMoveToTop(
        state.data.cancelledMissions,
      );
      state.data.closedMissions = updateAndMoveToTop(state.data.closedMissions);
      state.data.urgentMissions = updateAndMoveToTop(state.data.urgentMissions);
      state.data.normalMissions = updateAndMoveToTop(state.data.normalMissions);
      state.data.faibleMissions = updateAndMoveToTop(state.data.faibleMissions);
      state.data.currentWeekMissions = updateAndMoveToTop(
        state.data.currentWeekMissions,
      );

      state.lastUpdated = new Date().toISOString();
    },
    // dashboardSlice.ts - Mettez à jour updateLocalStatsAfterStatusChange

updateLocalStatsAfterStatusChange: (
  state,
  action: PayloadAction<{
    oldStatus: string;
    newStatus: string;
    mission: Mission;
  }>,
) => {
  const { oldStatus, newStatus, mission } = action.payload;
  const currentRole = state.role;
  
  // Récupérer le mois de la mission
  const missionMonth = new Date(mission.createdAt).getMonth() + 1;

  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      state.data.stats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  const updateMonthlyStat = (month: number, statType: string, delta: number, isIncrement: boolean = true) => {
    const monthStat = state.data.monthlyStats.find(m => m.month === month);
    if (monthStat) {
      const currentValue = (monthStat[statType as keyof MonthlyStat] as number) || 0;
      if (isIncrement) {
        (monthStat[statType as keyof MonthlyStat] as number) = Math.max(0, currentValue + delta);
      } else {
        (monthStat[statType as keyof MonthlyStat] as number) = Math.max(0, currentValue - delta);
      }
      // Mettre à jour le total mensuel
      if (statType !== "total") {
        monthStat.total = (monthStat.total || 0) + (isIncrement ? delta : -delta);
      }
    }
  };

  // ==================== SUPER ADMIN ====================
  if (currentRole === "super_admin") {
    // Décrémenter l'ancien statut
    switch (oldStatus) {
      case "en_cours":
        updateStatCounter("Tickets en cours", -1);
        updateMonthlyStat(missionMonth, "inProgress", 1, false);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", -1);
        updateMonthlyStat(missionMonth, "completed", 1, false);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", -1);
        updateMonthlyStat(missionMonth, "cancelled", 1, false);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", -1);
        updateMonthlyStat(missionMonth, "closed", 1, false);
        break;
    }

    // Incrémenter le nouveau statut
    switch (newStatus) {
      case "en_cours":
        updateStatCounter("Tickets en cours", 1);
        updateMonthlyStat(missionMonth, "inProgress", 1, true);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", 1);
        updateMonthlyStat(missionMonth, "completed", 1, true);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", 1);
        updateMonthlyStat(missionMonth, "cancelled", 1, true);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", 1);
        updateMonthlyStat(missionMonth, "closed", 1, true);
        break;
    }
  }
  // ==================== ADMIN ====================
  else if (currentRole === "admin") {
    switch (oldStatus) {
      case "en_cours":
        updateStatCounter("Tickets en cours", -1);
        updateMonthlyStat(missionMonth, "inProgress", 1, false);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", -1);
        updateMonthlyStat(missionMonth, "completed", 1, false);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", -1);
        updateMonthlyStat(missionMonth, "cancelled", 1, false);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", -1);
        updateMonthlyStat(missionMonth, "closed", 1, false);
        break;
    }

    switch (newStatus) {
      case "en_cours":
        updateStatCounter("Tickets en cours", 1);
        updateMonthlyStat(missionMonth, "inProgress", 1, true);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", 1);
        updateMonthlyStat(missionMonth, "completed", 1, true);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", 1);
        updateMonthlyStat(missionMonth, "cancelled", 1, true);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", 1);
        updateMonthlyStat(missionMonth, "closed", 1, true);
        break;
    }
  }
  // ==================== EMPLOYE ====================
  else if (currentRole === "employe") {
    switch (oldStatus) {
      case "en_cours":
        updateStatCounter("En cours", -1);
        updateMonthlyStat(missionMonth, "inProgress", 1, false);
        break;
      case "terminee":
        updateStatCounter("Terminés", -1);
        updateMonthlyStat(missionMonth, "completed", 1, false);
        break;
      case "cloturee":
        updateStatCounter("Clôturés", -1);
        updateMonthlyStat(missionMonth, "closed", 1, false);
        break;
    }

    switch (newStatus) {
      case "en_cours":
        updateStatCounter("En cours", 1);
        updateMonthlyStat(missionMonth, "inProgress", 1, true);
        break;
      case "terminee":
        updateStatCounter("Terminés", 1);
        updateMonthlyStat(missionMonth, "completed", 1, true);
        break;
      case "cloturee":
        updateStatCounter("Clôturés", 1);
        updateMonthlyStat(missionMonth, "closed", 1, true);
        break;
    }
  }

  // Recalculer le taux de clôture pour Super Admin et Admin
  if (currentRole !== "employe") {
    const totalTickets = Number(state.data.stats.find((s) => s.title === "Total Tickets")?.value) || 0;
    const closedTickets = Number(state.data.stats.find((s) => s.title === "Tickets clôturés")?.value) || 0;
    const closureRateIndex = state.data.stats.findIndex((s) => s.title === "Taux clôture");
    
    if (closureRateIndex !== -1) {
      if (totalTickets > 0) {
        const newClosureRate = Math.round((closedTickets / totalTickets) * 100);
        state.data.stats[closureRateIndex].value = Math.min(100, Math.max(0, newClosureRate));
        if (state.data.stats[closureRateIndex].subText !== undefined) {
          state.data.stats[closureRateIndex].subText = `sur ${totalTickets} tickets`;
        }
      } else {
        state.data.stats[closureRateIndex].value = 0;
        if (state.data.stats[closureRateIndex].subText !== undefined) {
          state.data.stats[closureRateIndex].subText = `sur 0 tickets`;
        }
      }
    }
  }

  state.lastUpdated = new Date().toISOString();
},
// Modifiez updateLocalStatsAfterDelete pour inclure la mise à jour des monthlyStats

updateLocalStatsAfterDelete: (
  state,
  action: PayloadAction<{ missionId: string; missionStatus: string }>,
) => {
  const { missionId, missionStatus } = action.payload;
  const currentRole = state.role;
  
  // Récupérer le mois de la mission
  let missionMonth = -1;
  const allMissions = [
    ...state.data.inProgressMissions,
    ...state.data.completedMissions,
    ...state.data.cancelledMissions,
    ...state.data.closedMissions,
  ];
  const foundMission = allMissions.find(m => m.id === missionId);
  if (foundMission) {
    const createdAt = new Date(foundMission.createdAt);
    missionMonth = createdAt.getMonth() + 1;
  }

  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      state.data.stats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  const updateAllTimeStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.allTimeStats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.allTimeStats[statIndex].value) || 0;
      state.data.allTimeStats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  const updateMonthlyStat = (month: number, statType: string, delta: number) => {
    const monthStat = state.data.monthlyStats.find(m => m.month === month);
    if (monthStat) {
      switch (statType) {
        case "inProgress":
          monthStat.inProgress = Math.max(0, (monthStat.inProgress || 0) - delta);
          break;
        case "completed":
          monthStat.completed = Math.max(0, (monthStat.completed || 0) - delta);
          break;
        case "cancelled":
          monthStat.cancelled = Math.max(0, (monthStat.cancelled || 0) - delta);
          break;
        case "closed":
          monthStat.closed = Math.max(0, (monthStat.closed || 0) - delta);
          break;
      }
      monthStat.total = Math.max(0, (monthStat.total || 0) - delta);
    }
  };

  const updateMonthlyStatIncrement = (month: number, statType: string, delta: number) => {
    const monthStat = state.data.monthlyStats.find(m => m.month === month);
    if (monthStat) {
      switch (statType) {
        case "inProgress":
          monthStat.inProgress = (monthStat.inProgress || 0) + delta;
          break;
        case "completed":
          monthStat.completed = (monthStat.completed || 0) + delta;
          break;
        case "cancelled":
          monthStat.cancelled = (monthStat.cancelled || 0) + delta;
          break;
        case "closed":
          monthStat.closed = (monthStat.closed || 0) + delta;
          break;
      }
      monthStat.total = (monthStat.total || 0) + delta;
    }
  };

  // ==================== SUPER ADMIN ====================
  if (currentRole === "super_admin") {
    switch (missionStatus) {
      case "en_cours":
        updateStatCounter("Tickets en cours", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "inProgress", 1);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "completed", 1);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "cancelled", 1);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "closed", 1);
        break;
    }
    updateStatCounter("Total Tickets", -1);
    updateStatCounter("Tickets supprimés", 1);

    updateAllTimeStatCounter("Total Tickets", -1);
    updateAllTimeStatCounter("Tickets Supprimés", 1);
  }

  // ==================== ADMIN ====================
  else if (currentRole === "admin") {
    switch (missionStatus) {
      case "en_cours":
        updateStatCounter("Tickets en cours", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "inProgress", 1);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "completed", 1);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "cancelled", 1);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "closed", 1);
        break;
    }
    updateStatCounter("Total Tickets", -1);

    updateAllTimeStatCounter("Total Tickets", -1);
    updateAllTimeStatCounter("Tickets Supprimés", 1);
  }

  // ==================== EMPLOYE ====================
  else if (currentRole === "employe") {
    switch (missionStatus) {
      case "en_cours":
        updateStatCounter("En cours", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "inProgress", 1);
        break;
      case "terminee":
        updateStatCounter("Terminés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "completed", 1);
        break;
      case "cloturee":
        updateStatCounter("Clôturés", -1);
        if (missionMonth !== -1) updateMonthlyStat(missionMonth, "closed", 1);
        break;
    }
    updateStatCounter("Mes tickets", -1);
  }

  // Recalculer le taux de clôture
  if (currentRole !== "employe") {
    const totalTicketsVal = Number(state.data.stats.find((s) => s.title === "Total Tickets")?.value) || 0;
    const closedTicketsVal = Number(state.data.stats.find((s) => s.title === "Tickets clôturés")?.value) || 0;
    const closureRateIndex = state.data.stats.findIndex((s) => s.title === "Taux clôture");
    
    if (closureRateIndex !== -1) {
      if (totalTicketsVal > 0) {
        const newClosureRate = Math.round((closedTicketsVal / totalTicketsVal) * 100);
        state.data.stats[closureRateIndex].value = Math.min(100, Math.max(0, newClosureRate));
        if (state.data.stats[closureRateIndex].subText !== undefined) {
          state.data.stats[closureRateIndex].subText = `sur ${totalTicketsVal} tickets`;
        }
      } else {
        state.data.stats[closureRateIndex].value = 0;
        if (state.data.stats[closureRateIndex].subText !== undefined) {
          state.data.stats[closureRateIndex].subText = `sur 0 tickets`;
        }
      }
    }
  }

  state.lastUpdated = new Date().toISOString();
},

updateLocalStatsAfterRestore: (
  state,
  action: PayloadAction<{ mission: Mission }>,
) => {
  const { mission } = action.payload;
  const currentRole = state.role;
  
  const missionMonth = new Date(mission.createdAt).getMonth() + 1;

  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      state.data.stats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  const updateAllTimeStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.allTimeStats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.allTimeStats[statIndex].value) || 0;
      state.data.allTimeStats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  const updateMonthlyStat = (month: number, statType: string, delta: number) => {
    const monthStat = state.data.monthlyStats.find(m => m.month === month);
    if (monthStat) {
      switch (statType) {
        case "inProgress":
          monthStat.inProgress = (monthStat.inProgress || 0) + delta;
          break;
        case "completed":
          monthStat.completed = (monthStat.completed || 0) + delta;
          break;
        case "cancelled":
          monthStat.cancelled = (monthStat.cancelled || 0) + delta;
          break;
        case "closed":
          monthStat.closed = (monthStat.closed || 0) + delta;
          break;
      }
      monthStat.total = (monthStat.total || 0) + delta;
    }
  };

  if (currentRole === "super_admin") {
    switch (mission.status) {
      case "en_cours":
        updateStatCounter("Tickets en cours", 1);
        updateMonthlyStat(missionMonth, "inProgress", 1);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", 1);
        updateMonthlyStat(missionMonth, "completed", 1);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", 1);
        updateMonthlyStat(missionMonth, "cancelled", 1);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", 1);
        updateMonthlyStat(missionMonth, "closed", 1);
        break;
    }
    updateStatCounter("Total Tickets", 1);
    updateStatCounter("Tickets supprimés", -1);

    updateAllTimeStatCounter("Total Tickets", 1);
    updateAllTimeStatCounter("Tickets Supprimés", -1);
  } 
  else if (currentRole === "admin") {
    switch (mission.status) {
      case "en_cours":
        updateStatCounter("Tickets en cours", 1);
        updateMonthlyStat(missionMonth, "inProgress", 1);
        break;
      case "terminee":
        updateStatCounter("Tickets terminés", 1);
        updateMonthlyStat(missionMonth, "completed", 1);
        break;
      case "annulee":
        updateStatCounter("Tickets annulés", 1);
        updateMonthlyStat(missionMonth, "cancelled", 1);
        break;
      case "cloturee":
        updateStatCounter("Tickets clôturés", 1);
        updateMonthlyStat(missionMonth, "closed", 1);
        break;
    }
    updateStatCounter("Total Tickets", 1);
    
    updateAllTimeStatCounter("Total Tickets", 1);
    updateAllTimeStatCounter("Tickets Supprimés", -1);
  } 
  else if (currentRole === "employe") {
    switch (mission.status) {
      case "en_cours":
        updateStatCounter("En cours", 1);
        updateMonthlyStat(missionMonth, "inProgress", 1);
        break;
      case "terminee":
        updateStatCounter("Terminés", 1);
        updateMonthlyStat(missionMonth, "completed", 1);
        break;
      case "cloturee":
        updateStatCounter("Clôturés", 1);
        updateMonthlyStat(missionMonth, "closed", 1);
        break;
    }
    updateStatCounter("Mes tickets", 1);
  }

  // Recalculer le taux de clôture
  if (currentRole !== "employe") {
    const totalTicketsVal = Number(state.data.stats.find((s) => s.title === "Total Tickets")?.value) || 0;
    const closedTicketsVal = Number(state.data.stats.find((s) => s.title === "Tickets clôturés")?.value) || 0;
    const closureRateIndex = state.data.stats.findIndex((s) => s.title === "Taux clôture");
    
    if (closureRateIndex !== -1 && totalTicketsVal > 0) {
      const newClosureRate = Math.round((closedTicketsVal / totalTicketsVal) * 100);
      state.data.stats[closureRateIndex].value = Math.min(100, Math.max(0, newClosureRate));
      if (state.data.stats[closureRateIndex].subText !== undefined) {
        state.data.stats[closureRateIndex].subText = `sur ${totalTicketsVal} tickets`;
      }
    }
  }

  state.lastUpdated = new Date().toISOString();
},
    restoreMissionInState: (state, action: PayloadAction<Mission>) => {
      const mission = action.payload;
      const missionId = mission.id;

      const filterMission = (list: Mission[] = []) =>
        list.filter((m) => m.id !== missionId);

      state.data.inProgressMissions = filterMission(state.data.inProgressMissions);
      state.data.completedMissions = filterMission(state.data.completedMissions);
      state.data.cancelledMissions = filterMission(state.data.cancelledMissions);
      state.data.closedMissions = filterMission(state.data.closedMissions);
      state.data.urgentMissions = filterMission(state.data.urgentMissions);
      state.data.normalMissions = filterMission(state.data.normalMissions);
      state.data.faibleMissions = filterMission(state.data.faibleMissions);
      state.data.currentWeekMissions = filterMission(state.data.currentWeekMissions);

      const addMissionToTop = (list: Mission[]) => [mission, ...list];

      switch (mission.status) {
        case "en_cours":
          state.data.inProgressMissions = addMissionToTop(state.data.inProgressMissions);
          break;
        case "terminee":
          state.data.completedMissions = addMissionToTop(state.data.completedMissions);
          break;
        case "annulee":
          state.data.cancelledMissions = addMissionToTop(state.data.cancelledMissions);
          break;
        case "cloturee":
          state.data.closedMissions = addMissionToTop(state.data.closedMissions);
          break;
      }

      switch (mission.priority) {
        case "urgent":
          state.data.urgentMissions = addMissionToTop(state.data.urgentMissions);
          break;
        case "normal":
          state.data.normalMissions = addMissionToTop(state.data.normalMissions);
          break;
        case "faible":
          state.data.faibleMissions = addMissionToTop(state.data.faibleMissions);
          break;
      }

      state.data.currentWeekMissions = addMissionToTop(state.data.currentWeekMissions);
    },
    clearFetchError: (state) => {
      state.fetchError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch dashboard data
      .addCase(fetchDashboardData.pending, (state) => {
        state.loading = true;
        state.fetchError = null;
      })
      .addCase(
        fetchDashboardData.fulfilled,
        (state, action: PayloadAction<DashboardData>) => {
          state.data = action.payload;
          state.loading = false;
          state.lastUpdated = new Date().toISOString();
          state.fetchError = null;
        },
      )
      .addCase(fetchDashboardData.rejected, (state) => {
        state.loading = false;
        state.fetchError = "Impossible de se connecter au serveur";
      })
      // Update mission status
      .addCase(updateMissionStatusThunk.pending, (state, action) => {
        state.updatingMissionId = action.meta.arg.mission.id;
      })
      .addCase(
        updateMissionStatusThunk.fulfilled,
        (state, action: PayloadAction<UpdateMissionStatusResponse>) => {
          dashboardSlice.caseReducers.updateMissionInState(state, {
            type: "dashboard/updateMissionInState",
            payload: action.payload,
          } as PayloadAction<UpdateMissionPayload>);
          state.updatingMissionId = null;
          state.lastUpdated = new Date().toISOString();
        },
      )
      .addCase(updateMissionStatusThunk.rejected, (state) => {
        state.updatingMissionId = null;
      })
      // Delete mission
      // Dans dashboardSlice.ts, modifiez le extraReducers pour deleteMissionThunk.fulfilled et restoreMissionThunk.fulfilled

// Delete mission
// Dans extraReducers - DELETE MISSION - SUPPRIMEZ updateLocalStatsAfterDelete
// Dans dashboardSlice.ts - extraReducers
// Dans dashboardSlice.ts - extraReducers
.addCase(deleteMissionThunk.fulfilled, (state, action) => {
  const { missionId, deletedAt } = action.payload;
  const currentRole = state.role;
  
  if (currentRole === "super_admin") {
    dashboardSlice.caseReducers.updateMissionDeletedAt(state, {
      type: "dashboard/updateMissionDeletedAt",
      payload: { missionId, deletedAt },
    } as PayloadAction<{ missionId: string; deletedAt: string }>);
    
    // Mettre à jour les stats pour super_admin
    const allMissions = [
      ...state.data.inProgressMissions,
      ...state.data.completedMissions,
      ...state.data.cancelledMissions,
      ...state.data.closedMissions,
    ];
    const foundMission = allMissions.find(m => m.id === missionId);
    if (foundMission) {
      dashboardSlice.caseReducers.updateLocalStatsAfterDelete(state, {
        type: "dashboard/updateLocalStatsAfterDelete",
        payload: { missionId, missionStatus: foundMission.status },
      } as PayloadAction<{ missionId: string; missionStatus: string }>);
    }
  } else {
    // Pour admin et employe : ne faire que la suppression UI
    // PAS de mise à jour des stats ici
    dashboardSlice.caseReducers.removeMissionFromState(state, {
      type: "dashboard/removeMissionFromState",
      payload: missionId,
    } as PayloadAction<string>);
  }
  
  state.lastUpdated = new Date().toISOString();
})

// Dans extraReducers - RESTORE MISSION
.addCase(restoreMissionThunk.fulfilled, (state, action) => {
  const { mission } = action.payload;
  
  // ❌ SUPPRIMEZ CET APPEL - Il est déjà géré par le WebSocket
  // dashboardSlice.caseReducers.updateLocalStatsAfterRestore(state, {...});
  
  // Gardez uniquement la restauration de la mission dans l'état
  dashboardSlice.caseReducers.restoreMissionInState(state, {
    type: "dashboard/restoreMissionInState",
    payload: mission,
  } as PayloadAction<Mission>);
  
  state.lastUpdated = new Date().toISOString();
})
  },
});

// ==================== EXPORTS ====================

export const {
  setRole,
  setSelectedYear,
  setUpdatingMissionId,
  updateMissionInState,
  updateStats,
  setLastUpdated,
  removeMissionFromState,
  addMissionToState,
  updateMissionDeletedAt,
  updateLocalStatsAfterStatusChange,
  updateLocalStatsAfterDelete,
  updateLocalStatsAfterRestore,
  restoreMissionInState,
  clearFetchError,
} = dashboardSlice.actions;

export default dashboardSlice.reducer;
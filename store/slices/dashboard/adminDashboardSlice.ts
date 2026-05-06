// store/slices/adminDashboardSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { DashboardData, Mission } from "@/types/dashboard";

// ==================== TYPES ====================

interface AdminDashboardState {
  data: DashboardData;
  loading: boolean;
  selectedYear: number;
  lastUpdated: string | null;
  updatingMissionId: string | null;
  fetchError: string | null;
}

interface FetchAdminDashboardParams {
  year: number;
  divisionId: string;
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
  divisionId: string | null;
}

interface UpdateMissionStatusResponse {
  mission: Mission;
  oldStatus: string;
  newStatus: string;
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
  recentLogs: [],
  selectedYear: new Date().getFullYear(),
};

const initialState: AdminDashboardState = {
  data: defaultDashboardData,
  loading: true,
  selectedYear: new Date().getFullYear(),
  lastUpdated: null,
  updatingMissionId: null,
  fetchError: null,
};

// ==================== ASYNC THUNKS ====================

export const fetchAdminDashboardData = createAsyncThunk<
  DashboardData,
  FetchAdminDashboardParams,
  { rejectValue: string }
>(
  "adminDashboard/fetchData",
  async ({ year, divisionId }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `/api/admin/dashboard/home?year=${year}&divisionId=${divisionId}`,
      );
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

export const updateMissionStatusThunk = createAsyncThunk<
  UpdateMissionStatusResponse,
  UpdateMissionStatusArgs,
  { rejectValue: string }
>(
  "adminDashboard/updateMissionStatus",
  async (
    { mission, newStatus, selectedYear, divisionId },
    { rejectWithValue },
  ) => {
    try {
      const response = await fetch(`/api/admin/missions/${mission.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newStatus, selectedYear, divisionId }),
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

export const deleteMissionThunk = createAsyncThunk<
  { missionId: string; deletedAt: string },
  { missionId: string; selectedYear: number; divisionId: string | null },
  { rejectValue: string }
>(
  "adminDashboard/deleteMission",
  async ({ missionId, selectedYear, divisionId }, { rejectWithValue }) => {
    try {
      const response = await fetch(`/api/admin/missions/${missionId}/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedYear, divisionId }),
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

// ==================== SLICE ====================

const adminDashboardSlice = createSlice({
  name: "adminDashboard",
  initialState,
  reducers: {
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
      const { mission, oldStatus, newStatus } = action.payload;
      const missionId = mission.id;

      const filterMission = (list: Mission[] = []) =>
        list.filter((m) => m.id !== missionId);

      const addMissionToTop = (list: Mission[]) => [mission, ...list];

      // Filter from all lists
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

      // Add to appropriate status list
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

      // Add to priority list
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
    updateLogs: (state, action: PayloadAction<DashboardData["recentLogs"]>) => {
      state.data.recentLogs = action.payload;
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
    updateLocalStatsAfterStatusChange: (
      state,
      action: PayloadAction<{
        oldStatus: string;
        newStatus: string;
        mission: Mission;
      }>,
    ) => {
      const { oldStatus, newStatus } = action.payload;

      const updateStatCounter = (statTitle: string, delta: number) => {
        const statIndex = state.data.stats.findIndex(
          (s) => s.title === statTitle,
        );
        if (statIndex !== -1) {
          state.data.stats[statIndex].value += delta;
        }
      };

      switch (oldStatus) {
        case "en_cours":
          updateStatCounter("Tickets en cours", -1);
          break;
        case "terminee":
          updateStatCounter("Tickets terminés", -1);
          break;
        case "annulee":
          updateStatCounter("Tickets annulés", -1);
          break;
        case "cloturee":
          updateStatCounter("Tickets clôturés", -1);
          break;
      }

      switch (newStatus) {
        case "en_cours":
          updateStatCounter("Tickets en cours", 1);
          break;
        case "terminee":
          updateStatCounter("Tickets terminés", 1);
          break;
        case "annulee":
          updateStatCounter("Tickets annulés", 1);
          break;
        case "cloturee":
          updateStatCounter("Tickets clôturés", 1);
          break;
      }

      const totalTickets =
        state.data.stats.find((s) => s.title === "Total Tickets")?.value || 0;
      const closedTickets =
        state.data.stats.find((s) => s.title === "Tickets clôturés")?.value ||
        0;
      const closureRateIndex = state.data.stats.findIndex(
        (s) => s.title === "Taux clôture",
      );
      if (closureRateIndex !== -1 && totalTickets > 0) {
        const newClosureRate = Math.round((closedTickets / totalTickets) * 100);
        state.data.stats[closureRateIndex].value = newClosureRate;
        if (state.data.stats[closureRateIndex].subText !== undefined) {
          state.data.stats[closureRateIndex].subText =
            `sur ${totalTickets} tickets`;
        }
      }

      state.lastUpdated = new Date().toISOString();
    },
    clearFetchError: (state) => {
      state.fetchError = null;
    }, // store/slices/adminDashboardSlice.ts

    // Dans les reducers, ajouter ce nouveau reducer pour les stats après suppression
    // store/slices/adminDashboardSlice.ts

updateLocalStatsAfterDelete: (
  state,
  action: PayloadAction<{ missionId: string; missionStatus: string }>,
) => {
  const { missionId, missionStatus } = action.payload;

  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex(
      (s) => s.title === statTitle,
    );
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      // 🔥 Ne pas descendre en dessous de 0
      state.data.stats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  const updateAllTimeStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.allTimeStats.findIndex(
      (s) => s.title === statTitle,
    );
    if (statIndex !== -1) {
      const currentValue = Number(state.data.allTimeStats[statIndex].value) || 0;
      // 🔥 Ne pas descendre en dessous de 0
      state.data.allTimeStats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  switch (missionStatus) {
    case "en_cours":
      updateStatCounter("Tickets en cours", -1);
      break;
    case "terminee":
      updateStatCounter("Tickets terminés", -1);
      break;
    case "annulee":
      updateStatCounter("Tickets annulés", -1);
      break;
    case "cloturee":
      updateStatCounter("Tickets clôturés", -1);
      break;
  }

  updateStatCounter("Total Tickets", -1);
  updateAllTimeStatCounter("Tickets Supprimés", 1);
  updateAllTimeStatCounter("Total Tickets", -1);

  // Recalculer le taux de clôture
  const totalTicketsVal =
    Number(state.data.stats.find((s) => s.title === "Total Tickets")?.value) || 0;
  const closedTicketsVal =
    Number(state.data.stats.find((s) => s.title === "Tickets clôturés")?.value) || 0;
  const closureRateIndex = state.data.stats.findIndex(
    (s) => s.title === "Taux clôture",
  );
  if (closureRateIndex !== -1) {
    if (totalTicketsVal > 0) {
      const newClosureRate = Math.round((closedTicketsVal / totalTicketsVal) * 100);
      state.data.stats[closureRateIndex].value = Math.max(0, Math.min(100, newClosureRate));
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

  state.lastUpdated = new Date().toISOString();
},

updateLocalStatsAfterRestore: (
  state,
  action: PayloadAction<{ mission: Mission }>,
) => {
  const { mission } = action.payload;

  // Fonction helper pour mettre à jour les compteurs avec conversion en nombre
  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex(
      (s) => s.title === statTitle,
    );
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      state.data.stats[statIndex].value = currentValue + delta;
    }
  };

  // Fonction helper pour les allTimeStats
  const updateAllTimeStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.allTimeStats.findIndex(
      (s) => s.title === statTitle,
    );
    if (statIndex !== -1) {
      const currentValue =
        Number(state.data.allTimeStats[statIndex].value) || 0;
      state.data.allTimeStats[statIndex].value = currentValue + delta;
    }
  };

  // Ajouter +1 au statut de la mission
  switch (mission.status) {
    case "en_cours":
      updateStatCounter("Tickets en cours", 1);
      break;
    case "terminee":
      updateStatCounter("Tickets terminés", 1);
      break;
    case "annulee":
      updateStatCounter("Tickets annulés", 1);
      break;
    case "cloturee":
      updateStatCounter("Tickets clôturés", 1);
      break;
  }

  // Mettre à jour le total des tickets annuels
  updateStatCounter("Total Tickets", 1);

  // Mettre à jour les stats globales (Tickets Supprimés -1, Total +1)
  updateAllTimeStatCounter("Total Tickets", 1);
  updateAllTimeStatCounter("Tickets Supprimés", -1);

  // Recalculer le taux de clôture
  const totalTicketsVal =
    Number(
      state.data.stats.find((s) => s.title === "Total Tickets")?.value,
    ) || 0;
  const closedTicketsVal =
    Number(
      state.data.stats.find((s) => s.title === "Tickets clôturés")?.value,
    ) || 0;
  const closureRateIndex = state.data.stats.findIndex(
    (s) => s.title === "Taux clôture",
  );
  if (closureRateIndex !== -1 && totalTicketsVal > 0) {
    const newClosureRate = Math.round(
      (closedTicketsVal / totalTicketsVal) * 100,
    );
    state.data.stats[closureRateIndex].value = newClosureRate;
    if (state.data.stats[closureRateIndex].subText !== undefined) {
      state.data.stats[closureRateIndex].subText =
        `sur ${totalTicketsVal} tickets`;
    }
  } else if (closureRateIndex !== -1 && totalTicketsVal === 0) {
    state.data.stats[closureRateIndex].value = 0;
    if (state.data.stats[closureRateIndex].subText !== undefined) {
      state.data.stats[closureRateIndex].subText = `sur 0 tickets`;
    }
  }

  state.lastUpdated = new Date().toISOString();
},
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboardData.pending, (state) => {
        state.loading = true;
        state.fetchError = null;
      })
      .addCase(
        fetchAdminDashboardData.fulfilled,
        (state, action: PayloadAction<DashboardData>) => {
          state.data = action.payload;
          state.loading = false;
          state.lastUpdated = new Date().toISOString();
          state.fetchError = null;
        },
      )
      .addCase(fetchAdminDashboardData.rejected, (state) => {
        state.loading = false;
        state.fetchError = "Impossible de se connecter au serveur";
      })
      .addCase(updateMissionStatusThunk.pending, (state, action) => {
        state.updatingMissionId = action.meta.arg.mission.id;
      })
      .addCase(
        updateMissionStatusThunk.fulfilled,
        (state, action: PayloadAction<UpdateMissionStatusResponse>) => {
          adminDashboardSlice.caseReducers.updateMissionInState(state, {
            type: "adminDashboard/updateMissionInState",
            payload: action.payload,
          } as PayloadAction<UpdateMissionPayload>);
          state.updatingMissionId = null;
          state.lastUpdated = new Date().toISOString();
        },
      )
      .addCase(updateMissionStatusThunk.rejected, (state) => {
        state.updatingMissionId = null;
      })
      .addCase(deleteMissionThunk.pending, (state) => {
        // Nothing
      })
      
      .addCase(deleteMissionThunk.fulfilled, (state, action) => {
        const { missionId, deletedAt } = action.payload;

        // 🔥 Pour l'admin : SUPPRIMER complètement la mission de l'UI
        // Utiliser removeMissionFromState au lieu de updateMissionDeletedAt
        adminDashboardSlice.caseReducers.removeMissionFromState(state, {
          type: "adminDashboard/removeMissionFromState",
          payload: missionId,
        } as PayloadAction<string>);
      });
  },
});

export const {
  setSelectedYear,
  setUpdatingMissionId,
  updateMissionInState,
  updateStats,
  updateLogs,
  setLastUpdated,
  removeMissionFromState,
  addMissionToState,
  updateMissionDeletedAt,
  updateLocalStatsAfterStatusChange,
  clearFetchError,
  updateLocalStatsAfterDelete,updateLocalStatsAfterRestore
} = adminDashboardSlice.actions;

export default adminDashboardSlice.reducer;

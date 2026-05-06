// store/slices/dashboardSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { DashboardData, Mission } from "@/types/dashboard";

// ==================== TYPES ====================

interface DashboardState {
  data: DashboardData;
  loading: boolean;
  selectedYear: number;
  lastUpdated: string | null;
  updatingMissionId: string | null;
  fetchError: string | null;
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

const initialState: DashboardState = {
  data: defaultDashboardData,
  loading: true,
  selectedYear: new Date().getFullYear(),
  lastUpdated: null,
  updatingMissionId: null,
  fetchError: null,
};

// ==================== ASYNC THUNKS ====================

// Fetch dashboard data
export const fetchDashboardData = createAsyncThunk<
  DashboardData,
  number,
  { rejectValue: string }
>("dashboard/fetchData", async (year: number, { rejectWithValue }) => {
  try {
    const response = await fetch(
      `/api/super-admin/dashboard/home?year=${year}`,
    );
    const result = await response.json();
    if (!result.success) {
      return rejectWithValue(result.error || "Erreur lors du chargement");
    }
    return result.data as DashboardData;
  } catch (error) {
    return rejectWithValue("Impossible de se connecter au serveur");
  }
});

// Update mission status - Pas de mise à jour optimiste
export const updateMissionStatusThunk = createAsyncThunk<
  UpdateMissionStatusResponse,
  UpdateMissionStatusArgs,
  { rejectValue: string }
>(
  "dashboard/updateMissionStatus",
  async ({ mission, newStatus, selectedYear }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `/api/super-admin/missions/${mission.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newStatus, selectedYear }),
        },
      );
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

// Delete mission
export const deleteMissionThunk = createAsyncThunk<
  { missionId: string; deletedAt: string },
  { missionId: string; selectedYear: number },
  { rejectValue: string }
>(
  "dashboard/deleteMission",
  async ({ missionId, selectedYear }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `/api/super-admin/missions/${missionId}/delete`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selectedYear }),
        },
      );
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

// store/slices/dashboard/dashboardSlice.ts

// Ajouter ce thunk
export const restoreMissionThunk = createAsyncThunk<
  { mission: Mission },
  { missionId: string },
  { rejectValue: string }
>(
  "dashboard/restoreMission",
  async ({ missionId }, { rejectWithValue }) => {
    try {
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

      // Fonction pour filtrer la mission d'une liste
      const filterMission = (list: Mission[] = []) =>
        list.filter((m) => m.id !== missionId);

      // Fonction pour ajouter la mission en première position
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

      // Ajouter la mission en première position selon le nouveau statut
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

      // Ajouter la mission en première position selon la priorité (pour le panel priorité)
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

      // Ajouter dans la liste "toutes les missions de la semaine"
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

    // store/slices/dashboardSlice.ts

    // Modifie updateMissionDeletedAt pour mettre la mission supprimée en première position
    updateMissionDeletedAt: (
      state,
      action: PayloadAction<{ missionId: string; deletedAt: string }>,
    ) => {
      const { missionId, deletedAt } = action.payload;

      const updateAndMoveToTop = (list: Mission[] = []) => {
        const missionIndex = list.findIndex((m) => m.id === missionId);
        if (missionIndex === -1) return list; // ✅ Si pas trouvée, on retourne la liste inchangée

        const updatedMission = { ...list[missionIndex], deletedAt }; // ✅ On garde la mission, on met juste à jour deletedAt
        const filteredList = list.filter((m) => m.id !== missionId);
        return [updatedMission, ...filteredList]; // ✅ On la remet en première position
      };

      // Appliquer à toutes les listes (une seule liste contient la mission)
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

   // store/slices/dashboard/dashboardSlice.ts

updateLocalStatsAfterDelete: (
  state,
  action: PayloadAction<{ missionId: string; missionStatus: string }>,
) => {
  const { missionId, missionStatus } = action.payload;

  // 🔥 PROTECTION : Vérifier si la mission a déjà été traitée
  // Pour éviter les doubles appels (WebSocket + thunk)
  const missionAlreadyDeleted = [
    ...state.data.inProgressMissions,
    ...state.data.completedMissions,
    ...state.data.cancelledMissions,
    ...state.data.closedMissions,
    ...state.data.urgentMissions,
    ...state.data.normalMissions,
    ...state.data.faibleMissions,
  ].some((m) => m.id === missionId && m.deletedAt);

  if (!missionAlreadyDeleted) {
    // La mission n'est plus dans les listes, on ne fait rien
    console.log("⏭️ Mission déjà supprimée des listes, stats ignorées");
    return;
  }

  // ✅ Fonction helper pour mettre à jour les compteurs AVEC vérification
  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex(
      (s) => s.title === statTitle,
    );
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      const newValue = currentValue + delta;
      // 🔥 Ne pas aller en dessous de 0
      state.data.stats[statIndex].value = Math.max(0, newValue);
    }
  };

  const updateAllTimeStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.allTimeStats.findIndex(
      (s) => s.title === statTitle,
    );
    if (statIndex !== -1) {
      const currentValue = Number(state.data.allTimeStats[statIndex].value) || 0;
      const newValue = currentValue + delta;
      // 🔥 Ne pas aller en dessous de 0 (sauf pour Tickets Supprimés)
      state.data.allTimeStats[statIndex].value = statTitle === "Tickets Supprimés" 
        ? Math.max(0, newValue) 
        : Math.max(0, newValue);
    }
  };

  // Décrémenter le statut actuel (seulement si la mission était dans les listes)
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

  // Mettre à jour le total des tickets annuels
  updateStatCounter("Total Tickets", -1);

  // Mettre à jour les stats globales (Tickets Supprimés +1)
  updateAllTimeStatCounter("Tickets Supprimés", 1);

  // Mettre à jour le total global
  updateAllTimeStatCounter("Total Tickets", -1);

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
  if (closureRateIndex !== -1) {
    if (totalTicketsVal > 0) {
      const newClosureRate = Math.round(
        (closedTicketsVal / totalTicketsVal) * 100,
      );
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

    clearFetchError: (state) => {
      state.fetchError = null;
    },


restoreMissionInState: (state, action: PayloadAction<Mission>) => {
  const mission = action.payload;
  const missionId = mission.id;

  // Retirer de toutes les listes d'abord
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

  // Stats avec protection Math.max(0, ...)
  const updateStatCounter = (statTitle: string, delta: number) => {
    const statIndex = state.data.stats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.stats[statIndex].value) || 0;
      state.data.stats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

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

  updateStatCounter("Total Tickets", 1);

  const updateAllTimeStat = (statTitle: string, delta: number) => {
    const statIndex = state.data.allTimeStats.findIndex((s) => s.title === statTitle);
    if (statIndex !== -1) {
      const currentValue = Number(state.data.allTimeStats[statIndex].value) || 0;
      state.data.allTimeStats[statIndex].value = Math.max(0, currentValue + delta);
    }
  };

  updateAllTimeStat("Total Tickets", 1);
  // 🔥 Tickets Supprimés ne peut pas être négatif
  const deletedIndex = state.data.allTimeStats.findIndex((s) => s.title === "Tickets Supprimés");
  if (deletedIndex !== -1) {
    const currentDeleted = Number(state.data.allTimeStats[deletedIndex].value) || 0;
    state.data.allTimeStats[deletedIndex].value = Math.max(0, currentDeleted - 1);
  }

  // Recalculer le taux de clôture
  const totalTicketsVal = Number(state.data.stats.find((s) => s.title === "Total Tickets")?.value) || 0;
  const closedTicketsVal = Number(state.data.stats.find((s) => s.title === "Tickets clôturés")?.value) || 0;
  const closureRateIndex = state.data.stats.findIndex((s) => s.title === "Taux clôture");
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

      // Update mission status - PAS de mise à jour optimiste
      .addCase(updateMissionStatusThunk.pending, (state, action) => {
        state.updatingMissionId = action.meta.arg.mission.id;
      })
      .addCase(
        updateMissionStatusThunk.fulfilled,
        (state, action: PayloadAction<UpdateMissionStatusResponse>) => {
          // ✅ Mise à jour après succès - la mission va en première position
          dashboardSlice.caseReducers.updateMissionInState(state, {
            type: "dashboard/updateMissionInState",
            payload: action.payload,
          } as PayloadAction<UpdateMissionPayload>);
          state.updatingMissionId = null;
          state.lastUpdated = new Date().toISOString();
        },
      )
      .addCase(updateMissionStatusThunk.rejected, (state, action) => {
        // ❌ En cas d'erreur, l'UI reste inchangée
        state.updatingMissionId = null;
      })

      // Delete mission
      .addCase(deleteMissionThunk.pending, (state) => {
        // Rien
      })
      .addCase(deleteMissionThunk.fulfilled, (state, action) => {
        const { missionId, deletedAt } = action.payload;

        // Mettre à jour deletedAt sans changer l'ordre
        dashboardSlice.caseReducers.updateMissionDeletedAt(state, {
          type: "dashboard/updateMissionDeletedAt",
          payload: { missionId, deletedAt },
        } as PayloadAction<{ missionId: string; deletedAt: string }>);
      })
      .addCase(deleteMissionThunk.rejected, (state, action) => {
        // ❌ L'UI reste inchangée
      })// Dans extraReducers du dashboardSlice, ajouter :
.addCase(restoreMissionThunk.fulfilled, (state, action) => {
  const { mission } = action.payload;
  dashboardSlice.caseReducers.restoreMissionInState(state, {
    type: "dashboard/restoreMissionInState",
    payload: mission,
  } as PayloadAction<Mission>);
})
.addCase(restoreMissionThunk.rejected, (state) => {
  // L'UI reste inchangée
});
  },
});

// ==================== EXPORTS ====================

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
  updateLocalStatsAfterDelete,
  clearFetchError,
  restoreMissionInState
} = dashboardSlice.actions;

export default dashboardSlice.reducer;

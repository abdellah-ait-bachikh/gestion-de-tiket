// store/slices/dashboard/employeDashboardSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import type { DashboardData, Mission } from "@/types/dashboard";

// ==================== TYPES ====================

interface EmployeDashboardState {
  data: DashboardData;
  loading: boolean;
  selectedYear: number;
  lastUpdated: string | null;
  updatingMissionId: string | null;
  fetchError: string | null;
}

interface FetchEmployeDashboardParams {
  year: number;
  userId: string;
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
  userId: string;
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

const initialState: EmployeDashboardState = {
  data: defaultDashboardData,
  loading: true,
  selectedYear: new Date().getFullYear(),
  lastUpdated: null,
  updatingMissionId: null,
  fetchError: null,
};

// ==================== ASYNC THUNKS ====================

export const fetchEmployeDashboardData = createAsyncThunk<
  DashboardData,
  FetchEmployeDashboardParams,
  { rejectValue: string }
>(
  "employeDashboard/fetchData",
  async ({ year, userId, divisionId }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `/api/employe/dashboard/home?year=${year}&userId=${userId}&divisionId=${divisionId}`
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
  "employeDashboard/updateMissionStatus",
  async ({ mission, newStatus, selectedYear, userId, divisionId }, { rejectWithValue }) => {
    try {
      const response = await fetch(
        `/api/employe/missions/${mission.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newStatus, selectedYear, userId, divisionId }),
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

// ==================== SLICE ====================

const employeDashboardSlice = createSlice({
  name: "employeDashboard",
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
      const { mission, newStatus } = action.payload;
      const missionId = mission.id;

      const filterMission = (list: Mission[] = []) =>
        list.filter((m) => m.id !== missionId);

      const addMissionToTop = (list: Mission[]) => [mission, ...list];

      state.data.inProgressMissions = filterMission(state.data.inProgressMissions);
      state.data.completedMissions = filterMission(state.data.completedMissions);
      state.data.cancelledMissions = filterMission(state.data.cancelledMissions);
      state.data.closedMissions = filterMission(state.data.closedMissions);
      state.data.urgentMissions = filterMission(state.data.urgentMissions);
      state.data.normalMissions = filterMission(state.data.normalMissions);
      state.data.faibleMissions = filterMission(state.data.faibleMissions);
      state.data.currentWeekMissions = filterMission(state.data.currentWeekMissions);

      switch (newStatus) {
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
        const statIndex = state.data.stats.findIndex((s) => s.title === statTitle);
        if (statIndex !== -1) {
          const currentValue = Number(state.data.stats[statIndex].value) || 0;
          state.data.stats[statIndex].value = currentValue + delta;
        }
      };

      switch (oldStatus) {
        case "en_cours":
          updateStatCounter("Tickets en cours", -1);
          break;
        case "terminee":
          updateStatCounter("Tickets terminés", -1);
          break;
      }

      switch (newStatus) {
        case "en_cours":
          updateStatCounter("Tickets en cours", 1);
          break;
        case "terminee":
          updateStatCounter("Tickets terminés", 1);
          break;
      }

      state.lastUpdated = new Date().toISOString();
    },
    clearFetchError: (state) => {
      state.fetchError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEmployeDashboardData.pending, (state) => {
        state.loading = true;
        state.fetchError = null;
      })
      .addCase(
        fetchEmployeDashboardData.fulfilled,
        (state, action: PayloadAction<DashboardData>) => {
          state.data = action.payload;
          state.loading = false;
          state.lastUpdated = new Date().toISOString();
          state.fetchError = null;
        },
      )
      .addCase(fetchEmployeDashboardData.rejected, (state) => {
        state.loading = false;
        state.fetchError = "Impossible de se connecter au serveur";
      })
      .addCase(updateMissionStatusThunk.pending, (state, action) => {
        state.updatingMissionId = action.meta.arg.mission.id;
      })
      .addCase(
        updateMissionStatusThunk.fulfilled,
        (state, action: PayloadAction<UpdateMissionStatusResponse>) => {
          employeDashboardSlice.caseReducers.updateMissionInState(state, {
            type: "employeDashboard/updateMissionInState",
            payload: action.payload,
          } as PayloadAction<UpdateMissionPayload>);
          state.updatingMissionId = null;
          state.lastUpdated = new Date().toISOString();
        },
      )
      .addCase(updateMissionStatusThunk.rejected, (state) => {
        state.updatingMissionId = null;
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
  updateLocalStatsAfterStatusChange,
  clearFetchError,
} = employeDashboardSlice.actions;

export default employeDashboardSlice.reducer;
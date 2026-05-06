// lib/types/dashboard.ts

import { Division, MissionStatus } from "@/drizzle/db/schema";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  divisionId: string | null;
}

export interface SubMission {
  id: string;
  title: string;
  description: string | null;
  status: MissionStatus;
  priority: string;
  createdAt: string;
  completedAt: string | null;
  cloturedAt: string | null;
  solution: string | null;
  satisfaction: string | null;
  satisfactionComment: string | null;
  satisfiedAt: string | null;
  satisfiedByName: string | null;
  completedByName?: string | null;
  createdByName?: string | null;
  assignments?: Array<{
    userId: string;
    userFullName: string;
    isDone: boolean;
    doneAt: string | null;
    assignedAt: string;
    assignedBy?: string;
    assignedByName?: string;
  }>;
}

export interface LastAssignment {
  userId: string;
  userFullName: string;
  doneAt: string | null;
}

export interface Mission {
  id: string;
  title: string;
  description: string | null;
  status: MissionStatus;
  priority: string;
  createdAt: string;
  createdBy: string;
  creatorName?: string;
  divisionName?: string;
  dueDate?: string;
  completedAt?: string | null;
  cloturedAt?: string | null;
  solution?: string | null;
  // Comptage des sous-missions (performant)
  subMissionsCount?: number;
  // Nouveaux champs pour suivre qui a complété et clôturé
  completedByName?: string | null;
  completedById?: string | null;
  completedByEmail?: string | null;
  cloturedByName?: string | null;
  cloturedById?: string | null;
  cloturedByEmail?: string | null;
  // Champs de satisfaction
  satisfaction?: "satisfait" | "moyen" | "non_satisfait" | null;
  satisfactionComment?: string | null;
  satisfiedAt?: string | null;
  satisfiedByName?: string | null;
  satisfiedBy?: string | null;
  // Dernière assignation
  lastAssignment?: LastAssignment | null;
  updatedAt: string | null;
  deletedAt: string | null;
}

export interface StatCard {
  title: string;
  value: number;
  icon: string;
  textColor: string;
  bgColor: string;
  subText?: string;
}

export interface AllTimeStatCard {
  title: string;
  value: number;
  icon: string;
  textColor: string;
  bgColor: string;
}

export interface MonthlyStat {
  month: number;
  monthName: string;
  total: number;
  completed: number;
  inProgress: number;
  cancelled: number;
  closed: number;
}

export interface Log {
  id: string;
  action: string;
  description: string | null;
  createdAt: string;
  loggableId: string;
  loggableType: string;
  userId: string | null;
  userFullName: string | null;
  userEmail: string | null;
}

export interface DashboardData {
  stats: StatCard[];
  allTimeStats: AllTimeStatCard[];
  inProgressMissions: Mission[];
  completedMissions: Mission[];
  cancelledMissions: Mission[];
  closedMissions: Mission[];
  urgentMissions: Mission[];
  normalMissions: Mission[];
  faibleMissions: Mission[];
  monthlyStats: MonthlyStat[];
  availableYears: number[];
  selectedYear: number | string;
  currentWeekMissions: Mission[];
  weekRange?: { start: string; end: string };
  
  division?: Division | null;
}

export interface CompletionStatus {
  label: string;
  color: "success" | "warning";
  icon: React.ReactNode;
  tooltip: string;
}

export interface DueDateStatus {
  label: string;
  color: "danger" | "warning";
  icon: React.ReactNode;
}

export interface ChipProps {
  color: "warning" | "success" | "danger" | "default" | "accent";
  variant: "soft" | "primary";
  label: string;
  icon: React.ReactNode;
}

export interface SubMissionWithDetails extends SubMission {
  parentMission?: {
    id: string;
    title: string;
    divisionName: string | null;
  };
  createdByUser?: {
    id: string;
    fullName: string;
    email: string;
  };
  completedByUser?: {
    id: string;
    fullName: string;
    email: string;
  };
}

// Type pour la réponse de l'API des sous-missions
export interface SubMissionsApiResponse {
  success: boolean;
  data: SubMission[];
}

// Types pour le modal de changement de statut
export interface StatusChangeModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  missionId: string;
  missionTitle: string;
  currentStatus: string;
  newStatus: string;
  onConfirm: (onSuccess: () => void) => Promise<void>;
}

// Types pour les actions disponibles par statut
export interface AvailableAction {
  label: string;
  value: string;
  icon?: React.ReactNode;
  color?: string;
}

// Type pour le composant MissionActionButtons
export interface MissionActionButtonsProps {
  mission: Mission;
  updatingMissionId?: string | null;
  onStatusChange?: (mission: Mission, newStatus: string) => void;
}

// Type pour le formatage des dates
export interface DueDateInfo {
  formatted: string;
  isPassed: boolean;
}

// Type pour le retour de getDateDiffDetailed
export interface DateDiffDetailed {
  label: string;
  color: "success" | "warning" | "danger" | "default";
  value: string;
}

// Type pour les props du composant WeeklyMissionsSection
export interface WeeklyMissionsSectionProps {
  currentWeekMissions: Mission[];
  weekRange: { start: string; end: string };
  inProgressMissions: Mission[];
  completedMissions: Mission[];
  cancelledMissions: Mission[];
  closedMissions: Mission[];
  urgentMissions: Mission[];
  normalMissions: Mission[];
  faibleMissions: Mission[];
  updatingMissionId: string | null;
  onUpdateMissionStatus?: (
    mission: Mission,
    newStatus: string,
  ) => Promise<void>;
  onRefreshData?: () => Promise<void>;
}

// Type pour la satisfaction
export interface SatisfactionInfo {
  value: "satisfait" | "moyen" | "non_satisfait" | null;
  label: string;
  color: "success" | "warning" | "danger" | "default";
  icon?: React.ReactNode;
}

// Type pour les statistiques annuelles détaillées
export interface YearlyMissionStats {
  total: number;
  enCours: number;
  terminee: number;
  annulee: number;
  cloturee: number;
  urgent: number;
  normal: number;
  faible: number;
  overdue: number;
}

// Type pour les statistiques utilisateurs annuelles
export interface YearlyUserStats {
  total: number;
  actifs: number;
}

// Type pour le taux de clôture
export interface ClosureRate {
  rate: number;
  total: number;
  closed: number;
}

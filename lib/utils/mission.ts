// lib/utils/mission.ts
import React from "react";
import {
  CheckCircle,
  Clock,
  XCircle,
  Archive,
  Target,
  CircleCheckBig,
  CircleX,
  CircleDot,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  CalendarCheck,
  CalendarX,
  Calendar,
} from "lucide-react";
import type { CompletionStatus, DueDateStatus, ChipProps } from "@/types/dashboard";

// Fonction pour vérifier si une mission terminée est en avance ou en retard
export const getCompletionStatus = (
  completedAt: string | undefined | null,
  dueDate: string | undefined | null
): CompletionStatus | null => {
  if (!completedAt) return null;

  const completed = new Date(completedAt);

  if (!dueDate) {
    return {
      label: "Terminée (pas d'échéance)",
      color: "success",
      icon: React.createElement(CircleCheckBig, { className: "w-3 h-3" }),
      tooltip: "Mission terminée sans date d'échéance définie",
    };
  }

  const due = new Date(dueDate);
  const diffTime = due.getTime() - completed.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (completed <= due) {
    return {
      label: `Terminée ${diffDays === 0 ? "le jour même" : `${diffDays}j en avance`}`,
      color: "success",
      icon: React.createElement(ThumbsUp, { className: "w-3 h-3" }),
      tooltip: `Mission terminée ${diffDays === 0 ? "le jour de l'échéance" : `${diffDays} jours avant l'échéance`}`,
    };
  } else {
    const daysLate = Math.floor(
      (completed.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)
    );
    return {
      label: `Terminée avec ${daysLate}j de retard`,
      color: "warning",
      icon: React.createElement(ThumbsDown, { className: "w-3 h-3" }),
      tooltip: `Mission terminée ${daysLate} jours après l'échéance`,
    };
  }
};

// Fonction pour obtenir le statut de l'échéance
export const getDueDateStatus = (
  dueDate: string | undefined,
  status: string
): DueDateStatus | null => {
  if (!dueDate) return null;
  if (status === "terminée" || status === "cloturee") return null;

  const due = new Date(dueDate);
  const now = new Date();
  const diffDays = Math.ceil(
    (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      label: "Échéance dépassée",
      color: "danger",
      icon: React.createElement(CalendarX, { className: "w-3 h-3" }),
    };
  } else if (diffDays === 0) {
    return {
      label: "Échéance aujourd'hui",
      color: "warning",
      icon: React.createElement(Calendar, { className: "w-3 h-3" }),
    };
  } else if (diffDays <= 3) {
    return {
      label: `Échéance dans ${diffDays}j`,
      color: "warning",
      icon: React.createElement(Calendar, { className: "w-3 h-3" }),
    };
  }
  return null;
};

// Obtenir l'icône du statut
export const getStatusIcon = (status: string): React.ReactElement => {
  switch (status) {
    case "terminée":
      return React.createElement(CheckCircle, { className: "w-4 h-4" });
    case "en cours":
      return React.createElement(Clock, { className: "w-4 h-4" });
    case "annulée":
      return React.createElement(XCircle, { className: "w-4 h-4" });
    case "cloturee":
      return React.createElement(Archive, { className: "w-4 h-4" });
    default:
      return React.createElement(Target, { className: "w-4 h-4" });
  }
};

// Configuration des chips pour les statuts
export const getStatusChipProps = (status: string): ChipProps => {
  switch (status) {
    case "en_cours":
      return {
        color: "warning",
        variant: "soft",
        label: "En cours",
        icon: React.createElement(Clock, { className: "w-3 h-3" }),
      };
    case "terminee":
      return {
        color: "success",
        variant: "soft",
        label: "Terminé",
        icon: React.createElement(CircleCheckBig, { className: "w-3 h-3" }),
      };
    case "annulee":
      return {
        color: "danger",
        variant: "soft",
        label: "Annulé",
        icon: React.createElement(CircleX, { className: "w-3 h-3" }),
      };
    case "cloturee":
      return {
        color: "default",
        variant: "soft",
        label: "Clôturé",
        icon: React.createElement(Archive, { className: "w-3 h-3" }),
      };
    default:
      return {
        color: "default",
        variant: "soft",
        label: status,
        icon: React.createElement(CircleDot, { className: "w-3 h-3" }),
      };
  }
};

// Configuration des chips pour les priorités
export const getPriorityChipProps = (priority: string): ChipProps => {
  switch (priority) {
    case "urgent":
      return {
        color: "danger",
        variant: "primary",
        label: "Urgent",
        icon: React.createElement(AlertTriangle, { className: "w-3 h-3" }),
      };
    case "normal":
      return {
        color: "accent",
        variant: "soft",
        label: "Normal",
        icon: React.createElement(CircleDot, { className: "w-3 h-3" }),
      };
    case "faible":
      return {
        color: "default",
        variant: "primary",
        label: "Faible",
        icon: React.createElement(Target, { className: "w-3 h-3" }),
      };
    default:
      return {
        color: "default",
        variant: "soft",
        label: priority,
        icon: React.createElement(CircleDot, { className: "w-3 h-3" }),
      };
  }
};

// Fonction helper pour vérifier si dueDateInfo est un objet
export const isDueDateObject = (
  info: any
): info is { formatted: string; isPassed: boolean } => {
  return info !== "Non définie" && typeof info === "object";
};
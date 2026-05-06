// lib/utils/log.ts
import React from "react";
import { Users, Building2, Ticket, FileText } from "lucide-react";

// Obtenir la couleur d'une action de log
export const getLogActionColor = (action: string) => {
  if (action.includes("created")) return "success";
  if (action.includes("updated")) return "warning";
  if (action.includes("deleted") || action.includes("annul")) return "danger";
  if (action.includes("completed") || action.includes("clotured")) return "accent";
  if (action.includes("login") || action.includes("logout")) return "default";
  return "default";
};

// Obtenir le label d'une action de log
export const getLogActionLabel = (action: string): string => {
  const labels: Record<string, string> = {
    user_login: "Connexion",
    user_logout: "Déconnexion",
    mission_created: "Ticket créé",
    mission_updated: "Ticket modifié",
    mission_deleted: "Ticket supprimé",
    mission_completed: "Ticket terminé",
    mission_clotured: "Ticket clôturé",
    mission_assigned: "Ticket assigné",
    sub_mission_created: "Sous-ticket créé",
    sub_mission_completed: "Sous-ticket terminé",
    user_created: "Utilisateur créé",
    user_updated: "Utilisateur modifié",
    user_deleted: "Utilisateur supprimé",
    division_created: "Division créée",
    division_updated: "Division modifiée",
    division_deleted: "Division supprimée",
  };
  return labels[action] || action.replace(/_/g, " ");
};

// Obtenir l'icône du type de loggable
export const getLoggableTypeIcon = (type: string): React.ReactElement => {
  switch (type) {
    case "users":
      return React.createElement(Users, { className: "w-3 h-3" });
    case "divisions":
      return React.createElement(Building2, { className: "w-3 h-3" });
    case "missions":
      return React.createElement(Ticket, { className: "w-3 h-3" });
    default:
      return React.createElement(FileText, { className: "w-3 h-3" });
  }
};
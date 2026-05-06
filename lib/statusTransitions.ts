// lib/config/statusTransitions.ts
import type { MissionStatus } from "@/drizzle/db/schema";

// Configuration des transitions de statut autorisées
export const allowedTransitions: Record<MissionStatus, MissionStatus[]> = {
  en_cours: ["terminee", "annulee"],
  terminee: ["en_cours", "cloturee", "annulee"],
  annulee: ["en_cours"],
  cloturee: [],
};

// Labels des boutons d'action
export const actionLabels: Record<
  MissionStatus,
  { label: string; icon: string; color: string }
> = {
  terminee: {
    label: "Marquer comme terminée",
    icon: "CheckCircle",
    color: "text-green-600",
  },
  annulee: {
    label: "Annuler le ticket",
    icon: "XCircle",
    color: "text-red-600",
  },
  cloturee: {
    label: "Clôturer le ticket",
    icon: "Archive",
    color: "text-gray-600",
  },
  en_cours: {
    label: "Remettre en cours",
    icon: "RotateCcw",
    color: "text-yellow-600",
  },
};

// Obtenir les actions disponibles pour un statut
export function getAvailableActions(
  currentStatus: MissionStatus,
): MissionStatus[] {
  return allowedTransitions[currentStatus] || [];
}

// Vérifier si une action est disponible
export function isActionAvailable(
  currentStatus: MissionStatus,
  targetStatus: MissionStatus,
): boolean {
  return allowedTransitions[currentStatus]?.includes(targetStatus) || false;
}

// Mapping entre l'affichage utilisateur et les valeurs BDD
export const statusMapping: Record<string, MissionStatus> = {
  en_cours: "en_cours",
  "en cours": "en_cours",
  terminée: "terminee",
  terminer: "terminee",
  terminee: "terminee",
  annulée: "annulee",
  annuler: "annulee",
  annulee: "annulee",
  clôturée: "cloturee",
  cloturée: "cloturee",
  cloturee: "cloturee",
};

// Mapping inverse pour l'affichage
export const displayStatus: Record<MissionStatus, string> = {
  en_cours: "En cours",
  terminee: "Terminée",
  annulee: "Annulée",
  cloturee: "Clôturée",
};

// Normaliser un statut (convertir la valeur utilisateur en valeur BDD)
export function normalizeStatus(status: string): MissionStatus | null {
  const normalized = statusMapping[status.toLowerCase()];
  return normalized || null;
}

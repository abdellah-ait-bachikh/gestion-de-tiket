// components/dashboard/RecentActivitiesSection.tsx
"use client";

import React from "react";
import Link from "next/link";
import { 
  FileText, 
  Eye, 
  Clock, 
  CheckCircle, 
  Archive, 
  XCircle, 
  RotateCcw,
  UserPlus,
  UserMinus,
  UserCheck,
  Building2,
  PlusCircle,
  Trash2,
  RefreshCw,
  LogIn,
  LogOut,
  AlertCircle
} from "lucide-react";
import { Card, Chip, Tooltip } from "@heroui/react";
import type { Log } from "@/types/dashboard";
import { formatLogDateTime } from "@/lib/utils/date";

// Configuration des actions de log avec leurs couleurs et icônes
const logActionConfig: Record<string, { label: string; color: "accent" | "default" | "success" | "warning" | "danger" }> = {
  // Connexion / Déconnexion
  user_login: { label: "Connexion", color: "success" },
  user_logout: { label: "Déconnexion", color: "default" },
  
  // Actions sur les missions
  mission_created: { label: "Mission créée", color: "success" },
  mission_updated: { label: "Mission modifiée", color: "warning" },
  mission_deleted: { label: "Mission supprimée", color: "danger" },
  mission_completed: { label: "Mission terminée", color: "success" },
  mission_clotured: { label: "Mission clôturée", color: "accent" },
  mission_cancelled: { label: "Mission annulée", color: "danger" },
  mission_reactivated: { label: "Mission réactivée", color: "warning" },
  mission_assigned: { label: "Mission assignée", color: "accent" },
  mission_unassigned: { label: "Mission désassignée", color: "warning" },
  
  // Actions sur les sous-missions
  sub_mission_created: { label: "Sous-ticket créé", color: "success" },
  sub_mission_updated: { label: "Sous-ticket modifié", color: "warning" },
  sub_mission_deleted: { label: "Sous-ticket supprimé", color: "danger" },
  sub_mission_completed: { label: "Sous-ticket terminé", color: "success" },
  sub_mission_cancelled: { label: "Sous-ticket annulé", color: "danger" },
  sub_mission_reactivated: { label: "Sous-ticket réactivé", color: "warning" },
  
  // Actions sur les utilisateurs
  user_created: { label: "Utilisateur créé", color: "success" },
  user_updated: { label: "Utilisateur modifié", color: "warning" },
  user_deleted: { label: "Utilisateur supprimé", color: "danger" },
  
  // Actions sur les divisions
  division_created: { label: "Division créée", color: "success" },
  division_updated: { label: "Division modifiée", color: "warning" },
  division_deleted: { label: "Division supprimée", color: "danger" },
};

// Configuration par défaut
const defaultConfig = { 
  label: "Action", 
  color: "default" as const
};

// Obtenir la configuration d'une action
const getLogActionConfig = (action: string) => {
  return logActionConfig[action] || defaultConfig;
};

// Obtenir l'icône du type d'entité pour l'affichage
const getLoggableTypeIcon = (type: string) => {
  switch (type) {
    case "missions":
      return <FileText className="w-3 h-3" />;
    case "sub_missions":
      return <FileText className="w-3 h-3" />;
    case "users":
      return <UserCheck className="w-3 h-3" />;
    case "divisions":
      return <Building2 className="w-3 h-3" />;
    default:
      return <FileText className="w-3 h-3" />;
  }
};

// Formatter le type d'entité pour l'affichage
const formatLoggableType = (type: string) => {
  switch (type) {
    case "missions":
      return "Ticket";
    case "sub_missions":
      return "Sous-ticket";
    case "users":
      return "Utilisateur";
    case "divisions":
      return "Division";
    default:
      return type;
  }
};

interface RecentActivitiesSectionProps {
  recentLogs: Log[];
}

const RecentActivitiesSection: React.FC<RecentActivitiesSectionProps> = ({
  recentLogs,
}) => {
  const getLogLink = (log: Log): string => {
    switch (log.loggableType) {
      case "users":
        return `/dashboard/users/${log.loggableId}`;
      case "divisions":
        return `/dashboard/divisions/${log.loggableId}`;
      case "missions":
      case "sub_missions":
        return `/dashboard/missions/${log.loggableId}`;
      default:
        return `/dashboard/logs/${log.id}`;
    }
  };

  // Fonction pour formater le temps relatif
  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    return formatLogDateTime(dateString);
  };

  return (
    <Card className=" overflow-hidden mb-6">
      <Card className="border-b border-gray-200 dark:border-zinc-800 px-4 py-3 bg-gray-50 dark:bg-zinc-800/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-accent" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Dernières activités
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Chip color="accent" variant="soft" size="sm">
              <Clock className="w-3 h-3" />
              <Chip.Label>24h</Chip.Label>
            </Chip>
            <Chip color="accent" variant="soft" size="sm">
              {recentLogs.length} événement(s)
            </Chip>
          </div>
        </div>
      </Card>

      <div className="divide-y divide-gray-200 dark:divide-zinc-800 max-h-[500px] overflow-y-auto">
        {recentLogs.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
            <p>Aucune activité dans les dernières 24 heures</p>
            <p className="text-xs mt-1 text-gray-400 dark:text-gray-500">
              Les activités apparaîtront ici lorsqu'elles seront disponibles
            </p>
          </div>
        ) : (
          recentLogs.map((log) => {
            const href = getLogLink(log);
            const actionConfig = getLogActionConfig(log.action);

            return (
              <Link
                key={log.id}
                href={href}
                className="block p-4 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Chip pour l'action */}
                      <Chip color={actionConfig.color} variant="soft" size="sm">
                        {getLoggableTypeIcon(log.loggableType)}
                        <Chip.Label>{actionConfig.label}</Chip.Label>
                      </Chip>

                      {/* Temps relatif */}
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-400">
                          {formatRelativeTime(log.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Description de l'action */}
                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 line-clamp-2">
                      {log.description || `Action effectuée sur ${log.loggableType}`}
                    </p>

                    {/* Utilisateur qui a fait l'action */}
                    {log.userFullName && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <UserCheck className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          par <span className="font-medium text-gray-700 dark:text-gray-300">{log.userFullName}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Bouton voir détails */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Tooltip delay={0}>
                      <Tooltip.Trigger>
                        <div className="p-2 rounded-lg text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer">
                          <Eye className="w-4 h-4" />
                        </div>
                      </Tooltip.Trigger>
                      <Tooltip.Content showArrow>
                        <Tooltip.Arrow />
                        <p>Voir le détail</p>
                      </Tooltip.Content>
                    </Tooltip>
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>

      <div className="flex justify-center p-4 pt-2 border-t border-gray-200 dark:border-zinc-800">
        <Link
          href="/dashboard/logs"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
        >
          Voir tous les journaux
          <FileText className="w-4 h-4" />
        </Link>
      </div>
    </Card>
  );
};

export default RecentActivitiesSection;
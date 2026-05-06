// components/dashboard/AdminMissionRowTab.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  XCircle,
  Eye,
  Calendar,
  CalendarX,
  CalendarCheck,
  RotateCcw,
  AlertCircle,
  User,
  UserCheck,
  Building2,
} from "lucide-react";
import { Chip, Button, Tooltip } from "@heroui/react";
import type { Mission } from "@/types/dashboard";
import {
  formatDateTime,
  formatDueDate,
  getCreationToDueDateDiff,
  getDateTimeDiffDetailed,
} from "@/lib/utils/date";
import {
  getCompletionStatus,
  getDueDateStatus,
  getStatusIcon,
  getStatusChipProps,
  getPriorityChipProps,
  isDueDateObject,
} from "@/lib/utils/mission";
import type { MissionStatus } from "@/drizzle/db/schema";

interface AdminMissionRowTabProps {
  mission: Mission;
  updatingMissionId: string | null;
  onStatusChange: (mission: Mission, newStatus: MissionStatus) => void;
  onDelete?: (id: string) => Promise<void>;
  selectedYear: number;
}

const AdminMissionRowTab = ({
  mission,
  updatingMissionId,
  onStatusChange,
  onDelete,
  selectedYear,
}: AdminMissionRowTabProps) => {
  const formatSatisfactionDateTime = (dateString: string | null | undefined) => {
    if (!dateString) return "Date inconnue";
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getSatisfactionColor = (satisfaction: string | null | undefined) => {
    if (satisfaction === "satisfait") return "success";
    if (satisfaction === "moyen") return "warning";
    if (satisfaction === "non_satisfait") return "danger";
    return "default";
  };

  const getSatisfactionLabel = (satisfaction: string | null | undefined) => {
    if (satisfaction === "satisfait") return "😊 Satisfait";
    if (satisfaction === "moyen") return "😐 Moyen";
    if (satisfaction === "non_satisfait") return "😞 Non satisfait";
    return "";
  };

  const DateWithDelayTooltip = ({
    date,
    compareToDate,
    label,
    icon: Icon,
    iconColor,
  }: {
    date: string | null | undefined;
    compareToDate?: string | null | undefined;
    label: string;
    icon: React.ElementType;
    iconColor?: string;
  }) => {
    if (!date) return null;
    const delay = compareToDate ? getDateTimeDiffDetailed(compareToDate, date) : null;
    return (
      <Tooltip delay={0}>
        <Tooltip.Trigger>
          <div className="flex items-center gap-1 cursor-help">
            <Icon className={`w-3 h-3 ${iconColor || "text-gray-400"}`} />
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {label}: {formatDateTime(date)}
            </p>
          </div>
        </Tooltip.Trigger>
        <Tooltip.Content showArrow>
          <Tooltip.Arrow />
          <div className="px-2 py-1">
            {delay ? <p className="text-sm">{delay}</p> : <p className="text-sm">{formatDateTime(date)}</p>}
          </div>
        </Tooltip.Content>
      </Tooltip>
    );
  };

  const MissionDates = () => {
    const creationToDueDiff = getCreationToDueDateDiff(mission.createdAt, mission.dueDate);
    const dueDateInfo = mission.dueDate ? formatDueDate(mission.dueDate) : null;
    const isDueDateObjectValue = dueDateInfo && isDueDateObject(dueDateInfo);

    return (
      <div className="flex flex-wrap gap-3 mt-2">
        <DateWithDelayTooltip date={mission.createdAt} label="Créé le" icon={Calendar} iconColor="text-blue-500" />

        {mission.dueDate && isDueDateObjectValue && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <div className="flex items-center gap-1 cursor-help">
                {dueDateInfo.isPassed ? (
                  <CalendarX className="w-3 h-3 text-red-500" />
                ) : (
                  <Calendar className="w-3 h-3 text-orange-500" />
                )}
                <p className={`text-xs ${dueDateInfo.isPassed ? "text-red-500 dark:text-red-400 font-medium" : "text-orange-600 dark:text-orange-400"}`}>
                  Échéance: {dueDateInfo.formatted}
                  {dueDateInfo.isPassed && <span className="ml-1">(Dépassée)</span>}
                </p>
              </div>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow>
              <Tooltip.Arrow />
              <div className="px-2 py-1">
                <p className="text-sm">{creationToDueDiff || "Délai entre création et échéance"}</p>
              </div>
            </Tooltip.Content>
          </Tooltip>
        )}

        {!mission.dueDate && (
          <div className="flex items-center gap-1">
            <CalendarX className="w-3 h-3 text-gray-400" />
            <p className="text-xs text-gray-400">Pas de date d'échéance</p>
          </div>
        )}

        {mission.completedAt && (
          <DateWithDelayTooltip date={mission.completedAt} compareToDate={mission.createdAt} label="Terminé le" icon={CalendarCheck} iconColor="text-green-500" />
        )}
      </div>
    );
  };

  const AssignmentInfo = () => {
    const assignedTo = mission.completedByName || mission.lastAssignment?.userFullName;
    const isCompleted = mission.status === "terminee" || mission.status === "cloturee";

    if (!assignedTo) {
      return (
        <div className="mt-2">
          <Chip color="warning" variant="soft" size="sm">
            <UserCheck className="w-3 h-3" />
            <Chip.Label>Non assignée</Chip.Label>
          </Chip>
        </div>
      );
    }

    return (
      <div className="mt-2">
        <Chip color={isCompleted ? "success" : "accent"} variant="soft" size="sm">
          <UserCheck className="w-3 h-3" />
          <Chip.Label>
            {isCompleted ? "Complété par: " : "Assigné à: "}{assignedTo}
          </Chip.Label>
        </Chip>
      </div>
    );
  };

  // 🔥 ADMIN : Seulement Annuler et Remettre en cours
  const getAdminAvailableActions = (status: string): string[] => {
    switch (status) {
      case "en_cours":
        return ["annulee"];
      case "annulee":
        return ["en_cours"];
      case "terminee":
        return ["en_cours"];
      case "cloturee":
        return ["en_cours"];
      default:
        return [];
    }
  };

  const MissionActionButtons = () => {
    const currentStatus = mission.status as MissionStatus;
    const availableActions = getAdminAvailableActions(currentStatus);

    return (
      <div className="flex items-center gap-2">
        <Tooltip delay={0}>
          <Tooltip.Trigger>
            <Link
              href={`/dashboard/missions/${mission.id}`}
              className="p-2 rounded-lg text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
            >
              <Eye className="w-4 h-4" />
            </Link>
          </Tooltip.Trigger>
          <Tooltip.Content showArrow>
            <Tooltip.Arrow />
            <p>Voir détails</p>
          </Tooltip.Content>
        </Tooltip>

        {/* Bouton Annuler */}
        {availableActions.includes("annulee") && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                onPress={() => onStatusChange(mission, "annulee")}
                isPending={updatingMissionId === mission.id}
              >
                {updatingMissionId !== mission.id && <XCircle className="w-4 h-4" />}
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow>
              <Tooltip.Arrow />
              <p>Annuler le ticket</p>
            </Tooltip.Content>
          </Tooltip>
        )}

        {/* Bouton Remettre en cours */}
        {availableActions.includes("en_cours") && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="text-yellow-600 hover:text-yellow-700 dark:text-yellow-400 dark:hover:text-yellow-300"
                onPress={() => onStatusChange(mission, "en_cours")}
                isPending={updatingMissionId === mission.id}
              >
                {updatingMissionId !== mission.id && <RotateCcw className="w-4 h-4" />}
              </Button>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow>
              <Tooltip.Arrow />
              <p>Remettre en cours</p>
            </Tooltip.Content>
          </Tooltip>
        )}
      </div>
    );
  };

  const dueDateStatus = getDueDateStatus(mission.dueDate, mission.status);
  const completionStatus = getCompletionStatus(mission.completedAt, mission.dueDate);
  const statusChip = getStatusChipProps(mission.status);

  return (
    <div className="p-4 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            {getStatusIcon(mission.status)}
            <Link
              href={`/dashboard/missions/${mission.id}`}
              className="font-medium text-gray-900 dark:text-gray-100 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
            >
              {mission.title}
            </Link>
            <Chip color={getPriorityChipProps(mission.priority).color} variant="soft" size="sm">
              {getPriorityChipProps(mission.priority).icon}
              <Chip.Label>{getPriorityChipProps(mission.priority).label}</Chip.Label>
            </Chip>

            {mission.status === "en_cours" && dueDateStatus && (
              <Chip color={dueDateStatus.color} variant="soft" size="sm">
                {dueDateStatus.icon}
                <Chip.Label>{dueDateStatus.label}</Chip.Label>
              </Chip>
            )}

            {mission.status === "terminee" && completionStatus && (
              <Tooltip delay={0}>
                <Tooltip.Trigger>
                  <Chip color={completionStatus.color} variant="soft" size="sm">
                    {completionStatus.icon}
                    <Chip.Label>{completionStatus.label}</Chip.Label>
                  </Chip>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <div className="max-w-xs px-1 py-1.5">
                    <p className="text-sm">{completionStatus.tooltip}</p>
                  </div>
                </Tooltip.Content>
              </Tooltip>
            )}

            {mission.status !== "en_cours" && mission.status !== "terminee" && (
              <Chip color={statusChip.color} variant={statusChip.variant} size="sm">
                {statusChip.icon}
                <Chip.Label>{statusChip.label}</Chip.Label>
              </Chip>
            )}
          </div>

          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
            {mission.description}
          </p>

          <div className="flex flex-wrap gap-3 mt-2">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3 text-blue-500" />
              <p className="text-xs text-blue-600 dark:text-blue-400">
                Créé par: {mission.creatorName || "Admin"}
              </p>
            </div>
            {mission.divisionName && (
              <div className="flex items-center gap-1">
                <Building2 className="w-3 h-3 text-purple-500" />
                <p className="text-xs text-purple-600 dark:text-purple-400">
                  Division: {mission.divisionName}
                </p>
              </div>
            )}
          </div>

          <MissionDates />
          <AssignmentInfo />
        </div>

        <MissionActionButtons />
      </div>
    </div>
  );
};

export default AdminMissionRowTab;
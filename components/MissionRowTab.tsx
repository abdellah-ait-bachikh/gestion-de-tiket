// components/dashboard/MissionRowTab.tsx
"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle,
  XCircle,
  Archive,
  Eye,
  Calendar,
  CalendarX,
  CalendarCheck,
  RotateCcw,
  AlertCircle,
  User,
  UserCheck,
  Building2,
  Trash2,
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
import DeleteButton from "@/components/DeleteButton";
import { getAvailableActions } from "@/lib/statusTransitions";
import type { MissionStatus, UserRole } from "@/drizzle/db/schema";
import RestoreButton from "./RestoreButton";

interface MissionRowTabProps {
  mission: Mission;
  updatingMissionId: string | null;
  onStatusChange: (mission: Mission, newStatus: MissionStatus) => void;
  onDelete?: (id: string) => Promise<void>;
  showFinalizedBadge?: boolean;
  selectedYear: number;
  onRestore?: (mission: Mission) => void;
  userRole?: "super_admin" | "admin" | "employe"; 
}

const MissionRowTab = ({
  mission,
  updatingMissionId,
  onStatusChange,
  onDelete,
  showFinalizedBadge = false,
  selectedYear,
  onRestore,userRole="super_admin"
}: MissionRowTabProps) => {
  const formatSatisfactionDateTime = (
    dateString: string | null | undefined,
  ) => {
    const isDeleted = !!mission.deletedAt;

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
    const delay = compareToDate
      ? getDateTimeDiffDetailed(compareToDate, date)
      : null;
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
            {delay ? (
              <p className="text-sm">{delay}</p>
            ) : (
              <p className="text-sm">{formatDateTime(date)}</p>
            )}
          </div>
        </Tooltip.Content>
      </Tooltip>
    );
  };

  const MissionDates = () => {
    const creationToDueDiff = getCreationToDueDateDiff(
      mission.createdAt,
      mission.dueDate,
    );
    const dueDateInfo = mission.dueDate ? formatDueDate(mission.dueDate) : null;
    const isDueDateObjectValue = dueDateInfo && isDueDateObject(dueDateInfo);

    return (
      <div className="flex flex-wrap gap-3 mt-2">
        <DateWithDelayTooltip
          date={mission.createdAt}
          label="Créé le"
          icon={Calendar}
          iconColor="text-blue-500"
        />

        {mission.dueDate && isDueDateObjectValue && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <div className="flex items-center gap-1 cursor-help">
                {dueDateInfo.isPassed ? (
                  <CalendarX className="w-3 h-3 text-red-500" />
                ) : (
                  <Calendar className="w-3 h-3 text-orange-500" />
                )}
                <p
                  className={`text-xs ${dueDateInfo.isPassed ? "text-red-500 dark:text-red-400 font-medium" : "text-orange-600 dark:text-orange-400"}`}
                >
                  Échéance: {dueDateInfo.formatted}
                  {dueDateInfo.isPassed && (
                    <span className="ml-1">(Dépassée)</span>
                  )}
                </p>
              </div>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow>
              <Tooltip.Arrow />
              <div className="px-2 py-1">
                <p className="text-sm">
                  {creationToDueDiff || "Délai entre création et échéance"}
                </p>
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
          <DateWithDelayTooltip
            date={mission.completedAt}
            compareToDate={mission.createdAt}
            label="Terminé le"
            icon={CalendarCheck}
            iconColor="text-green-500"
          />
        )}

        {mission.cloturedAt && (
          <DateWithDelayTooltip
            date={mission.cloturedAt}
            compareToDate={mission.completedAt || mission.createdAt}
            label="Clôturé le"
            icon={Archive}
            iconColor="text-gray-500"
          />
        )}

        {mission.satisfiedAt && (
          <DateWithDelayTooltip
            date={mission.satisfiedAt}
            compareToDate={mission.completedAt || mission.cloturedAt}
            label="Satisfaction le"
            icon={UserCheck}
            iconColor="text-purple-500"
          />
        )}

        {mission.deletedAt && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <div className="flex items-center gap-1 cursor-help">
                <Trash2 className="w-3 h-3 text-red-500" />
                <p className="text-xs text-red-500 dark:text-red-400 font-medium">
                  Supprimé le: {formatDateTime(mission.deletedAt)}
                </p>
              </div>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow>
              <Tooltip.Arrow />
              <div className="px-2 py-1">
                <p className="text-sm">
                  Cette mission a été supprimée du système
                </p>
                {mission.completedAt && (
                  <p className="text-xs text-gray-400 mt-1">
                    Était terminée le: {formatDateTime(mission.completedAt)}
                  </p>
                )}
              </div>
            </Tooltip.Content>
          </Tooltip>
        )}
      </div>
    );
  };

  const AssignmentInfo = () => {
    const assignedTo =
      mission.completedByName || mission.lastAssignment?.userFullName;
    const isCompleted =
      mission.status === "terminee" || mission.status === "cloturee";
    const hasAssignment = !!assignedTo;

    if (!hasAssignment) {
      return (
        <div className="mt-2">
          <Chip color="warning" variant="soft" size="sm">
            <UserCheck className="w-3 h-3" />
            <Chip.Label>Non assignée</Chip.Label>
          </Chip>
        </div>
      );
    }

    if (isCompleted) {
      const doneDate = mission.lastAssignment?.doneAt;
      return (
        <div className="mt-2">
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Chip color="success" variant="soft" size="sm">
                <UserCheck className="w-3 h-3" />
                <Chip.Label>
                  Complété par: {assignedTo}
                  {doneDate && (
                    <span className="ml-1 text-gray-500">
                      ({formatDateTime(doneDate)})
                    </span>
                  )}
                </Chip.Label>
              </Chip>
            </Tooltip.Trigger>
            <Tooltip.Content showArrow>
              <Tooltip.Arrow />
              <div className="px-2 py-1">
                <p className="text-sm font-semibold">Détails de complétion</p>
                <p className="text-xs">Employé: {assignedTo}</p>
                {doneDate && (
                  <p className="text-xs">Date: {formatDateTime(doneDate)}</p>
                )}
              </div>
            </Tooltip.Content>
          </Tooltip>
        </div>
      );
    }

    return (
      <div className="mt-2">
        <Tooltip delay={0}>
          <Tooltip.Trigger>
            <Chip color="accent" variant="soft" size="sm">
              <UserCheck className="w-3 h-3" />
              <Chip.Label>Assigné à: {assignedTo}</Chip.Label>
            </Chip>
          </Tooltip.Trigger>
          <Tooltip.Content showArrow>
            <Tooltip.Arrow />
            <p>Employé actuellement assigné à cette mission</p>
          </Tooltip.Content>
        </Tooltip>
      </div>
    );
  };
// ✅ AJOUTER CETTE FONCTION AVANT MissionActionButtons
const getAvailableActionsByRole = (status: MissionStatus, role: UserRole): string[] => {
  const allActions = getAvailableActions(status);

  switch (role) {
    case "super_admin":
      return allActions;

    case "admin":
      const adminAllowed: Record<string, string[]> = {
        en_cours: ["annulee"],
        annulee: ["en_cours"],
        terminee: ["en_cours"],
        cloturee: ["en_cours"],
      };
      return adminAllowed[status] || [];

    case "employe":
      const employeAllowed: Record<string, string[]> = {
        en_cours: ["terminee"],
        terminee: ["en_cours"],
      };
      return employeAllowed[status] || [];

    default:
      return [];
  }
};
 const MissionActionButtons = () => {
    const currentStatus = mission.status as MissionStatus;
    const isDeleted = !!mission.deletedAt;
    // ✅ UTILISER getAvailableActionsByRole au lieu de getAvailableActions
    const availableActions = getAvailableActionsByRole(currentStatus, userRole);

    return (
      <div className="flex items-center gap-2">
        {/* Bouton Voir - toujours présent pour tous */}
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

        {/* ✅ Restaurer - SUPER ADMIN seulement, si mission supprimée */}
        {isDeleted && userRole === "super_admin" && onRestore && (
          <RestoreButton
            entityId={mission.id}
            entityName={mission.title}
            entityType="Mission"
            onRestore={async () => {
              if (onRestore) await onRestore(mission);
            }}
            size="sm"
            isIconOnly={true}
            variant="ghost"
            className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
          />
        )}

        {/* Si la mission n'est PAS supprimée */}
        {!isDeleted && (
          <>
            {/* ✅ Terminer - SUPER ADMIN et EMPLOYE */}
            {availableActions.includes("terminee") && (
              <Tooltip delay={0}>
                <Tooltip.Trigger>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                    onPress={() => onStatusChange(mission, "terminee")}
                    isPending={updatingMissionId === mission.id}
                  >
                    {updatingMissionId !== mission.id && (
                      <CheckCircle className="w-4 h-4" />
                    )}
                  </Button>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <p>Marquer comme terminée</p>
                </Tooltip.Content>
              </Tooltip>
            )}

            {/* ✅ Remettre en cours - SUPER ADMIN, ADMIN et EMPLOYE */}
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
                    {updatingMissionId !== mission.id && (
                      <RotateCcw className="w-4 h-4" />
                    )}
                  </Button>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <p>Remettre en cours</p>
                </Tooltip.Content>
              </Tooltip>
            )}

            {/* ✅ Annuler - SUPER ADMIN et ADMIN seulement */}
            {availableActions.includes("annulee") && userRole !== "employe" && (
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
                    {updatingMissionId !== mission.id && (
                      <XCircle className="w-4 h-4" />
                    )}
                  </Button>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <p>Annuler le ticket</p>
                </Tooltip.Content>
              </Tooltip>
            )}

            {/* ✅ Clôturer - SUPER ADMIN seulement */}
            {availableActions.includes("cloturee") && userRole === "super_admin" && (
              <Tooltip delay={0}>
                <Tooltip.Trigger>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    className="text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                    onPress={() => onStatusChange(mission, "cloturee")}
                    isPending={updatingMissionId === mission.id}
                  >
                    {updatingMissionId !== mission.id && (
                      <Archive className="w-4 h-4" />
                    )}
                  </Button>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <p>Clôturer le ticket</p>
                </Tooltip.Content>
              </Tooltip>
            )}

            {/* ✅ Supprimer - SUPER ADMIN seulement, mission annulée */}
            {currentStatus === "annulee" && userRole === "super_admin" && onDelete && !isDeleted && (
              <DeleteButton
                entityId={mission.id}
                entityName={mission.title}
                entityType="Ticket"
                onDelete={onDelete}
                size="sm"
                isIconOnly={true}
                variant="danger-soft"
                selectedYear={selectedYear} 
              />
            )}
          </>
        )}
      </div>
    );
  };

  const dueDateStatus = getDueDateStatus(mission.dueDate, mission.status);
  const completionStatus = getCompletionStatus(
    mission.completedAt,
    mission.dueDate,
  );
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
            <Chip
              color={getPriorityChipProps(mission.priority).color}
              variant="soft"
              size="sm"
            >
              {getPriorityChipProps(mission.priority).icon}
              <Chip.Label>
                {getPriorityChipProps(mission.priority).label}
              </Chip.Label>
            </Chip>

            {/* Status specific chips */}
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
              <Chip
                color={statusChip.color}
                variant={statusChip.variant}
                size="sm"
              >
                {statusChip.icon}
                <Chip.Label>{statusChip.label}</Chip.Label>
              </Chip>
            )}

            {/* Badge for cancelled missions that were completed */}
            {mission.status === "annulee" && mission.completedAt && (
              <Chip color="warning" variant="soft" size="sm">
                <CheckCircle className="w-3 h-3" />
                <Chip.Label>Était terminée</Chip.Label>
              </Chip>
            )}

            {mission.solution && (
              <Tooltip delay={0}>
                <Tooltip.Trigger>
                  <Chip
                    color="success"
                    variant="soft"
                    size="sm"
                    className="cursor-help"
                  >
                    <AlertCircle className="w-3 h-3" />
                    <Chip.Label>Solution</Chip.Label>
                  </Chip>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <div className="max-w-md px-3 py-2">
                    <p className="font-semibold text-sm mb-1">
                      Solution apportée :
                    </p>
                    <p className="text-sm whitespace-pre-wrap">
                      {mission.solution}
                    </p>
                  </div>
                </Tooltip.Content>
              </Tooltip>
            )}

            {mission.satisfaction && (
              <Tooltip delay={0}>
                <Tooltip.Trigger>
                  <Chip
                    color={getSatisfactionColor(mission.satisfaction)}
                    variant="soft"
                    size="sm"
                  >
                    {getSatisfactionLabel(mission.satisfaction)}
                  </Chip>
                </Tooltip.Trigger>
                <Tooltip.Content showArrow>
                  <Tooltip.Arrow />
                  <div className="px-3 py-2">
                    <p className="text-xs font-semibold mb-1">Évaluation</p>
                    <p className="text-sm">
                      {mission.satisfaction === "satisfait"
                        ? "Client satisfait"
                        : mission.satisfaction === "moyen"
                          ? "Satisfaction moyenne"
                          : "Client non satisfait"}
                    </p>
                    {mission.satisfiedByName && (
                      <p className="text-xs text-gray-500 mt-2">
                        Par: {mission.satisfiedByName}
                      </p>
                    )}
                    {mission.satisfiedAt && (
                      <p className="text-xs text-gray-500">
                        Le: {formatSatisfactionDateTime(mission.satisfiedAt)}
                      </p>
                    )}
                    {mission.satisfactionComment && (
                      <p className="text-xs text-gray-500 mt-2 italic border-t pt-1">
                        "{mission.satisfactionComment}"
                      </p>
                    )}
                  </div>
                </Tooltip.Content>
              </Tooltip>
            )}
          </div>

          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
            {mission.description}
          </p>

          {/* Creator and division info */}
          <div className="flex flex-wrap gap-3 mt-2">
            <div className="flex items-center gap-1">
              <User className="w-3 h-3 text-blue-500" />
              <p className="text-xs text-blue-600 dark:text-blue-400">
                Créé par: {mission.creatorName || "Admin"}
              </p>
            </div>
            {mission.completedByName && mission.status === "annulee" && (
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-500" />
                <p className="text-xs text-green-600 dark:text-green-400">
                  Avait été complété par: {mission.completedByName}
                </p>
              </div>
            )}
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

        <div className="flex items-center gap-2">
          {showFinalizedBadge ? (
            <>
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
              <span className="text-xs text-gray-500 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800">
                Finalisé
              </span>
            </>
          ) : (
            <MissionActionButtons />
          )}
        </div>
      </div>
    </div>
  );
};

export default MissionRowTab;

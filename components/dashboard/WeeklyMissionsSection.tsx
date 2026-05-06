// components/dashboard/WeeklyMissionsSection.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Clock,
  ListTodo,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Archive,
  Eye,
  Calendar,
  CalendarX,
  CalendarCheck,
  RotateCcw,
  CircleDot,
  Target,
  AlertCircle,
  User,
  UserCheck,
  UserX,
  FileCheck,
  FileX,
  Timer,
  Hourglass,
  Building2,
} from "lucide-react";
import { Chip, Tabs, Button, Tooltip, toast, Card } from "@heroui/react";
import type { Mission } from "@/types/dashboard";
import {
  formatDateTime,
  formatDueDate,
  getCreationToDueDateDiff,
  getDateDiffDetailed,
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
import { StatusChangeModal } from "../StatusChangeModal";
import { getAvailableActions } from "@/lib/statusTransitions";
import type { MissionStatus } from "@/drizzle/db/schema";
import MissionRowTab from "../MissionRowTab";
import { useAppDispatch } from "@/store/hooks";
import { deleteMissionThunk } from "@/store/slices/dashboardSlice";
interface WeeklyMissionsSectionProps {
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
  onStatusChange: (mission: Mission, newStatus: MissionStatus) => void; // AJOUT
  onDelete?: (missionId: string) => Promise<void> | void; 
  selectedYear: number;
  onRestore?: (mission: Mission) => Promise<void>;
  userRole?: "super_admin" | "admin" | "employe";
}

const WeeklyMissionsSection = ({
  currentWeekMissions,
  weekRange,
  inProgressMissions,
  completedMissions,
  cancelledMissions,
  closedMissions,
  urgentMissions,
  normalMissions,
  faibleMissions,
  updatingMissionId,
  onStatusChange,
  selectedYear,
  onRestore,
  userRole = "super_admin",
}: WeeklyMissionsSectionProps) => {
  const dispatch = useAppDispatch();

  const formatSatisfactionDateTime = (
    dateString: string | null | undefined,
  ) => {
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

  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    mission: Mission | null;
    newStatus: MissionStatus;
  }>({
    isOpen: false,
    mission: null,
    newStatus: "en_cours",
  });

  const handleStatusChange = (mission: Mission, newStatus: MissionStatus) => {
    setStatusModal({
      isOpen: true,
      mission,
      newStatus,
    });
  };

  // Dans WeeklyMissionsSection.tsx
  // Dans WeeklyMissionsSection.tsx
  const handleConfirmStatusChange = async () => {
    if (!statusModal.mission) return;

    const mission = statusModal.mission;
    const newStatus = statusModal.newStatus;

    try {
      // Appeler la fonction de mise à jour et attendre le résultat
      await onStatusChange(mission, newStatus);

      // Retourner un succès pour que le modal se ferme
      return { success: true };
    } catch (error) {
      console.error("Error updating status:", error);
      // Propager l'erreur pour que le modal reste ouvert
      throw error;
    }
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

  // Composant pour afficher une date avec tooltip de délai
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

  // Composant pour les actions d'une mission
  const MissionActionButtons = ({ mission, onDelete }: { mission: Mission; onDelete?: (missionId: string) => Promise<void> | void }) => {
    const currentStatus = mission.status as MissionStatus;
    const availableActions = getAvailableActions(currentStatus);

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

        {availableActions.includes("terminee") && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                onPress={() => handleStatusChange(mission, "terminee")}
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

        {availableActions.includes("en_cours") && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="text-yellow-600 hover:text-yellow-700 dark:text-yellow-400 dark:hover:text-yellow-300"
                onPress={() => handleStatusChange(mission, "en_cours")}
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

        {availableActions.includes("annulee") && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                onPress={() => handleStatusChange(mission, "annulee")}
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

        {availableActions.includes("cloturee") && (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                className="text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                onPress={() => handleStatusChange(mission, "cloturee")}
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

       {currentStatus === "annulee" && onDelete && (
        <DeleteButton
          entityId={mission.id}
          entityName={mission.title}
          entityType="Ticket"
          onDelete={async (id) => {
            await onDelete(id);
          }}
          size="sm"
          isIconOnly={true}
          variant="danger-soft"
        />
      )}
      </div>
    );
  };

  // Composant pour afficher toutes les dates d'une mission
  const MissionDates = ({ mission }: { mission: Mission }) => {
    const creationToDueDiff = getCreationToDueDateDiff(
      mission.createdAt,
      mission.dueDate,
    );
    const dueDateInfo = mission.dueDate ? formatDueDate(mission.dueDate) : null;
    const isDueDateObjectValue = dueDateInfo && isDueDateObject(dueDateInfo);

    return (
      <div className="flex flex-wrap gap-3 mt-2">
        {/* Date de création */}
        <DateWithDelayTooltip
          date={mission.createdAt}
          label="Créé le"
          icon={Calendar}
          iconColor="text-blue-500"
        />

        {/* Date d'échéance */}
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

        {/* Date de complétion */}
        {mission.completedAt && (
          <DateWithDelayTooltip
            date={mission.completedAt}
            compareToDate={mission.createdAt}
            label="Terminé le"
            icon={CalendarCheck}
            iconColor="text-green-500"
          />
        )}

        {/* Date de clôture */}
        {mission.cloturedAt && (
          <DateWithDelayTooltip
            date={mission.cloturedAt}
            compareToDate={mission.completedAt || mission.createdAt}
            label="Clôturé le"
            icon={Archive}
            iconColor="text-gray-500"
          />
        )}

        {/* Date de satisfaction */}
        {mission.satisfiedAt && (
          <DateWithDelayTooltip
            date={mission.satisfiedAt}
            compareToDate={mission.completedAt || mission.cloturedAt}
            label="Satisfaction le"
            icon={UserCheck}
            iconColor="text-purple-500"
          />
        )}
      </div>
    );
  };
  const AssignmentInfo = ({ mission }: { mission: Mission }) => {
    // Récupérer la personne assignée (priorité à completedByName pour les missions terminées/clôturées)
    const assignedTo =
      mission.completedByName || mission.lastAssignment?.userFullName;
    const isCompleted =
      mission.status === "terminee" || mission.status === "cloturee";
    const hasAssignment = !!assignedTo;

    if (!hasAssignment) {
      return (
        <div className="mt-2">
          <Chip color="warning" variant="soft" size="sm">
            <UserX className="w-3 h-3" />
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
  return (
    <Card className=" overflow-hidden mb-6">
      {statusModal.mission && (
        <StatusChangeModal
          isOpen={statusModal.isOpen}
          onOpenChange={(open) =>
            setStatusModal((prev) => ({ ...prev, isOpen: open }))
          }
          missionId={statusModal.mission.id}
          missionTitle={statusModal.mission.title}
          currentStatus={statusModal.mission.status}
          newStatus={statusModal.newStatus}
          onConfirm={handleConfirmStatusChange}
        />
      )}

      <Card className="border-b border-gray-200 dark:border-zinc-800 px-4 py-3 bg-gray-50 dark:bg-zinc-800/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-accent" />
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              Tickets de la semaine en cours
            </h3>
          </div>
          <Chip color="accent" variant="soft" size="sm">
            {currentWeekMissions.length} ticket(s)
          </Chip>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {weekRange && (
            <>
              Semaine du {weekRange.start} au {weekRange.end}
            </>
          )}
        </p>
      </Card>

      <div className="px-4 pt-2">
        <Tabs className="w-full">
          <Tabs.ListContainer>
            <Tabs.List aria-label="Main tabs">
              <Tabs.Tab id="by-status">
                <div className="flex items-center gap-2">
                  <ListTodo className="w-4 h-4" />
                  <span className="text-sm font-medium hidden md:inline">
                    Par statut
                  </span>
                </div>
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="by-priority">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm font-medium hidden md:inline">
                    Par priorité
                  </span>
                </div>
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>

          {/* PANEL: PAR STATUT */}
          <Tabs.Panel id="by-status" className="pt-4">
            <Tabs className="w-full">
              <Tabs.ListContainer>
                <Tabs.List aria-label="Status tabs">
                  <Tabs.Tab id="in-progress">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3 h-3" />
                      <span className="hidden md:inline text-gray-700 dark:text-gray-300">
                        En cours
                      </span>
                      <Chip size="sm" color="warning" variant="soft">
                        {inProgressMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="completed">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-3 h-3" />
                      <span className="hidden md:inline text-gray-700 dark:text-gray-300">
                        Terminés
                      </span>
                      <Chip size="sm" color="success" variant="soft">
                        {completedMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="cancelled">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-3 h-3" />
                      <span className="hidden md:inline text-gray-700 dark:text-gray-300">
                        Annulés
                      </span>
                      <Chip size="sm" color="danger" variant="soft">
                        {cancelledMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="closed">
                    <div className="flex items-center gap-2">
                      <Archive className="w-3 h-3" />
                      <span className="hidden md:inline text-gray-700 dark:text-gray-300">
                        Clôturés
                      </span>
                      <Chip size="sm" color="default" variant="soft">
                        {closedMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>

              {/* Sous-panel En cours */}
              <Tabs.Panel className="pt-4" id="in-progress">
                <div className="max-h-[500px] overflow-y-auto">
                  {inProgressMissions.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                      Aucun ticket en cours cette semaine
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-zinc-800">
                      {inProgressMissions.map((mission) => (
                        <MissionRowTab
                          userRole={userRole}
                          onRestore={onRestore}
                          key={mission.id}
                          mission={mission}
                          updatingMissionId={updatingMissionId}
                          onStatusChange={handleStatusChange}
                          selectedYear={selectedYear}
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex justify-center mt-4 pt-2 border-t border-gray-200 dark:border-zinc-800">
                    <Link
                      href="/dashboard/missions"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Voir tous les tickets
                      <Eye className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </Tabs.Panel>

              {/* Sous-panel Terminés */}
              <Tabs.Panel className="pt-4" id="completed">
                <div className="max-h-[500px] overflow-y-auto">
                  {completedMissions.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                      Aucun ticket terminé cette semaine
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-zinc-800">
                      {completedMissions.map((mission) => (
                        <MissionRowTab
                          userRole={userRole}
                          onRestore={onRestore}
                          key={mission.id}
                          mission={mission}
                          updatingMissionId={updatingMissionId}
                          onStatusChange={handleStatusChange}
                          selectedYear={selectedYear}
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex justify-center mt-4 pt-2 border-t border-gray-200 dark:border-zinc-800">
                    <Link
                      href="/dashboard/missions"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Voir tous les tickets
                      <Eye className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </Tabs.Panel>
              {/* Sous-panel Annulés */}
              <Tabs.Panel className="pt-4" id="cancelled">
                <div className="max-h-[500px] overflow-y-auto">
                  {cancelledMissions.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                      Aucun ticket annulé cette semaine
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-zinc-800">
                      {cancelledMissions.map((mission) => (
                        <MissionRowTab
                          userRole={userRole}
                          onRestore={onRestore}
                          key={mission.id}
                          mission={mission}
                          updatingMissionId={updatingMissionId}
                          onStatusChange={handleStatusChange}
                          selectedYear={selectedYear}
                          onDelete={async (id) => {
                            await dispatch(
                              deleteMissionThunk({
                                missionId: id,
                                selectedYear,
                                role: userRole,
                              }),
                            ).unwrap();
                          }}
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex justify-center mt-4 pt-2 border-t border-gray-200 dark:border-zinc-800">
                    <Link
                      href="/dashboard/missions"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Voir tous les tickets
                      <Eye className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </Tabs.Panel>

              {/* Sous-panel Clôturés */}
              <Tabs.Panel className="pt-4" id="closed">
                <div className="max-h-[500px] overflow-y-auto">
                  {closedMissions.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                      Aucun ticket clôturé cette semaine
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-zinc-800">
                      {closedMissions.map((mission) => (
                        <MissionRowTab
                          userRole={userRole}
                          onRestore={onRestore}
                          key={mission.id}
                          mission={mission}
                          updatingMissionId={updatingMissionId}
                          onStatusChange={handleStatusChange}
                          showFinalizedBadge={true}
                          selectedYear={selectedYear}
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex justify-center mt-4 pt-2 border-t border-gray-200 dark:border-zinc-800">
                    <Link
                      href="/dashboard/missions"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Voir tous les tickets
                      <Eye className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </Tabs.Panel>
            </Tabs>
          </Tabs.Panel>

          {/* PANEL: PAR PRIORITÉ */}
          <Tabs.Panel id="by-priority" className="pt-4">
            <Tabs className="w-full">
              <Tabs.ListContainer>
                <Tabs.List aria-label="Priority tabs">
                  <Tabs.Tab id="urgent">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                      <span className="text-sm font-medium">Urgent</span>
                      <Chip size="sm" color="danger" variant="soft">
                        {urgentMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="normal">
                    <div className="flex items-center gap-2">
                      <CircleDot className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-medium">Normal</span>
                      <Chip size="sm" color="accent" variant="soft">
                        {normalMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="faible">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-gray-500" />
                      <span className="text-sm font-medium">Faible</span>
                      <Chip size="sm" color="default" variant="soft">
                        {faibleMissions.length}
                      </Chip>
                    </div>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>

              {[
                {
                  id: "urgent",
                  missions: urgentMissions,
                  icon: AlertTriangle,
                  emptyMessage: "Aucun ticket urgent cette semaine",
                },
                {
                  id: "normal",
                  missions: normalMissions,
                  icon: CircleDot,
                  emptyMessage: "Aucun ticket normal cette semaine",
                },
                {
                  id: "faible",
                  missions: faibleMissions,
                  icon: Target,
                  emptyMessage: "Aucun ticket faible cette semaine",
                },
              ].map(
                ({
                  id,
                  missions: priorityMissions,
                  icon: Icon,
                  emptyMessage,
                }) => (
                  <Tabs.Panel key={id} id={id} className="pt-4">
                    <div className="max-h-[500px] overflow-y-auto">
                      {priorityMissions.length === 0 ? (
                        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                          <Icon className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                          <p>{emptyMessage}</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-200 dark:divide-zinc-800">
                          {priorityMissions.map((mission) => {
                            const statusChip = getStatusChipProps(
                              mission.status,
                            );
                            const dueDateStatus = getDueDateStatus(
                              mission.dueDate,
                              mission.status,
                            );
                            const completionStatus =
                              mission.status === "terminee"
                                ? getCompletionStatus(
                                    mission.completedAt,
                                    mission.dueDate,
                                  )
                                : null;

                            return (
                              <div
                                key={mission.id}
                                className="p-4 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors"
                              >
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
                                        color={statusChip.color}
                                        variant={statusChip.variant}
                                        size="sm"
                                      >
                                        {statusChip.icon}
                                        <Chip.Label>
                                          {statusChip.label}
                                        </Chip.Label>
                                      </Chip>
                                      {dueDateStatus &&
                                        mission.status === "en_cours" && (
                                          <Chip
                                            color={dueDateStatus.color}
                                            variant="soft"
                                            size="sm"
                                          >
                                            {dueDateStatus.icon}
                                            <Chip.Label>
                                              {dueDateStatus.label}
                                            </Chip.Label>
                                          </Chip>
                                        )}
                                      {completionStatus && (
                                        <Tooltip delay={0}>
                                          <Tooltip.Trigger>
                                            <Chip
                                              color={completionStatus.color}
                                              variant="soft"
                                              size="sm"
                                            >
                                              {completionStatus.icon}
                                              <Chip.Label>
                                                {completionStatus.label}
                                              </Chip.Label>
                                            </Chip>
                                          </Tooltip.Trigger>
                                          <Tooltip.Content showArrow>
                                            <Tooltip.Arrow />
                                            <div className="max-w-xs px-1 py-1.5">
                                              <p className="text-sm">
                                                {completionStatus.tooltip}
                                              </p>
                                            </div>
                                          </Tooltip.Content>
                                        </Tooltip>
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
                                              color={getSatisfactionColor(
                                                mission.satisfaction,
                                              )}
                                              variant="soft"
                                              size="sm"
                                            >
                                              {getSatisfactionLabel(
                                                mission.satisfaction,
                                              )}
                                            </Chip>
                                          </Tooltip.Trigger>
                                          <Tooltip.Content showArrow>
                                            <Tooltip.Arrow />
                                            <div className="px-3 py-2">
                                              <p className="text-xs font-semibold mb-1">
                                                Évaluation
                                              </p>
                                              <p className="text-sm">
                                                {mission.satisfaction ===
                                                "satisfait"
                                                  ? "Client satisfait"
                                                  : mission.satisfaction ===
                                                      "moyen"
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
                                                  Le:{" "}
                                                  {formatSatisfactionDateTime(
                                                    mission.satisfiedAt,
                                                  )}
                                                </p>
                                              )}
                                              {mission.satisfactionComment && (
                                                <p className="text-xs text-gray-500 mt-2 italic border-t pt-1">
                                                  "{mission.satisfactionComment}
                                                  "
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

                                    {/* Informations créateur et compléteur */}
                                    <div className="flex flex-wrap gap-3 mt-2">
                                      <div className="flex items-center gap-1">
                                        <User className="w-3 h-3 text-blue-500" />
                                        <p className="text-xs text-blue-600 dark:text-blue-400">
                                          Créé par:{" "}
                                          {mission.creatorName || "Admin"}
                                        </p>
                                      </div>
                                      {(mission.status === "terminee" ||
                                        mission.status === "cloturee") &&
                                        mission.completedByName && (
                                          <div className="flex items-center gap-1">
                                            <UserCheck className="w-3 h-3 text-green-500" />
                                            <p className="text-xs text-green-600 dark:text-green-400">
                                              Complété par:{" "}
                                              {mission.completedByName}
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

                                    {/* Dates avec tooltips de délai */}
                                    <MissionDates mission={mission} />

                                    {/* Assignation */}
                                    {mission.lastAssignment && (
                                      <div className="flex items-center gap-1 mt-2">
                                        <UserCheck className="w-3 h-3 text-green-500" />
                                        <p className="text-xs text-green-600 dark:text-green-400">
                                          Assigné à:{" "}
                                          {mission.lastAssignment.userFullName}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                  <MissionActionButtons mission={mission} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-center mt-4 pt-2 border-t border-gray-200 dark:border-zinc-800">
                      <Link
                        href="/dashboard/missions"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        Voir tous les tickets
                        <Eye className="w-4 h-4" />
                      </Link>
                    </div>
                  </Tabs.Panel>
                ),
              )}
            </Tabs>
          </Tabs.Panel>
        </Tabs>
      </div>
    </Card>
  );
};

export default WeeklyMissionsSection;

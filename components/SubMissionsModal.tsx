// components/SubMissionsModal.tsx
"use client";

import { useState } from "react";
import { Button, Modal, Chip, Tooltip, Spinner } from "@heroui/react";
import {
  ListTodo,
  CheckCircle,
  Clock,
  XCircle,
  Archive,
  AlertCircle,
  User,
  Calendar,
  Target,
  AlertTriangle,
  CircleDot,
  Eye,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { formatDateTime, getDateDiffDetailed } from "@/lib/utils/date";
import {
  getStatusIcon,
  getStatusChipProps,
  getPriorityChipProps,
  getCompletionStatus,
} from "@/lib/utils/mission";
import type { SubMission } from "@/types/dashboard";
import DeleteButton from "@/components/DeleteButton";
import { SubStatusChangeModal } from "./SubStatusChangeModal";

// Cache pour les sous-missions (persiste entre les ouvertures du modal)
const subMissionsCache = new Map<string, SubMission[]>();

interface SubMissionsModalProps {
  missionId: string;
  missionTitle: string;
  subMissionsCount?: number;
  onUpdateSubMissionStatus?: (subMissionId: string, newStatus: string) => Promise<void>;
  onRefreshData?: () => Promise<void>;
  updatingSubMissionId?: string | null;
  selectedYear:number
}

const getStatusLabel = (status: string) => {
  switch (status) {
    case "terminee":
      return "Terminé";
    case "en_cours":
      return "En cours";
    case "annulee":
      return "Annulé";
    case "cloturee":
      return "Clôturé";
    default:
      return status;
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

const getPriorityIcon = (priority: string) => {
  switch (priority) {
    case "urgent":
      return <AlertTriangle className="w-3 h-3 text-red-500" />;
    case "normal":
      return <CircleDot className="w-3 h-3 text-blue-500" />;
    case "faible":
      return <Target className="w-3 h-3 text-gray-500" />;
    default:
      return null;
  }
};

export default function SubMissionsModal({
  missionId,
  missionTitle,
  subMissionsCount = 0,
  onUpdateSubMissionStatus,
  onRefreshData,
  updatingSubMissionId,selectedYear
}: SubMissionsModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [subMissions, setSubMissions] = useState<SubMission[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSubMission, setSelectedSubMission] = useState<SubMission | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    subMission: SubMission | null;
    newStatus: string;
  }>({
    isOpen: false,
    subMission: null,
    newStatus: "",
  });

  const fetchSubMissions = async () => {
    if (subMissionsCache.has(missionId)) {
      setSubMissions(subMissionsCache.get(missionId)!);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/super-admin/sub-missions/${missionId}`);
      const result = await response.json();
      if (result.success) {
        subMissionsCache.set(missionId, result.data);
        setSubMissions(result.data);
      }
    } catch (error) {
      console.error("Error fetching sub-missions:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    fetchSubMissions();
  };

  const handleViewDetails = (subMission: SubMission) => {
    setSelectedSubMission(subMission);
    setIsDetailsOpen(true);
  };

  const handleStatusChange = (subMission: SubMission, newStatus: string) => {
    setStatusModal({
      isOpen: true,
      subMission,
      newStatus,
    });
  };

  const handleConfirmStatusChange = async () => {
    if (!statusModal.subMission) return;

    const response = await fetch(
      `/api/super-admin/sub-missions/${statusModal.subMission.id}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusModal.newStatus,
          subMissionIds: [], // Les sous-tickets n'ont pas de sous-sous-tickets
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Erreur lors de la mise à jour");
    }

    // Mettre à jour le cache local
    subMissionsCache.delete(missionId);
    await fetchSubMissions();
    if (onRefreshData) await onRefreshData();
  };

  const handleDeleteSubMission = async (subMissionId: string) => {
    const response = await fetch(`/api/sub-missions/${subMissionId}`, {
      method: "DELETE",
    });
    if (!response.ok) throw new Error("Erreur lors de la suppression");
    subMissionsCache.delete(missionId);
    await fetchSubMissions();
    if (onRefreshData) await onRefreshData();
  };

  return (
    <>
      {/* Modal de confirmation pour changement de statut */}
      {statusModal.subMission && (
        <SubStatusChangeModal
          isOpen={statusModal.isOpen}
          onOpenChange={(open) =>
            setStatusModal((prev) => ({ ...prev, isOpen: open }))
          }
          subMissionId={statusModal.subMission.id}
          subMissionTitle={statusModal.subMission.title}
          currentStatus={statusModal.subMission.status}
          newStatus={statusModal.newStatus}
          onConfirm={handleConfirmStatusChange}
          onRefreshData={onRefreshData}
        />
      )}

      <Tooltip delay={0}>
        <Tooltip.Trigger>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            className="text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
            onPress={handleOpen}
          >
            <ListTodo className="w-4 h-4" />
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content showArrow>
          <Tooltip.Arrow />
          <p>Sous-tickets ({subMissionsCount})</p>
        </Tooltip.Content>
      </Tooltip>

      {/* Modal principal - Liste des sous-missions */}
      <Modal isOpen={isOpen} onOpenChange={setIsOpen}>
        <Modal.Backdrop>
          <Modal.Container scroll="inside">
            <Modal.Dialog className="sm:max-w-[800px]">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Icon className="bg-purple-100 text-purple-600">
                  <ListTodo className="size-5" />
                </Modal.Icon>
                <Modal.Heading>
                  Sous-tickets de "{missionTitle}" ({subMissions.length})
                </Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : subMissions.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">
                    Aucun sous-ticket pour cette mission
                  </p>
                ) : (
                  <div className="space-y-3">
                    {subMissions.map((sub) => {
                      const priorityChip = getPriorityChipProps(sub.priority);
                      const statusChip = getStatusChipProps(sub.status);
                      const completedDiff = getDateDiffDetailed(
                        sub.completedAt,
                        sub.cloturedAt
                      );
                      const completionStatus = sub.status === "terminee"
                        ? getCompletionStatus(sub.completedAt, null)
                        : null;

                      return (
                        <div
                          key={sub.id}
                          className="p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap mb-2">
                                {getStatusIcon(sub.status)}
                                <span className="font-medium text-sm">
                                  {sub.title}
                                </span>
                                <Chip
                                  color={priorityChip.color}
                                  variant={priorityChip.variant}
                                  size="sm"
                                >
                                  {priorityChip.icon}
                                  <Chip.Label>{priorityChip.label}</Chip.Label>
                                </Chip>
                                <Chip
                                  color={statusChip.color}
                                  variant={statusChip.variant}
                                  size="sm"
                                >
                                  {statusChip.icon}
                                  <Chip.Label>{statusChip.label}</Chip.Label>
                                </Chip>
                                {completionStatus && (
                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Chip
                                        color={completionStatus.color}
                                        variant="soft"
                                        size="sm"
                                      >
                                        {completionStatus.icon}
                                        <Chip.Label>{completionStatus.label}</Chip.Label>
                                      </Chip>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>{completionStatus.tooltip}</p>
                                    </Tooltip.Content>
                                  </Tooltip>
                                )}
                              </div>

                              {sub.description && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                                  {sub.description}
                                </p>
                              )}

                              <div className="flex flex-wrap gap-3 mt-2 text-xs">
                                {sub.createdByName && (
                                  <div className="flex items-center gap-1">
                                    <User className="w-3 h-3 text-blue-500" />
                                    <span className="text-blue-600 dark:text-blue-400">
                                      Créé par: {sub.createdByName}
                                    </span>
                                  </div>
                                )}

                                <div className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-blue-500" />
                                  <span className="text-blue-600 dark:text-blue-400">
                                    Créé le: {formatDateTime(sub.createdAt)}
                                  </span>
                                </div>

                                {sub.completedAt && (
                                  <div className="flex items-center gap-1">
                                    <CheckCircle className="w-3 h-3 text-green-500" />
                                    <span className="text-green-600 dark:text-green-400">
                                      Terminé le: {formatDateTime(sub.completedAt)}
                                    </span>
                                  </div>
                                )}

                                {sub.cloturedAt && (
                                  <div className="flex items-center gap-1">
                                    <Archive className="w-3 h-3 text-gray-500" />
                                    <span className="text-gray-600 dark:text-gray-400">
                                      Clôturé le: {formatDateTime(sub.cloturedAt)}
                                      {completedDiff && (
                                        <span className="ml-1 text-gray-400">
                                          ({completedDiff})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                )}

                                {sub.completedByName && (
                                  <div className="flex items-center gap-1">
                                    <User className="w-3 h-3 text-green-500" />
                                    <span className="text-green-600 dark:text-green-400">
                                      Complété par: {sub.completedByName}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {sub.satisfaction && (
                                <div className="mt-2">
                                  <Chip
                                    color={getSatisfactionColor(sub.satisfaction)}
                                    variant="soft"
                                    size="sm"
                                  >
                                    {getSatisfactionLabel(sub.satisfaction)}
                                  </Chip>
                                  {sub.satisfactionComment && (
                                    <p className="text-xs text-gray-500 mt-1 italic line-clamp-2">
                                      "{sub.satisfactionComment}"
                                    </p>
                                  )}
                                </div>
                              )}

                              {sub.solution && (
                                <div className="mt-2">
                                  <Chip
                                    color="success"
                                    variant="soft"
                                    size="sm"
                                    className="cursor-help"
                                  >
                                    <AlertCircle className="w-3 h-3" />
                                    <Chip.Label>Solution</Chip.Label>
                                  </Chip>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                                    {sub.solution}
                                  </p>
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Tooltip delay={0}>
                                <Tooltip.Trigger>
                                  <Button
                                    isIconOnly
                                    size="sm"
                                    variant="ghost"
                                    className="text-blue-600 hover:text-blue-700"
                                    onPress={() => handleViewDetails(sub)}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                </Tooltip.Trigger>
                                <Tooltip.Content showArrow>
                                  <Tooltip.Arrow />
                                  <p>Voir détails</p>
                                </Tooltip.Content>
                              </Tooltip>

                              {sub.status === "en_cours" && (
                                <>
                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-green-600 hover:text-green-700"
                                        onPress={() => handleStatusChange(sub, "terminée")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <CheckCircle className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Marquer comme terminée</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-red-600 hover:text-red-700"
                                        onPress={() => handleStatusChange(sub, "annulée")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <XCircle className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Annuler le ticket</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-gray-600 hover:text-gray-700"
                                        onPress={() => handleStatusChange(sub, "cloturee")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <Archive className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Clôturer le ticket</p>
                                    </Tooltip.Content>
                                  </Tooltip>
                                </>
                              )}

                              {sub.status === "terminee" && (
                                <>
                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-yellow-600 hover:text-yellow-700"
                                        onPress={() => handleStatusChange(sub, "en_cours")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <RotateCcw className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Remettre en cours</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-red-600 hover:text-red-700"
                                        onPress={() => handleStatusChange(sub, "annulée")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <XCircle className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Annuler le ticket</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-gray-600 hover:text-gray-700"
                                        onPress={() => handleStatusChange(sub, "cloturee")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <Archive className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Clôturer le ticket</p>
                                    </Tooltip.Content>
                                  </Tooltip>
                                </>
                              )}

                              {sub.status === "annulee" && (
                                <>
                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-green-600 hover:text-green-700"
                                        onPress={() => handleStatusChange(sub, "terminée")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <CheckCircle className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Marquer comme terminée</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-yellow-600 hover:text-yellow-700"
                                        onPress={() => handleStatusChange(sub, "en_cours")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <RotateCcw className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Reprendre le ticket</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <Tooltip delay={0}>
                                    <Tooltip.Trigger>
                                      <Button
                                        isIconOnly
                                        size="sm"
                                        variant="ghost"
                                        className="text-gray-600 hover:text-gray-700"
                                        onPress={() => handleStatusChange(sub, "cloturee")}
                                        isPending={updatingSubMissionId === sub.id}
                                      >
                                        {updatingSubMissionId !== sub.id && (
                                          <Archive className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </Tooltip.Trigger>
                                    <Tooltip.Content showArrow>
                                      <Tooltip.Arrow />
                                      <p>Clôturer le ticket</p>
                                    </Tooltip.Content>
                                  </Tooltip>

                                  <DeleteButton
                                    entityId={sub.id}
                                    entityName={sub.title}
                                    entityType="Sous-ticket"
                                    onDelete={() => handleDeleteSubMission(sub.id)}
                                    size="sm"
                                    isIconOnly={true}
                                    variant="danger-soft" selectedYear={selectedYear}
                                  />
                                </>
                              )}

                              {sub.status === "cloturee" && (
                                <span className="text-xs text-gray-500 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800">
                                  Finalisé
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="tertiary" slot="close">
                  Fermer
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* Modal des détails d'une sous-mission */}
      {selectedSubMission && (
        <SubMissionDetailsModal
          isOpen={isDetailsOpen}
          onOpenChange={setIsDetailsOpen}
          subMission={selectedSubMission}
          onStatusChange={handleStatusChange}
          updatingSubMissionId={updatingSubMissionId}
        />
      )}
    </>
  );
}

// Composant pour les détails d'une sous-mission
function SubMissionDetailsModal({
  isOpen,
  onOpenChange,
  subMission,
  onStatusChange,
  updatingSubMissionId,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  subMission: SubMission | null;
  onStatusChange?: (subMission: SubMission, newStatus: string) => void;
  updatingSubMissionId?: string | null;
}) {
  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "Urgent";
      case "normal":
        return "Normal";
      case "faible":
        return "Faible";
      default:
        return priority;
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container scroll="inside">
          <Modal.Dialog className="sm:max-w-[600px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Icon className="bg-blue-100 text-blue-600">
                <ListTodo className="size-5" />
              </Modal.Icon>
              <Modal.Heading>
                Détails du sous-ticket
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              {subMission ? (
                <div className="space-y-4">
                  {/* Titre et statut avec actions */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {getStatusIcon(subMission.status)}
                      <h3 className="text-lg font-semibold">{subMission.title}</h3>
                      <Chip
                        color={getPriorityChipProps(subMission.priority).color}
                        variant="soft"
                        size="sm"
                      >
                        {getPriorityIcon(subMission.priority)}
                        <Chip.Label>{getPriorityLabel(subMission.priority)}</Chip.Label>
                      </Chip>
                      <Chip
                        color={getStatusChipProps(subMission.status).color}
                        variant="soft"
                        size="sm"
                      >
                        {getStatusIcon(subMission.status)}
                        <Chip.Label>{getStatusLabel(subMission.status)}</Chip.Label>
                      </Chip>
                    </div>
                    
                    {/* Actions dans les détails */}
                    <div className="flex items-center gap-1">
                      {subMission.status === "en_cours" && (
                        <>
                          <Tooltip delay={0}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="text-green-600 hover:text-green-700"
                                onPress={() => onStatusChange?.(subMission, "terminée")}
                                isPending={updatingSubMissionId === subMission.id}
                              >
                                {updatingSubMissionId !== subMission.id && (
                                  <CheckCircle className="w-4 h-4" />
                                )}
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content showArrow>
                              <Tooltip.Arrow />
                              <p>Marquer comme terminée</p>
                            </Tooltip.Content>
                          </Tooltip>
                          <Tooltip delay={0}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="text-red-600 hover:text-red-700"
                                onPress={() => onStatusChange?.(subMission, "annulée")}
                                isPending={updatingSubMissionId === subMission.id}
                              >
                                {updatingSubMissionId !== subMission.id && (
                                  <XCircle className="w-4 h-4" />
                                )}
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content showArrow>
                              <Tooltip.Arrow />
                              <p>Annuler</p>
                            </Tooltip.Content>
                          </Tooltip>
                          <Tooltip delay={0}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="text-gray-600 hover:text-gray-700"
                                onPress={() => onStatusChange?.(subMission, "cloturee")}
                                isPending={updatingSubMissionId === subMission.id}
                              >
                                {updatingSubMissionId !== subMission.id && (
                                  <Archive className="w-4 h-4" />
                                )}
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content showArrow>
                              <Tooltip.Arrow />
                              <p>Clôturer</p>
                            </Tooltip.Content>
                          </Tooltip>
                        </>
                      )}
                      {(subMission.status === "terminee" || subMission.status === "annulee") && (
                        <>
                          <Tooltip delay={0}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="text-yellow-600 hover:text-yellow-700"
                                onPress={() => onStatusChange?.(subMission, "en_cours")}
                                isPending={updatingSubMissionId === subMission.id}
                              >
                                {updatingSubMissionId !== subMission.id && (
                                  <RotateCcw className="w-4 h-4" />
                                )}
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content showArrow>
                              <Tooltip.Arrow />
                              <p>Remettre en cours</p>
                            </Tooltip.Content>
                          </Tooltip>
                          <Tooltip delay={0}>
                            <Tooltip.Trigger>
                              <Button
                                isIconOnly
                                size="sm"
                                variant="ghost"
                                className="text-gray-600 hover:text-gray-700"
                                onPress={() => onStatusChange?.(subMission, "cloturee")}
                                isPending={updatingSubMissionId === subMission.id}
                              >
                                {updatingSubMissionId !== subMission.id && (
                                  <Archive className="w-4 h-4" />
                                )}
                              </Button>
                            </Tooltip.Trigger>
                            <Tooltip.Content showArrow>
                              <Tooltip.Arrow />
                              <p>Clôturer</p>
                            </Tooltip.Content>
                          </Tooltip>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  {subMission.description && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Description
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {subMission.description}
                      </p>
                    </div>
                  )}

                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-gray-500">Créé par</p>
                      <div className="flex items-center gap-1 mt-1">
                        <User className="w-3 h-3 text-blue-500" />
                        <p className="font-medium">{subMission.createdByName || "Inconnu"}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Créé le</p>
                      <p className="font-medium">{formatDateTime(subMission.createdAt)}</p>
                    </div>
                    {subMission.completedAt && (
                      <>
                        <div>
                          <p className="text-xs text-gray-500">Complété par</p>
                          <div className="flex items-center gap-1 mt-1">
                            <User className="w-3 h-3 text-green-500" />
                            <p className="font-medium text-green-600">
                              {subMission.completedByName || "Inconnu"}
                            </p>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Terminé le</p>
                          <p className="font-medium text-green-600">
                            {formatDateTime(subMission.completedAt)}
                          </p>
                        </div>
                      </>
                    )}
                    {subMission.cloturedAt && (
                      <div>
                        <p className="text-xs text-gray-500">Clôturé le</p>
                        <p className="font-medium">{formatDateTime(subMission.cloturedAt)}</p>
                      </div>
                    )}
                  </div>

                  {/* Assignations */}
                  {subMission.assignments && subMission.assignments.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Historique des assignations
                      </p>
                      <div className="space-y-2">
                        {subMission.assignments.map((assignment, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-2 bg-gray-50 dark:bg-zinc-800 rounded-lg text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <User className="w-3 h-3 text-blue-500" />
                              <span>{assignment.userFullName}</span>
                              {assignment.isDone && (
                                <Chip color="success" variant="soft" size="sm">
                                  Complété
                                </Chip>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              Assigné le {formatDateTime(assignment.assignedAt)}
                              {assignment.doneAt && (
                                <span className="ml-2 text-green-600">
                                  - Complété le {formatDateTime(assignment.doneAt)}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Solution */}
                  {subMission.solution && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Solution apportée
                      </p>
                      <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <p className="text-sm text-green-700 dark:text-green-300">
                          {subMission.solution}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Satisfaction */}
                  {subMission.satisfaction && (
                    <div>
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Évaluation
                      </p>
                      <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
                        <Chip
                          color={getSatisfactionColor(subMission.satisfaction)}
                          variant="soft"
                          size="sm"
                          className="mb-2"
                        >
                          {getSatisfactionLabel(subMission.satisfaction)}
                        </Chip>
                        {subMission.satisfactionComment && (
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 italic">
                            "{subMission.satisfactionComment}"
                          </p>
                        )}
                        {subMission.satisfiedByName && (
                          <p className="text-xs text-gray-500 mt-2">
                            Évalué par: {subMission.satisfiedByName}, le {formatSatisfactionDateTime(subMission.satisfiedAt)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">
                  Aucune donnée disponible
                </p>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" slot="close">
                Fermer
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
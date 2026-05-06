// components/NotificationBell.tsx - Avec AlertDialog
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button, Badge, Spinner, Tooltip, Chip, Avatar, AlertDialog } from "@heroui/react";
import {
  CheckCheck,
  Bell,
  BellRing,
  CheckCircle2,
  ExternalLink,
  UserPlus,
  UserX,
  UserCheck,
  Briefcase,
  Clock,
  AlertCircle,
  AlertTriangle,
  CheckSquare,
  XCircle,
  RefreshCw,
  Star,
  AtSign,
  Crown,
  Wrench,
  Package,
  Trash2,
  Edit,
  PlusCircle,
  Users,
  Circle,
  CircleCheck,
  CircleAlert,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useSocket } from "@/hooks/useSocket";
import { useAuth } from "@/hooks/useAuth";
import { getRelativeTime } from "@/lib/utils/date";
import { useBrowserNotification } from "@/hooks/useBrowserNotification";

interface NotificationItem {
  id: string;
  title: string;
  shortMessage: string;
  detailedMessage: string | null;
  category: string;
  actionType: string;
  priority: "urgent" | "haute" | "moyenne" | "basse";
  isRead: boolean;
  createdAt: string;
  actionLink: string | null;
  actionLabel: string | null;
  relatedMissionId: string | null;
  relatedUserId: string | null;
  relatedMission?: {
    title: string;
    status: string;
    priority: string;
  } | null;
  relatedUser?: {
    fullName: string;
    email: string;
  } | null;
  sentByUser?: {
    fullName: string;
  } | null;
}

// Configuration des priorités
const getPriorityConfig = (priority: string) => {
  switch (priority) {
    case "urgent":
      return {
        color: "danger" as const,
        label: "Urgent",
        icon: <AlertCircle className="w-3 h-3" />,
      };
    case "haute":
      return {
        color: "warning" as const,
        label: "Haute",
        icon: <AlertTriangle className="w-3 h-3" />,
      };
    case "moyenne":
      return {
        color: "accent" as const,
        label: "Moyenne",
        icon: <Clock className="w-3 h-3" />,
      };
    default:
      return {
        color: "default" as const,
        label: "Basse",
        icon: <Circle className="w-2 h-2" />,
      };
  }
};

// Configuration des icônes
const getNotificationIcon = (actionType: string) => {
  const icons: Record<string, React.ReactNode> = {
    mission_assigned: <UserPlus className="w-4 h-4" />,
    mission_unassigned: <UserX className="w-4 h-4" />,
    mission_resigned: <UserCheck className="w-4 h-4" />,
    mission_completed: <CheckSquare className="w-4 h-4" />,
    mission_clotured: <Package className="w-4 h-4" />,
    mission_cancelled: <XCircle className="w-4 h-4" />,
    mission_reactivated: <RefreshCw className="w-4 h-4" />,
    mission_updated: <Edit className="w-4 h-4" />,
    mission_created: <PlusCircle className="w-4 h-4" />,
    mission_deleted: <Trash2 className="w-4 h-4" />,
    mission_due_soon: <Clock className="w-4 h-4" />,
    mission_overdue: <AlertCircle className="w-4 h-4" />,
    mission_satisfaction_request: <Star className="w-4 h-4" />,
    user_mentioned: <AtSign className="w-4 h-4" />,
    user_assigned_as_assigner: <Crown className="w-4 h-4" />,
    system_maintenance: <Wrench className="w-4 h-4" />,
    system_error: <AlertTriangle className="w-4 h-4" />,
  };

  return icons[actionType] || <Bell className="w-4 h-4" />;
};

// Configuration des catégories
const getCategoryConfig = (category: string, actionType: string) => {
  const configs: Record<
    string,
    {
      color: "accent" | "default" | "success" | "warning" | "danger";
      label: string;
    }
  > = {
    mission_assigned: { color: "accent", label: "Assignation" },
    mission_unassigned: { color: "warning", label: "Désassignation" },
    mission_resigned: { color: "warning", label: "Réassignation" },
    mission_completed: { color: "success", label: "Terminée" },
    mission_clotured: { color: "warning", label: "Clôturée" },
    mission_cancelled: { color: "danger", label: "Annulée" },
    mission_due_soon: { color: "warning", label: "Échéance" },
    mission_overdue: { color: "danger", label: "Retard" },
    mission_created: { color: "success", label: "Créée" },
    mission_deleted: { color: "danger", label: "Supprimée" },
    mission_updated: { color: "accent", label: "Mise à jour" },
    user_mentioned: { color: "accent", label: "Mention" },
    system_maintenance: { color: "warning", label: "Maintenance" },
    system_error: { color: "danger", label: "Erreur" },
  };

  const key = actionType;
  if (configs[key]) return configs[key];

  const defaultConfigs: Record<
    string,
    {
      color: "accent" | "default" | "success" | "warning" | "danger";
      label: string;
    }
  > = {
    mission: { color: "accent", label: "Mission" },
    assignment: { color: "accent", label: "Assignment" },
    resignation: { color: "warning", label: "Réassignment" },
    deadline: { color: "warning", label: "Échéance" },
    system: { color: "default", label: "Système" },
    mention: { color: "accent", label: "Mention" },
  };

  return (
    defaultConfigs[category] || { color: "default", label: "Notification" }
  );
};

export const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setMarkingAll] = useState(false);
  const [markingIds, setMarkingIds] = useState<Set<string>>(new Set());
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [showDisableDialog, setShowDisableDialog] = useState(false);
  const { user } = useAuth();

  const { isConnected, on, off, joinRoom } = useSocket({
    userId: user?.id,
    userRole: user?.role,
  });

  const {
    isSupported: isBrowserNotificationSupported,
    permission: browserPermission,
    requestPermission: requestBrowserPermission,
    sendNotification: sendBrowserNotification,
  } = useBrowserNotification();

  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await fetch("/api/super-admin/notifications");
      const result = await response.json();
      if (result.success) {
        setNotifications(result.data);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      setMarkingIds((prev) => new Set(prev).add(notificationId));

      const response = await fetch(
        `/api/super-admin/notifications/${notificationId}/read`,
        {
          method: "PATCH",
        },
      );
      const result = await response.json();
      if (result.success) {
        setNotifications((prev) =>
          prev.map((notif) =>
            notif.id === notificationId ? { ...notif, isRead: true } : notif,
          ),
        );
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
    } finally {
      setMarkingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(notificationId);
        return newSet;
      });
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (isMarkingAll) return;

    try {
      setMarkingAll(true);
      const response = await fetch("/api/super-admin/notifications/read-all", {
        method: "PATCH",
      });
      const result = await response.json();
      if (result.success) {
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, isRead: true })),
        );
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
    } finally {
      setMarkingAll(false);
    }
  }, [isMarkingAll]);

  // Fonction pour afficher une notification navigateur
  const showBrowserNotification = useCallback((notification: NotificationItem) => {
    if (browserPermission !== 'granted') return;

    // Ne pas envoyer de notification si l'utilisateur a déjà vu la notification in-app
    if (notification.isRead) return;

    // Déterminer l'icône en fonction de la priorité
    const getIconByPriority = () => {
      switch (notification.priority) {
        case 'urgent':
          return '/icons/urgent-icon.png';
        case 'haute':
          return '/icons/high-icon.png';
        default:
          return '/favicon.ico';
      }
    };

    // Déterminer si la notification doit rester à l'écran
    const shouldRequireInteraction = notification.priority === 'urgent';

    sendBrowserNotification({
      title: notification.title,
      body: notification.shortMessage,
      icon: getIconByPriority(),
      data: { notificationId: notification.id, actionLink: notification.actionLink },
      onClick: () => {
        // Focus sur la fenêtre
        window.focus();
        
        // Naviguer vers le lien si présent
        if (notification.actionLink) {
          window.location.href = notification.actionLink;
        }
        
        // Marquer comme lu
        if (!notification.isRead) {
          markAsRead(notification.id);
        }
      },
    }, {
      requireInteraction: shouldRequireInteraction,
      tag: notification.id, // Évite les doublons
    });
  }, [browserPermission, sendBrowserNotification, markAsRead]);

  useEffect(() => {
    if (!isConnected) return;

    joinRoom(`user-${user?.id}`);

    const handleNewNotification = async (data: any) => {
      const newNotification: NotificationItem = {
        id: data.id,
        title: data.title,
        shortMessage: data.shortMessage,
        detailedMessage: data.detailedMessage,
        category: data.category,
        actionType: data.actionType,
        priority: data.priority,
        isRead: false,
        createdAt: data.createdAt,
        actionLink: data.actionLink,
        actionLabel: data.actionLabel,
        relatedMissionId: data.relatedMissionId,
        relatedUserId: data.relatedUserId,
        relatedMission: data.relatedMission,
        relatedUser: data.relatedUser,
        sentByUser: data.sentByUser,
      };
      
      setNotifications((prev) => [newNotification, ...prev].slice(0, 30));
      
      // Afficher la notification navigateur
      showBrowserNotification(newNotification);
    };

    on("new-notification", handleNewNotification);
    return () => off("new-notification", handleNewNotification);
  }, [isConnected, on, off, joinRoom, user?.id, showBrowserNotification]);

  // Vérifier la permission au montage
  useEffect(() => {
    const checkPermission = async () => {
      if (isBrowserNotificationSupported && browserPermission === 'default') {
        // Attendre 2 secondes avant de demander la permission
        setTimeout(() => {
          setShowPermissionPrompt(true);
        }, 2000);
      }
    };
    checkPermission();
  }, [isBrowserNotificationSupported, browserPermission]);

  const handleEnableBrowserNotifications = async () => {
    const granted = await requestBrowserPermission();
    if (granted) {
      setShowPermissionPrompt(false);
      // Optionnel : envoyer une notification de test
      sendBrowserNotification({
        title: "Notifications activées",
        body: "Vous recevrez désormais les notifications en temps réel",
        icon: "/favicon.ico",
      });
    }
  };

  const handleDismissPermission = () => {
    setShowPermissionPrompt(false);
  };

  const handleManageNotifications = () => {
    setShowDisableDialog(true);
  };

  const handleDisableNotifications = () => {
    // Ouvrir les paramètres de notifications du navigateur
    // Note: On ne peut pas désactiver programmatiquement, on guide l'utilisateur
    if (navigator.userAgent.toLowerCase().includes('chrome')) {
      window.open('chrome://settings/content/notifications', '_blank');
    } else if (navigator.userAgent.toLowerCase().includes('firefox')) {
      window.open('about:preferences#privacy', '_blank');
    } else if (navigator.userAgent.toLowerCase().includes('safari')) {
      window.open('macappstore://showBluetoothSettings', '_blank');
    } else {
      window.open('edge://settings/content/notifications', '_blank');
    }
    setShowDisableDialog(false);
  };

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        buttonRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = (
    notification: NotificationItem,
    e: React.MouseEvent,
  ) => {
    if ((e.target as HTMLElement).closest(".mark-read-btn")) {
      return;
    }

    if (!notification.isRead) {
      markAsRead(notification.id);
    }

    if (notification.actionLink) {
      window.location.href = notification.actionLink;
    }
    setIsOpen(false);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="relative">
      {/* Bannière de demande de permission */}
      {showPermissionPrompt && isBrowserNotificationSupported && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-divider z-[100] overflow-hidden"
        >
          <div className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                <BellRing className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">Activer les notifications</h4>
                <p className="text-xs text-muted-foreground">
                  Recevez des alertes en temps réel
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Activez les notifications pour ne rien manquer des mises à jour importantes.
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="primary" onPress={handleEnableBrowserNotifications}>
                Activer
              </Button>
              <Button size="sm" variant="ghost" onPress={handleDismissPermission}>
                Plus tard
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      <Tooltip delay={0}>
        <Button
          ref={buttonRef}
          isIconOnly
          aria-label="Notifications"
          variant="secondary"
          onPress={() => setIsOpen(!isOpen)}
          className="transition-all duration-200 hover:scale-105 active:scale-95 text-black dark:text-white"
        >
          <BellRing className="size-4" />
        </Button>
        <Tooltip.Content offset={10}>
          <p>Notifications</p>
        </Tooltip.Content>
      </Tooltip>

      {unreadCount > 0 && (
        <Badge
          color="danger"
          size="sm"
          placement="top-right"
          className="absolute -top-1 -right-1"
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </Badge>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={dropdownRef}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{
              duration: 0.2,
              type: "spring",
              stiffness: 300,
              damping: 25,
            }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-divider overflow-hidden z-50"
          >
            {/* Header */}
            <div className="p-4 border-b border-divider bg-default-100/50">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-foreground">
                    Notifications
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <Tooltip delay={0}>
                    <Button
                      isIconOnly
                      size="sm"
                      variant="ghost"
                      onPress={markAllAsRead}
                      isPending={isMarkingAll}
                      className="transition-all duration-200"
                    >
                      {({ isPending }) =>
                        isPending ? (
                          <Spinner size="sm" color="current" />
                        ) : (
                          <CheckCheck className="w-4 h-4 text-primary" />
                        )
                      }
                    </Button>
                    <Tooltip.Content>
                      <p>Tout marquer comme lu</p>
                    </Tooltip.Content>
                  </Tooltip>
                )}
              </div>
            </div>

            {/* Status browser notification */}
            {isBrowserNotificationSupported && browserPermission === 'granted' && (
              <div className="px-4 py-2 bg-success-50 dark:bg-success-950/20 border-b border-divider">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-success-700 dark:text-success-400">
                    ✅ Notifications navigateur activées
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs h-6 min-w-0 px-2"
                    onPress={handleManageNotifications}
                  >  
                    Gérer
                  </Button>
                </div>
              </div>
            )}

            {/* AlertDialog pour désactiver les notifications */}
            <AlertDialog isOpen={showDisableDialog} onOpenChange={setShowDisableDialog}>
              <AlertDialog.Backdrop>
                <AlertDialog.Container>
                  <AlertDialog.Dialog className="sm:max-w-[400px]">
                    <AlertDialog.CloseTrigger />
                    <AlertDialog.Header>
                      <AlertDialog.Icon status="warning" />
                      <AlertDialog.Heading>Gérer les notifications</AlertDialog.Heading>
                    </AlertDialog.Header>
                    <AlertDialog.Body>
                      <p>
                        Pour désactiver les notifications, vous devez les gérer directement dans les 
                        paramètres de votre navigateur. Cela vous permettra de contrôler précisément 
                        les autorisations pour ce site.
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Vous serez redirigé vers les paramètres de votre navigateur.
                      </p>
                    </AlertDialog.Body>
                    <AlertDialog.Footer>
                      <Button slot="close" variant="tertiary">
                        Annuler
                      </Button>
                      <Button slot="close" variant="tertiary" onPress={handleDisableNotifications}>
                        Ouvrir les paramètres
                      </Button>
                    </AlertDialog.Footer>
                  </AlertDialog.Dialog>
                </AlertDialog.Container>
              </AlertDialog.Backdrop>
            </AlertDialog>

            {/* Liste des notifications */}
            <div className="max-h-[450px] overflow-y-auto">
              {isLoading ? (
                <div className="flex justify-center items-center py-16">
                  <Spinner size="lg" />
                </div>
              ) : notifications.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-16"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-default-100 flex items-center justify-center">
                    <Bell className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm font-medium">
                    Aucune notification
                  </p>
                  <p className="text-muted-foreground/60 text-xs mt-1">
                    Les notifications apparaîtront ici
                  </p>
                </motion.div>
              ) : (
                <div className="divide-y divide-divider">
                  {notifications.map((notification, index) => {
                    const priorityConfig = getPriorityConfig(
                      notification.priority,
                    );
                    const categoryConfig = getCategoryConfig(
                      notification.category,
                      notification.actionType,
                    );
                    const isMarking = markingIds.has(notification.id);
                    const Icon = getNotificationIcon(notification.actionType);

                    return (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className={`relative transition-all duration-300 cursor-pointer ${
                          !notification.isRead
                            ? "bg-primary-50/50 dark:bg-primary-950/20"
                            : "hover:bg-default-100/50"
                        }`}
                        onClick={(e) => handleNotificationClick(notification, e)}
                      >
                        <div className="p-4">
                          <div className="flex gap-3">
                            <Avatar
                              size="md"
                              className="rounded-lg flex-shrink-0"
                              color={
                                !notification.isRead
                                  ? priorityConfig.color
                                  : "default"
                              }
                            >
                              <Avatar.Fallback>{Icon}</Avatar.Fallback>
                            </Avatar>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1">
                                  {notification.actionLink ? (
                                    <Link
                                      href={notification.actionLink}
                                      className="font-medium text-sm text-foreground hover:text-primary transition-colors inline-flex items-center gap-1 group"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (!notification.isRead) {
                                          markAsRead(notification.id);
                                        }
                                      }}
                                    >
                                      {notification.title}
                                      <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </Link>
                                  ) : (
                                    <p className="font-medium text-sm text-foreground">
                                      {notification.title}
                                    </p>
                                  )}
                                </div>

                                {!notification.isRead && (
                                  <Tooltip delay={0}>
                                    <Button
                                      isIconOnly
                                      size="sm"
                                      variant="ghost"
                                      className="mark-read-btn w-6 h-6 min-w-0 rounded-full"
                                      onPress={() => markAsRead(notification.id)}
                                      isPending={isMarking}
                                    >
                                      {({ isPending }) =>
                                        isPending ? (
                                          <Spinner size="sm" color="current" />
                                        ) : (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground hover:text-success transition-colors" />
                                        )
                                      }
                                    </Button>
                                    <Tooltip.Content>
                                      <p>Marquer comme lu</p>
                                    </Tooltip.Content>
                                  </Tooltip>
                                )}
                              </div>

                              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                                {notification.shortMessage}
                              </p>

                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <Chip
                                  color={priorityConfig.color}
                                  variant="soft"
                                  size="sm"
                                >
                                  {priorityConfig.icon}
                                  <Chip.Label className="text-[10px]">
                                    {priorityConfig.label}
                                  </Chip.Label>
                                </Chip>

                                <Chip
                                  color={categoryConfig.color}
                                  variant="secondary"
                                  size="sm"
                                >
                                  <Chip.Label className="text-[10px]">
                                    {categoryConfig.label}
                                  </Chip.Label>
                                </Chip>
                              </div>

                              {notification.relatedMission && (
                                <div className="mt-2">
                                  <Chip
                                    size="sm"
                                    variant="secondary"
                                    className="bg-default-100"
                                  >
                                    <Briefcase className="w-3 h-3" />
                                    <Chip.Label className="text-xs max-w-[180px] truncate">
                                      {notification.relatedMission.title}
                                    </Chip.Label>
                                  </Chip>
                                </div>
                              )}

                              {notification.relatedUser && (
                                <div className="mt-2">
                                  <Chip
                                    size="sm"
                                    variant="secondary"
                                    className="bg-default-100"
                                  >
                                    <Users className="w-3 h-3" />
                                    <Chip.Label className="text-xs">
                                      {notification.relatedUser.fullName}
                                    </Chip.Label>
                                  </Chip>
                                </div>
                              )}

                              <div className="flex items-center justify-between mt-2.5">
                                <p className="text-[10px] text-muted-foreground/60">
                                  {getRelativeTime(notification.createdAt)}
                                  {notification.sentByUser && (
                                    <span>
                                      {" "}
                                      • par {notification.sentByUser.fullName}
                                    </span>
                                  )}
                                </p>

                                {notification.actionLabel &&
                                  notification.actionLink && (
                                    <Link
                                      href={notification.actionLink}
                                      className="text-[10px] font-medium text-primary hover:text-primary/80 transition-colors inline-flex items-center gap-1"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (!notification.isRead) {
                                          markAsRead(notification.id);
                                        }
                                      }}
                                    >
                                      {notification.actionLabel}
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </Link>
                                  )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-divider bg-default-100/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <div
                      className={`w-2 h-2 rounded-full ${isConnected ? "bg-success" : "bg-danger"}`}
                    />
                    {isConnected && (
                      <div className="absolute inset-0 w-2 h-2 rounded-full bg-success animate-ping opacity-75" />
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {isConnected ? "Connecté en temps réel" : "Hors ligne"}
                  </p>
                </div>
                {notifications.length > 0 && (
                  <p className="text-[10px] text-muted-foreground/60">
                    {notifications.length} notification
                    {notifications.length > 1 ? "s" : ""}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
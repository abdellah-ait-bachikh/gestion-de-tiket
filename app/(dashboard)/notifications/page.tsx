// app/test-notifications/page.tsx
"use client";

import type { Key } from "@heroui/react";
import {
  Label,
  ListBox,
  Select,
  TextArea,
  Description,
  Card,
  Button,
  Checkbox,
  Spinner,
  AlertDialog,
  Tabs,
  Input,
} from "@heroui/react";
import { useState, useEffect } from "react";
import {
  Bell,
  CheckCircle,
  XCircle,
  Settings,
  Users,
  UserCog,
  Globe,
  RefreshCw,
  User,
  Send,
  Trash2,
  Star,
  AlertTriangle,
  Clock,
  AlertCircle,
} from "lucide-react";
import { motion } from "framer-motion";

interface User {
  id: string;
  fullName: string;
  email: string;
  role: "super_admin" | "admin" | "employe";
}

interface NotificationType {
  id: string;
  name: string;

  category: string;
  actionType: string;
}

export default function TestNotificationsPage() {
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(
    new Set(),
  );
  const [notificationType, setNotificationType] = useState<Key | null>(
    "mission_assigned",
  );
  const [customMessage, setCustomMessage] = useState("");
  const [priority, setPriority] = useState<Key | null>("moyenne");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showClearDialog, setShowClearDialog] = useState(false);

  const notificationTypes: NotificationType[] = [
    {
      id: "mission_assigned",
      name: "Mission Assignée",
      category: "assignment",
      actionType: "mission_assigned",
    },
    {
      id: "mission_completed",
      name: "Mission Terminée",
      category: "mission",
      actionType: "mission_completed",
    },
    {
      id: "mission_clotured",
      name: "Mission Clôturée",
      category: "mission",
      actionType: "mission_clotured",
    },
    {
      id: "mission_cancelled",
      name: "Mission Annulée",
      category: "mission",
      actionType: "mission_cancelled",
    },
    {
      id: "mission_created",
      name: "Mission Créée",
      category: "mission",
      actionType: "mission_created",
    },
    {
      id: "mission_due_soon",
      name: "Échéance Imminente",
      category: "deadline",
      actionType: "mission_due_soon",
    },
    {
      id: "mission_overdue",
      name: "Mission en Retard",
      category: "deadline",
      actionType: "mission_overdue",
    },
    {
      id: "mission_reactivated",
      name: "Mission Réactivée",
      category: "mission",
      actionType: "mission_reactivated",
    },
    {
      id: "system_maintenance",
      name: "Maintenance Système",
      category: "system",
      actionType: "system_maintenance",
    },
    {
      id: "system_error",
      name: "Erreur Système",
      category: "system",
      actionType: "system_error",
    },
  ];

  const priorityOptions = [
    { id: "urgent", name: "Urgent", variant: "danger" as const },
    { id: "haute", name: "Haute", variant: "danger-soft" as const },
    { id: "moyenne", name: "Moyenne", variant: "secondary" as const },
    { id: "basse", name: "Basse", variant: "tertiary" as const },
  ];

  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await fetch("/api/test-notifications/users");
      const data = await response.json();
      if (data.success) {
        setAllUsers(data.data.users);
      }
    } catch (error) {
      console.error("Error loading users:", error);
      setResult({
        success: false,
        error: "Erreur lors du chargement des utilisateurs",
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const getRoleVariant = (
    role: string,
  ): "danger" | "danger-soft" | "secondary" | "tertiary" => {
    switch (role) {
      case "super_admin":
        return "danger";
      case "admin":
        return "danger-soft";
      default:
        return "secondary";
    }
  };

  const getRoleLabel = (role: string): string => {
    switch (role) {
      case "super_admin":
        return "Super Admin";
      case "admin":
        return "Admin";
      default:
        return "Employé";
    }
  };

  const filteredUsers = allUsers.filter(
    (user) =>
      user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const admins = allUsers.filter(
    (u) => u.role === "super_admin" || u.role === "admin",
  );
  const selectedNotificationType = notificationTypes.find(
    (t) => t.id === notificationType,
  );
  const selectedPriority = priorityOptions.find((p) => p.id === priority);

  const handleSendNotification = async (recipientType: string) => {
    setLoading(true);
    setResult(null);

    try {
      const userIds = Array.from(selectedUserIds);

      if (recipientType === "specific_user" && userIds.length === 0) {
        throw new Error("Veuillez sélectionner au moins un utilisateur");
      }

      if (!selectedNotificationType) {
        throw new Error("Veuillez sélectionner un type de notification");
      }

      const response = await fetch("/api/test-notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientType,
          userIds: recipientType === "specific_user" ? userIds : [],
          notificationType: selectedNotificationType.id,
          customMessage: customMessage || undefined,
          priority: selectedPriority?.id || "moyenne",
          category: selectedNotificationType.category,
          actionType: selectedNotificationType.actionType,
        }),
      });

      const data = await response.json();
      setResult(data);

      const historyEntry = {
        id: Date.now(),
        type: recipientType,
        notificationType: selectedNotificationType.name,
        priority: selectedPriority?.name || "Moyenne",
        count: data.success ? data.data?.total || 0 : 0,
        total: data.data?.recipients?.length || 0,
        time: new Date().toLocaleTimeString(),
        date: new Date().toLocaleDateString(),
        success: data.success,
        message:
          data.message ||
          (data.success ? "Notification envoyée avec succès" : data.error),
      };

      setHistory((prev) => [historyEntry, ...prev.slice(0, 19)]);

      if (data.success) {
        setTimeout(loadUsers, 1000);
      }
    } catch (error: any) {
      const errorResult = {
        success: false,
        error: error.message || "Une erreur est survenue",
      };
      setResult(errorResult);

      if (selectedNotificationType) {
        const historyEntry = {
          id: Date.now(),
          type: recipientType,
          notificationType: selectedNotificationType.name,
          priority: selectedPriority?.name || "Moyenne",
          count: 0,
          total: 0,
          time: new Date().toLocaleTimeString(),
          date: new Date().toLocaleDateString(),
          success: false,
          message: error.message || "Erreur lors de l'envoi",
        };
        setHistory((prev) => [historyEntry, ...prev.slice(0, 19)]);
      }
    } finally {
      setLoading(false);
    }
  };

  const selectAllFiltered = () => {
    const newSet = new Set<string>();
    filteredUsers.forEach((user) => newSet.add(user.id));
    setSelectedUserIds(newSet);
  };

  const clearAllSelected = () => {
    setSelectedUserIds(new Set());
    setShowClearDialog(false);
  };

  const clearHistory = () => {
    setHistory([]);
    setResult(null);
  };

  const getSelectedCount = (): number => selectedUserIds.size;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* AlertDialog pour confirmation */}
      <AlertDialog isOpen={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[400px]">
              <AlertDialog.CloseTrigger />
              <AlertDialog.Header>
                <AlertDialog.Icon status="warning" />
                <AlertDialog.Heading>Effacer la sélection</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  Vous allez effacer tous les utilisateurs sélectionnés. Cette
                  action est réversible.
                </p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button
                  slot="close"
                  variant="tertiary"
                  onPress={() => setShowClearDialog(false)}
                >
                  Annuler
                </Button>
                <Button
                  slot="close"
                  variant="danger"
                  onPress={clearAllSelected}
                >
                  Effacer
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary-100 dark:bg-primary-900/20">
              <Bell className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                Test des Notifications
              </h1>
              <p className="text-default-500">
                Envoyez des notifications en temps réel via WebSocket
              </p>
            </div>
          </div>
          <Button variant="secondary" onPress={loadUsers}>
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="w-full">
            <Card.Content className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <Card.Description className="text-primary-700 dark:text-primary-300">
                    Total Utilisateurs
                  </Card.Description>
                  <Card.Title className="text-2xl font-bold text-primary-800 dark:text-primary-200">
                    {allUsers.length}
                  </Card.Title>
                </div>
                <Users className="w-8 h-8 text-primary-500" />
              </div>
            </Card.Content>
          </Card>

          <Card className="w-full">
            <Card.Content className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <Card.Description className="text-danger-700 dark:text-danger-300">
                    Super Admins
                  </Card.Description>
                  <Card.Title className="text-2xl font-bold text-danger-800 dark:text-danger-200">
                    {allUsers.filter((u) => u.role === "super_admin").length}
                  </Card.Title>
                </div>
                <UserCog className="w-8 h-8 text-danger-500" />
              </div>
            </Card.Content>
          </Card>

          <Card className="w-full">
            <Card.Content className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <Card.Description className="text-warning-700 dark:text-warning-300">
                    Admins
                  </Card.Description>
                  <Card.Title className="text-2xl font-bold text-warning-800 dark:text-warning-200">
                    {allUsers.filter((u) => u.role === "admin").length}
                  </Card.Title>
                </div>
                <User className="w-8 h-8 text-warning-500" />
              </div>
            </Card.Content>
          </Card>

          <Card className="w-full">
            <Card.Content className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <Card.Description className="text-success-700 dark:text-success-300">
                    Sélectionnés
                  </Card.Description>
                  <Card.Title className="text-2xl font-bold text-success-800 dark:text-success-200">
                    {getSelectedCount()}
                  </Card.Title>
                </div>
                <CheckCircle className="w-8 h-8 text-success-500" />
              </div>
            </Card.Content>
          </Card>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Configuration Card */}
          <Card className="w-full">
            <Card.Header>
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" />
                <Card.Title>Configuration</Card.Title>
              </div>
            </Card.Header>
            <Card.Content className="space-y-6">
              {/* Type de notification */}
              <div className="space-y-2">
                <Label>Type de notification</Label>
                <Select
                  className="w-full"
                  placeholder="Sélectionner un type"
                  value={notificationType}
                  onChange={setNotificationType}
                >
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {notificationTypes.map((type) => (
                        <ListBox.Item
                          key={type.id}
                          id={type.id}
                          textValue={type.name}
                        >
                          <div className="flex items-center gap-2">
                            <span>{type.name}</span>
                          </div>
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </div>

              {/* Priorité */}
              <div className="space-y-2">
                <Label>Priorité</Label>
                <Select
                  className="w-full"
                  placeholder="Sélectionner une priorité"
                  value={priority}
                  onChange={setPriority}
                >
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {priorityOptions.map((opt) => (
                        <ListBox.Item
                          key={opt.id}
                          id={opt.id}
                          textValue={opt.name}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-3 h-3 rounded-full bg-${
                                opt.variant === "danger"
                                  ? "red"
                                  : opt.variant === "danger-soft"
                                    ? "orange"
                                    : opt.variant === "secondary"
                                      ? "blue"
                                      : "gray"
                              }-500`}
                            />
                            <span>{opt.name}</span>
                          </div>
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </div>

              {/* Message personnalisé */}
              <div className="space-y-2">
                <Label>Message personnalisé (optionnel)</Label>
                <TextArea
                  placeholder="Message personnalisé pour la notification..."
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                />
                <Description id="message-description">
                  {customMessage.length} / 500 caractères
                </Description>
              </div>
            </Card.Content>
          </Card>

          {/* Destinataires Card */}
          <Card className="w-full">
            <Card.Header>
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-success-500" />
                <Card.Title>Destinataires</Card.Title>
              </div>
            </Card.Header>
            <Card.Content className="space-y-6">
              <Tabs className="w-full" defaultSelectedKey="specific">
                <Tabs.ListContainer>
                  <Tabs.List aria-label="Destinataires">
                    <Tabs.Tab id="specific" key="specific">
                      Utilisateurs spécifiques
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="admins" key="admins">
                      Tous les Admins
                      <Tabs.Indicator />
                    </Tabs.Tab>
                    <Tabs.Tab id="all" key="all">
                      Tous les utilisateurs
                      <Tabs.Indicator />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>

                {/* Panel - Utilisateurs spécifiques */}
                <Tabs.Panel id="specific" className="space-y-4 pt-4">
                  {/* Recherche */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="Rechercher un utilisateur..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onPress={selectAllFiltered}
                    >
                      Tout sélectionner
                    </Button>
                    <Button
                      variant="danger-soft"
                      size="sm"
                      onPress={() => setShowClearDialog(true)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {loadingUsers ? (
                    <div className="flex justify-center py-8">
                      <Spinner size="lg" />
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="text-center py-8 border-2 border-dashed border-default-200 rounded-lg">
                      <Users className="w-12 h-12 mx-auto text-default-400 mb-3" />
                      <p className="text-default-500">
                        Aucun utilisateur trouvé
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {filteredUsers.map((user) => (
                        <div
                          key={user.id}
                          className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                            selectedUserIds.has(user.id)
                              ? "bg-primary-50 dark:bg-primary-950/20 border border-primary-200"
                              : "hover:bg-default-100"
                          }`}
                        >
                          <Checkbox
                            id={`user-${user.id}`}
                            isSelected={selectedUserIds.has(user.id)}
                            onChange={(isSelected) => {
                              const newSet = new Set(selectedUserIds);
                              if (isSelected) {
                                newSet.add(user.id);
                              } else {
                                newSet.delete(user.id);
                              }
                              setSelectedUserIds(newSet);
                            }}
                          >
                            <Checkbox.Control>
                              <Checkbox.Indicator />
                            </Checkbox.Control>
                            <Checkbox.Content>
                              <Label htmlFor={`user-${user.id}`}>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <p className="font-medium">
                                      {user.fullName}
                                    </p>
                                    <Button
                                      variant={getRoleVariant(user.role)}
                                      size="sm"
                                      className="text-xs"
                                    >
                                      {getRoleLabel(user.role)}
                                    </Button>
                                  </div>
                                  <p className="text-sm text-default-500">
                                    {user.email}
                                  </p>
                                </div>
                              </Label>
                            </Checkbox.Content>
                          </Checkbox>
                        </div>
                      ))}
                    </div>
                  )}

                  <Button
                    variant={getSelectedCount() === 0 ? "secondary" : "primary"}
                    onPress={() => handleSendNotification("specific_user")}
                    className="w-full"
                    isDisabled={getSelectedCount() === 0 || loading}
                  >
                    <Send className="w-4 h-4" />
                    {loading
                      ? "Envoi en cours..."
                      : `Envoyer aux utilisateurs sélectionnés (${getSelectedCount()})`}
                  </Button>
                </Tabs.Panel>

                {/* Panel - Tous les Admins */}
                <Tabs.Panel id="admins" className="space-y-4 pt-4">
                  <div className="space-y-3">
                    <p className="text-default-500">
                      Envoyer une notification à tous les {admins.length}{" "}
                      administrateurs
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {admins.slice(0, 5).map((admin) => (
                        <Button
                          key={admin.id}
                          variant="secondary"
                          size="sm"
                          className="text-xs"
                        >
                          {admin.fullName}
                        </Button>
                      ))}
                      {admins.length > 5 && (
                        <Button variant="tertiary" size="sm">
                          +{admins.length - 5} autres
                        </Button>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="danger-soft"
                    onPress={() => handleSendNotification("all_admins")}
                    className="w-full"
                    isDisabled={admins.length === 0 || loading}
                  >
                    <UserCog className="w-5 h-5" />
                    {loading
                      ? "Envoi en cours..."
                      : `Envoyer à tous les Admins (${admins.length})`}
                  </Button>
                </Tabs.Panel>

                {/* Panel - Tous les utilisateurs */}
                <Tabs.Panel id="all" className="space-y-4 pt-4">
                  <p className="text-default-500">
                    Envoyer une notification à tous les {allUsers.length}{" "}
                    utilisateurs
                  </p>
                  <Button
                    variant="danger"
                    onPress={() => handleSendNotification("all_users")}
                    className="w-full"
                    isDisabled={allUsers.length === 0 || loading}
                  >
                    <Globe className="w-5 h-5" />
                    {loading
                      ? "Envoi en cours..."
                      : `Envoyer à tous (${allUsers.length})`}
                  </Button>
                </Tabs.Panel>
              </Tabs>
            </Card.Content>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Result Card */}
          <Card className="w-full">
            <Card.Header>
              <Card.Title>Résultat</Card.Title>
            </Card.Header>
            <Card.Content>
              {result ? (
                <div
                  className={`p-4 rounded-lg ${result.success ? "bg-success-50 dark:bg-success-950/20" : "bg-danger-50 dark:bg-danger-950/20"}`}
                >
                  <div className="flex items-start gap-3">
                    {result.success ? (
                      <CheckCircle className="w-6 h-6 text-success-500" />
                    ) : (
                      <XCircle className="w-6 h-6 text-danger-500" />
                    )}
                    <div className="flex-1">
                      <h3
                        className={`font-semibold ${result.success ? "text-success-800 dark:text-success-300" : "text-danger-800 dark:text-danger-300"}`}
                      >
                        {result.success ? "Succès !" : "Échec"}
                      </h3>
                      <p className="text-sm mt-1 text-default-600">
                        {result.message || result.error}
                      </p>
                      {result.success && result.data && (
                        <details className="mt-3">
                          <summary className="text-xs cursor-pointer text-primary">
                            Voir les détails
                          </summary>
                          <pre className="mt-2 p-2 bg-default-100 dark:bg-default-800 rounded text-xs overflow-x-auto">
                            {JSON.stringify(result.data, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-default-500">
                  <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Envoyez une notification pour voir le résultat</p>
                </div>
              )}
            </Card.Content>
          </Card>

          {/* History Card */}
          <Card className="w-full">
            <Card.Header>
              <div className="flex justify-between items-center w-full">
                <Card.Title>Historique</Card.Title>
                {history.length > 0 && (
                  <Button variant="ghost" size="sm" onPress={clearHistory}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </Card.Header>
            <Card.Content>
              {history.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg border ${item.success ? "border-success-200 dark:border-success-800" : "border-danger-200 dark:border-danger-800"}`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">
                              {item.notificationType}
                            </p>
                            <Button
                              variant={
                                item.priority === "Urgent"
                                  ? "danger"
                                  : item.priority === "Haute"
                                    ? "danger-soft"
                                    : item.priority === "Moyenne"
                                      ? "secondary"
                                      : "tertiary"
                              }
                              size="sm"
                              className="text-xs h-6"
                            >
                              {item.priority}
                            </Button>
                          </div>
                          <p className="text-xs text-default-500 mt-1">
                            {item.message}
                          </p>
                        </div>
                        <Button
                          variant={item.success ? "secondary" : "danger-soft"}
                          size="sm"
                          className="text-xs"
                        >
                          {item.success
                            ? `${item.count}/${item.total}`
                            : "Échec"}
                        </Button>
                      </div>
                      <p className="text-xs text-default-400 mt-2 text-right">
                        {item.time}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-default-500">
                  <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Aucun test effectué</p>
                </div>
              )}
            </Card.Content>
          </Card>

          {/* Info Card */}
          <Card className="w-full">
            <Card.Content className="p-4">
              <div className="flex items-start gap-3">
                <Star className="w-5 h-5 text-primary-500 mt-0.5" />
                <div>
                  <Card.Title className="text-primary-800 dark:text-primary-300">
                    💡 À propos
                  </Card.Title>
                  <Card.Description className="mt-1">
                    <ul className="text-sm space-y-1 list-disc list-inside">
                      <li>Notifications WebSocket en temps réel</li>
                      <li>Compatible avec tous les rôles</li>
                      <li>
                        Support des priorités (Urgent, Haute, Moyenne, Basse)
                      </li>
                      <li>Messages personnalisables</li>
                      <li>Historique des envois</li>
                    </ul>
                  </Card.Description>
                </div>
              </div>
            </Card.Content>
          </Card>
        </div>
      </div>
    </div>
  );
}

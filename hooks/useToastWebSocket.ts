// hooks/useToastWebSocket.ts
"use client";

import { useEffect } from "react";
import { toast } from "@heroui/react";
import { useSocket } from "./useSocket";

interface ToastMessage {
  title: string;
  message: string;
  type: "success" | "danger" | "warning" | "info";
  missionId: string;
  oldStatus: string;
  newStatus: string;
  updatedBy: string;
  timestamp: string;
  performedBy?: string; // Ajouté pour identifier qui a fait l'action
}

export const useToastWebSocket = (userId?: string, userRole?: string) => {
  const { isConnected, on, off, joinRoom } = useSocket({ userId, userRole });

  useEffect(() => {
    if (!isConnected) return;

    // Rejoindre la room super-admin-room
    if (userRole === "super_admin") {
      joinRoom("super-admin-room");
    }
    
    // Joindre la room spécifique à l'utilisateur
    if (userId) {
      joinRoom(`user-${userId}`);
    }

    const handleShowToast = (data: ToastMessage) => {
      console.log("🍞 Toast reçu:", data);
      console.log("Performed by:", data.performedBy);
      console.log("Current user:", userId);
      
      // NE PAS afficher le toast si l'utilisateur actuel est celui qui a effectué l'action
      if (data.performedBy === userId) {
        console.log("🍞 Toast ignoré - action effectuée par l'utilisateur actuel");
        return;
      }
      
      const toastConfig = {
        description: data.message,
        timeout: 5000,
      };

      switch (data.type) {
        case "success":
          toast.success(data.title, toastConfig);
          break;
        case "danger":
          toast.danger(data.title, toastConfig);
          break;
        case "warning":
          toast.warning(data.title, toastConfig);
          break;
        default:
          toast.info(data.title, toastConfig);
          break;
      }
    };

    on("show-toast", handleShowToast);
    return () => off("show-toast", handleShowToast);
  }, [isConnected, on, off, joinRoom, userId, userRole]);
};
// components/SubStatusChangeModal.tsx
"use client";

import { useState } from "react";
import { Button, Modal, toast } from "@heroui/react";
import { CheckCircle, XCircle, Archive, RotateCcw, AlertTriangle, Info } from "lucide-react";

interface SubStatusChangeModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  subMissionId: string;
  subMissionTitle: string;
  currentStatus: string;
  newStatus: string;
  onConfirm: () => Promise<void>;
  onRefreshData?: () => Promise<void>;
}

const statusConfig: Record<string, {
  title: string;
  icon: React.ReactNode;
  color: string;
  message: string;
  buttonText: string;
  buttonColor: string;
  description: string;
  successMessage: string;
}> = {
  "terminée": {
    title: "Marquer comme terminée",
    icon: <CheckCircle className="w-5 h-5 text-green-500" />,
    color: "success",
    message: "Vous êtes sur le point de marquer ce sous-ticket comme terminé.",
    description: "Cette action indiquera que le travail sur ce sous-ticket est terminé.",
    buttonText: "Confirmer la terminaison",
    buttonColor: "success",
    successMessage: "Sous-ticket marqué comme terminé avec succès !",
  },
  "annulée": {
    title: "Annuler le sous-ticket",
    icon: <XCircle className="w-5 h-5 text-red-500" />,
    color: "danger",
    message: "Vous êtes sur le point d'annuler ce sous-ticket.",
    description: "Cette action annulera le sous-ticket et le retirera des sous-tickets en cours. Cette opération est irréversible.",
    buttonText: "Confirmer l'annulation",
    buttonColor: "danger",
    successMessage: "Sous-ticket annulé avec succès !",
  },
  "cloturee": {
    title: "Clôturer le sous-ticket",
    icon: <Archive className="w-5 h-5 text-gray-500" />,
    color: "default",
    message: "Vous êtes sur le point de clôturer ce sous-ticket.",
    description: "La clôture finalise le sous-ticket après qu'il ait été terminé. Cette action est irréversible.",
    buttonText: "Confirmer la clôture",
    buttonColor: "default",
    successMessage: "Sous-ticket clôturé avec succès !",
  },
  "en_cours": {
    title: "Remettre en cours",
    icon: <RotateCcw className="w-5 h-5 text-yellow-500" />,
    color: "warning",
    message: "Vous êtes sur le point de remettre ce sous-ticket en cours.",
    description: "Cette action réouvrira le sous-ticket et le remettra dans la liste des sous-tickets en cours.",
    buttonText: "Confirmer la réouverture",
    buttonColor: "warning",
    successMessage: "Sous-ticket remis en cours avec succès !",
  },
};

export function SubStatusChangeModal({
  isOpen,
  onOpenChange,
  subMissionId,
  subMissionTitle,
  currentStatus,
  newStatus,
  onConfirm,
  onRefreshData,
}: SubStatusChangeModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = statusConfig[newStatus] || statusConfig["terminée"];

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await onConfirm();
      
      toast.success(config.successMessage);
      
      onOpenChange(false);
      if (onRefreshData) await onRefreshData();
    } catch (err: any) {
      console.error("Error confirming status change:", err);
      const errorMessage = err.message || "Une erreur est survenue lors de la mise à jour.";
      setError(errorMessage);
      toast.danger(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[450px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Icon className={`bg-${config.color}-100 text-${config.color}-600`}>
                {config.icon}
              </Modal.Icon>
              <Modal.Heading>{config.title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className="space-y-4">
                {/* Message principal */}
                <div className="p-4 bg-gray-50 dark:bg-zinc-800 rounded-lg">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-gray-700 dark:text-gray-300 font-medium">
                        {config.message}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {config.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sous-ticket concerné */}
                <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
                  <p className="font-medium text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-orange-500" />
                    Sous-ticket concerné :
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 ml-6">
                    {subMissionTitle}
                  </p>
                </div>

                {/* Message d'erreur */}
                {error && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {error}
                    </p>
                  </div>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" slot="close">
                Annuler
              </Button>
              <Button 
                variant="primary" 
                onPress={handleConfirm}
                isPending={isSubmitting}
                className="min-w-[120px]"
              >
                {config.buttonText}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
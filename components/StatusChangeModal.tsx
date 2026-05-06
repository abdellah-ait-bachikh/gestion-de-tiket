// components/StatusChangeModal.tsx
"use client";

import { useState, useCallback } from "react";
import { Button, Modal, toast, Spinner } from "@heroui/react";
import {
  CheckCircle,
  XCircle,
  Archive,
  RotateCcw,
  AlertTriangle,
  Info,
} from "lucide-react";

interface StatusChangeModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  missionId: string;
  missionTitle: string;
  currentStatus: string;
  newStatus: string;
  onConfirm: () => Promise<{ success: boolean; message?: string } | void>;
}

const statusConfig: Record<
  string,
  {
    title: string;
    icon: React.ReactNode;
    color: string;
    message: string;
    buttonText: string;
    buttonColor: string;
    description: string;
    successMessage: string;
  }
> = {
  terminee: {
    title: "Marquer comme terminée",
    icon: <CheckCircle className="w-5 h-5 text-green-500" />,
    color: "success",
    message: "Vous êtes sur le point de marquer ce ticket comme terminé.",
    description:
      "Cette action indiquera que le travail sur ce ticket est terminé.",
    buttonText: "Confirmer la terminaison",
    buttonColor: "success",
    successMessage: "Ticket marqué comme terminé avec succès !",
  },
  annulee: {
    title: "Annuler le ticket",
    icon: <XCircle className="w-5 h-5 text-red-500" />,
    color: "danger",
    message: "Vous êtes sur le point d'annuler ce ticket.",
    description:
      "Cette action annulera le ticket et le retirera des tickets en cours. Cette opération est irréversible.",
    buttonText: "Confirmer l'annulation",
    buttonColor: "danger",
    successMessage: "Ticket annulé avec succès !",
  },
  cloturee: {
    title: "Clôturer le ticket",
    icon: <Archive className="w-5 h-5 text-gray-500" />,
    color: "default",
    message: "Vous êtes sur le point de clôturer ce ticket.",
    description:
      "La clôture finalise le ticket après qu'il ait été terminé. Cette action est irréversible.",
    buttonText: "Confirmer la clôture",
    buttonColor: "default",
    successMessage: "Ticket clôturé avec succès !",
  },
  en_cours: {
    title: "Remettre en cours",
    icon: <RotateCcw className="w-5 h-5 text-yellow-500" />,
    color: "warning",
    message: "Vous êtes sur le point de remettre ce ticket en cours.",
    description:
      "Cette action réouvrira le ticket et le remettra dans la liste des tickets en cours.",
    buttonText: "Confirmer la réouverture",
    buttonColor: "warning",
    successMessage: "Ticket remis en cours avec succès !",
  },
};

export function StatusChangeModal({
  isOpen,
  onOpenChange,
  missionId,
  missionTitle,
  currentStatus,
  newStatus,
  onConfirm,
}: StatusChangeModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const config = statusConfig[newStatus] || statusConfig["terminee"];

  // components/StatusChangeModal.tsx
// Modifie le handleConfirm comme ceci :

const handleConfirm = useCallback(async () => {
  if (isSubmitting) return;

  setIsSubmitting(true);

  try {
    const result = await onConfirm();

    if (result && result.success === false) {
      toast.danger(result.message || "Une erreur est survenue");
      setIsSubmitting(false);
      return;
    }

    // ✅ Succès - fermer le modal
    setIsSubmitting(false);
    onOpenChange(false);
    
    // 🔥 SUPPRIME CE TOAST.SUCCESS
    // toast.success(config.successMessage);
    
  } catch (err: any) {
    console.error("Error confirming status change:", err);
    const errorMessage = err.message || "Une erreur est survenue lors de la mise à jour.";

    if (errorMessage.includes("assignation")) {
      toast.warning(errorMessage, {
        timeout: 0,
        description: "Veuillez vérifier les assignations avant de continuer.",
      });
    } else {
      toast.danger(errorMessage, {
        timeout: 0,
      });
    }
    setIsSubmitting(false);
  }
}, [onConfirm, onOpenChange, isSubmitting]);
  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[550px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Icon
                className={`bg-${config.color}-100 text-${config.color}-600`}
              >
                {config.icon}
              </Modal.Icon>
              <Modal.Heading>{config.title}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className="space-y-4">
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

                <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
                  <p className="font-medium text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-orange-500" />
                    Ticket concerné :
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 ml-6">
                    {missionTitle}
                  </p>
                </div>
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" slot="close" isDisabled={isSubmitting}>
                Annuler
              </Button>
              <Button
                variant="primary"
                onPress={handleConfirm}
                isDisabled={isSubmitting}
                className="min-w-[120px]"
              >
                {isSubmitting ? (
                  <>
                    <Spinner color="current" size="sm" />
                    <span className="ml-2">Chargement...</span>
                  </>
                ) : (
                  config.buttonText
                )}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

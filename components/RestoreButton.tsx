// components/RestoreButton.tsx
"use client";

import { useState } from "react";
import { Button, Tooltip, toast, AlertDialog } from "@heroui/react";
import { Undo2, X } from "lucide-react";

interface RestoreButtonProps {
  entityId: string;
  entityName: string;
  entityType: string;
  onRestore: (id: string) => Promise<void>;
  onRestoreSuccess?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  isIconOnly?: boolean;
  variant?: "ghost" | "outline" | "primary" | "secondary" | "tertiary" | "danger" | "danger-soft";
  disabled?: boolean;
  buttonText?: string;
}

export default function RestoreButton({
  entityId,
  entityName,
  entityType,
  onRestore,
  onRestoreSuccess,
  className = "",
  size = "sm",
  isIconOnly = true,
  variant = "ghost",
  disabled = false,
  buttonText,
}: RestoreButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleRestore = async () => {
    setIsDialogOpen(false);

    try {
      await onRestore(entityId);

      toast.success(`${entityType} restauré(e)`, {
        description: `Le/La ${entityType.toLowerCase()} "${entityName}" a été restauré(e) avec succès`,
      });

      if (onRestoreSuccess) {
        onRestoreSuccess();
      }
    } catch (error) {
      console.error(`Error restoring ${entityType}:`, error);
      toast.danger("Erreur", {
        description: `Impossible de restaurer le/la ${entityType.toLowerCase()}`,
      });
    }
  };

  return (
    <>
      <Tooltip delay={0}>
        <Tooltip.Trigger>
          <Button
            isIconOnly={isIconOnly}
            size={size}
            variant={variant}
            className={className}
            onPress={() => setIsDialogOpen(true)}
            isDisabled={disabled}
          >
            {!buttonText && <Undo2 className="w-4 h-4" />}
            {buttonText && buttonText}
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content showArrow>
          <Tooltip.Arrow />
          <p>Restaurer</p>
        </Tooltip.Content>
      </Tooltip>

      <AlertDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[400px]">
              <AlertDialog.Header className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <AlertDialog.Icon status="success" />
                  <AlertDialog.Heading>
                    Confirmer la restauration
                  </AlertDialog.Heading>
                </div>
                <AlertDialog.CloseTrigger>
                  <X className="w-4 h-4" />
                </AlertDialog.CloseTrigger>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  Êtes-vous sûr de vouloir restaurer{" "}
                  {entityType.toLowerCase()} <strong>"{entityName}"</strong> ?
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Cette action remettra l'élément dans son état d'origine et il sera à nouveau visible.
                </p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button
                  variant="tertiary"
                  onPress={() => setIsDialogOpen(false)}
                >
                  Annuler
                </Button>
                <Button
                  onPress={handleRestore}
                  className="bg-success text-white hover:bg-success-600"
                
                ><Undo2 className="w-4 h-4" />
                  Restaurer
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </>
  );
}
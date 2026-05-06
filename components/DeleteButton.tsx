// components/DeleteButton.tsx
"use client";

import { useState } from "react";
import { Button, Tooltip, toast, AlertDialog } from "@heroui/react";
import { Trash2, X } from "lucide-react";

interface DeleteButtonProps {
  entityId: string;
  entityName: string;
  entityType: string;
  onDelete: (id: string) => Promise<void>;
  onDeleteSuccess?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  isIconOnly?: boolean;
  variant?:
    | "ghost"
    | "danger"
    | "danger-soft"
    | "outline"
    | "primary"
    | "secondary"
    | "tertiary";
  disabled?: boolean;
  buttonText?: string;
  selectedYear?: number; 
}

export default function DeleteButton({
  entityId,
  entityName,
  entityType,
  onDelete,
  onDeleteSuccess,
  className = "",
  size = "sm",
  isIconOnly = true,
  variant = "ghost",
  disabled = false,
  buttonText,selectedYear
}: DeleteButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = async () => {
    setIsDialogOpen(false);

    try {
      await onDelete(entityId);

      toast.success(`${entityType} supprimé(e)`, {
        description: `Le/La ${entityType.toLowerCase()} "${entityName}" a été supprimé(e) définitivement`,
      });

      if (onDeleteSuccess) {
        onDeleteSuccess();
      }
    } catch (error) {
      console.error(`Error deleting ${entityType}:`, error);
      toast.danger("Erreur", {
        description: `Impossible de supprimer le/la ${entityType.toLowerCase()}`,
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
            {!buttonText && <Trash2 className="w-4 h-4" />}
            {buttonText && buttonText}
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content showArrow>
          <Tooltip.Arrow />
          <p>Supprimer définitivement</p>
        </Tooltip.Content>
      </Tooltip>

      <AlertDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[400px]">
              <AlertDialog.Header className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <AlertDialog.Icon status="danger" />
                  <AlertDialog.Heading>
                    Confirmer la suppression
                  </AlertDialog.Heading>
                </div>
                <AlertDialog.CloseTrigger>
                  <X className="w-4 h-4" />
                </AlertDialog.CloseTrigger>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  Êtes-vous sûr de vouloir supprimer définitivement{" "}
                  {entityType.toLowerCase()} <strong>"{entityName}"</strong> ?
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Cette action est irréversible. La mission sera définitivement supprimée du système.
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
                  onPress={handleDelete}
                  className="bg-danger text-white hover:bg-danger-600"
                >
                  <Trash2 className="w-4 h-4" />
                  Supprimer
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </>
  );
}
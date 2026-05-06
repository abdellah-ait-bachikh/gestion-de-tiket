// components/LogoutButton.tsx
"use client";

import { Button, AlertDialog } from "@heroui/react";
import { LogOut, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "@heroui/react";
import { logoutAction } from "@/app/actions/login";

interface LogoutButtonProps {
  className?: string;
  variant?: "ghost" | "danger" | "danger-soft" | "outline" | "primary" | "secondary" | "tertiary" | undefined;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
  isIconOnly: boolean;
}

export default function LogoutButton({ 
  className = "", 
  variant = "danger-soft",
  size = "md",
  fullWidth = false,
  isIconOnly = false
}: LogoutButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleLogout = async () => {
    setIsLoading(true);
    setIsDialogOpen(false);
    
    startTransition(async () => {
      try {
        const result = await logoutAction();
        
        if (result.success) {
          toast.success("Déconnexion réussie", {
            description: "À bientôt !",
          });
          
          router.push("/login");
          router.refresh();
        } else {
          toast.danger("Erreur lors de la déconnexion", {
            description: result.error || "Veuillez réessayer",
          });
        }
      } catch (error) {
        console.error("Logout error:", error);
        toast.danger("Erreur lors de la déconnexion", {
          description: "Une erreur inattendue s'est produite",
        });
      } finally {
        setIsLoading(false);
      }
    });
  };

  const openDialog = () => {
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
  };

  return (
    <>
      <Button
        onClick={openDialog}
        isPending={isLoading || isPending}
        isDisabled={isLoading || isPending}
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        className={className}
        isIconOnly={isIconOnly}
      >
        <LogOut />
      </Button>

      <AlertDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-[400px]">
              <AlertDialog.Header className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <AlertDialog.Icon status="danger" />
                  <AlertDialog.Heading>Confirmer la déconnexion</AlertDialog.Heading>
                </div>
                <AlertDialog.CloseTrigger >
                
                </AlertDialog.CloseTrigger>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>
                  Êtes-vous sûr de vouloir vous déconnecter ? 
                  Vous devrez vous reconnecter pour accéder à votre compte.
                </p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button 
                  variant="tertiary"
                  onClick={closeDialog}
                >
                  Annuler
                </Button>
                <Button 
                  variant="danger"
                  onClick={handleLogout}
                  isPending={isLoading || isPending}
                >
                  Se déconnecter
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </>
  );
}
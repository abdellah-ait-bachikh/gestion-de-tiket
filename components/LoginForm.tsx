"use client";

import {
  Button,
  Input,
  TextField,
  Label,
  FieldError,
  toast,
} from "@heroui/react";
import {
  Mail,
  Lock,
  ArrowRight,
  LogIn,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import { ModeToggle } from "@/components/ModeToggle";
import { useState, useTransition, useMemo } from "react";
import { z } from "zod";
import { loginSchema } from "@/lib/validations/login";
import { loginAction } from "@/app/actions/login";
import { useRouter } from "next/navigation";

type FormErrors = {
  email?: string[];
  password?: string[];
  general?: string;
};

export default function LoginForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [clientErrors, setClientErrors] = useState<FormErrors>({});
  const [serverErrors, setServerErrors] = useState<FormErrors>({});

  // Check if there are any validation errors (client or server)
  const hasValidationErrors = useMemo(() => {
    // Check client errors
    const hasClientErrors = Object.values(clientErrors).some(
      (errors) => errors && errors.length > 0,
    );

    // Check server errors (excluding general error which is handled separately)
    const hasServerFieldErrors =
      (serverErrors.email && serverErrors.email.length > 0) ||
      (serverErrors.password && serverErrors.password.length > 0);

    return hasClientErrors || hasServerFieldErrors;
  }, [clientErrors, serverErrors]);

  // Check if form is empty or has only spaces
  const isFormEmpty = useMemo(() => {
    return !formData.email.trim() || !formData.password.trim();
  }, [formData.email, formData.password]);

  // Button should be disabled if:
  // 1. There are validation errors (client or server field errors)
  // 2. Form is empty
  // 3. Form is submitting (isPending)
  const isSubmitDisabled = isPending || isFormEmpty || hasValidationErrors;

  // Validate a specific field and return all errors
  const validateField = (name: string, value: string): string[] => {
    try {
      if (name === "email") {
        loginSchema.shape.email.parse(value);
        return [];
      } else if (name === "password") {
        loginSchema.shape.password.parse(value);
        return [];
      }
      return [];
    } catch (error) {
      if (error instanceof z.ZodError) {
        return error.issues.map((issue) => issue.message);
      }
      return [];
    }
  };

  // Handle input change - validate immediately while typing
  const handleChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Validate immediately while typing (client validation continues to work)
    const fieldErrors = validateField(name, value);
    setClientErrors((prev) => ({ ...prev, [name]: fieldErrors }));

    // CRITICAL: Clear ALL server errors when ANY field changes
    // This allows the user to retry submission after a server error
    if (serverErrors.email || serverErrors.password || serverErrors.general) {
      setServerErrors({}); // Reset all server errors at once
    }
  };

  // Validate all fields before submit
  const validateClientForm = (formData: {
    email: string;
    password: string;
  }): boolean => {
    try {
      loginSchema.parse(formData);
      setClientErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: FormErrors = {};

        error.issues.forEach((issue) => {
          const fieldName = issue.path[0] as keyof FormErrors;
          if (fieldName && fieldName !== "general") {
            if (!newErrors[fieldName]) {
              newErrors[fieldName] = [];
            }
            // Use type assertion to tell TypeScript this is safe
            (newErrors[fieldName] as string[]).push(issue.message);
          }
        });

        setClientErrors(newErrors);
      }
      return false;
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Don't submit if button is disabled
    if (isSubmitDisabled) {
      return;
    }

    // Clear previous server errors before new submission
    setServerErrors({});

    // Validate form on client before submission
    if (!validateClientForm(formData)) {
      // Show toast for client validation errors
      toast.warning("Veuillez corriger les erreurs dans le formulaire", {
        description: "Certains champs ne sont pas valides",
      });
      return;
    }

    // Create FormData object for server action
    const formDataObj = new FormData();
    formDataObj.append("email", formData.email);
    formDataObj.append("password", formData.password);

    // Submit to server using server action
    startTransition(async () => {
      const result = await loginAction(null, formDataObj);

      if (!result.success) {
        // Display server-side errors
        if (result.errors) {
          // Check if it's a general authentication error (incorrect email/password)
          if (
            result.errors.general &&
            result.errors.general.includes("Email ou mot de passe incorrect")
          ) {
            // Transform general error into field-specific errors
            setServerErrors({
              email: ["Email ou mot de passe incorrect"],
              password: ["Email ou mot de passe incorrect"],
              general: undefined, // Clear general error
            });

            // Show toast for the error
            toast.danger("Identifiants incorrects", {
              description: "Veuillez vérifier votre email et mot de passe",
              indicator: <AlertCircle className="w-4 h-4" />,
            });
          } else {
            // Handle other server errors normally
            setServerErrors(result.errors);

            // Show general error as toast if exists
            if (result.errors.general) {
              toast.danger(result.errors.general, {
                description: "Veuillez réessayer plus tard",
                indicator: <AlertCircle className="w-4 h-4" />,
              });
            }

            // Show field-specific errors
            if (result.errors.email) {
              toast.danger("Email invalide", {
                description: result.errors.email[0],
              });
            }

            if (result.errors.password) {
              toast.danger("Mot de passe invalide", {
                description: result.errors.password[0],
              });
            }
          }
        }
      } else {
        toast.success("Connexion réussie !", {
          description: "Redirection vers votre tableau de bord...",
        });

        window.location.href = "/";
      }
    });
  };

  // Helper function to get combined errors for a field
  const getCombinedErrors = (fieldName: "email" | "password"): string[] => {
    const errors: string[] = [];

    // Add client errors (these persist during typing)
    if (clientErrors[fieldName]) {
      errors.push(...clientErrors[fieldName]!);
    }

    // Add server errors for this field (these are cleared when user types)
    if (serverErrors[fieldName]) {
      errors.push(...serverErrors[fieldName]!);
    }

    // Remove duplicates
    return [...new Set(errors)];
  };

  const isEmailInvalid = getCombinedErrors("email").length > 0;
  const isPasswordInvalid = getCombinedErrors("password").length > 0;

  return (
    <>
      <div className="absolute top-6 right-6 z-50">
        <ModeToggle />
      </div>

      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md dark:bg-zinc-950">
          {/* Main card */}
          <div className="relative bg-white dark:bg-zinc-950 rounded-2xl shadow-2xl shadow-slate-200/50 dark:shadow-slate-950/50 border border-zinc-200 dark:border-zinc-700 p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center gap-2 mb-4">
                <LogIn className="w-6 h-6" />
              </div>
              <h1 className="text-3xl font-bold">Bienvenue</h1>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">
                Connectez-vous pour accéder à votre espace
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-5">
              {/* Email Field */}
              <TextField className="w-full" isInvalid={isEmailInvalid}>
                <Label
                  htmlFor="email"
                  className="text-sm font-medium dark:text-zinc-300"
                >
                  Adresse email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-zinc-300 z-10" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="vous@exemple.com"
                    className="pl-10"
                    fullWidth
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                  />
                </div>
                {/* Display all email errors */}
                {isEmailInvalid && (
                  <div className="space-y-1 mt-1">
                    {getCombinedErrors("email").map((error, index) => (
                      <FieldError key={index}>{error}</FieldError>
                    ))}
                  </div>
                )}
              </TextField>

              {/* Password Field with Show/Hide Button */}
              <TextField className="w-full" isInvalid={isPasswordInvalid}>
                <div className="flex justify-between items-center">
                  <Label
                    htmlFor="password"
                    className="text-sm font-medium dark:text-zinc-300"
                  >
                    Mot de passe
                  </Label>
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="text-xs font-semibold hover:underline"
                  >
                    Mot de passe oublié ?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 dark:text-zinc-300 z-10" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    className="pl-10 pr-10"
                    fullWidth
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 focus:outline-none"
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {/* Display all password errors */}
                {isPasswordInvalid && (
                  <div className="space-y-1 mt-1">
                    {getCombinedErrors("password").map((error, index) => (
                      <FieldError key={index}>{error}</FieldError>
                    ))}
                  </div>
                )}
              </TextField>

              {/* Submit Button - Disabled when there are errors or form is empty */}
              <Button
                type="submit"
                isPending={isPending}
                isDisabled={isSubmitDisabled}
                fullWidth
                className="bg-success-soft text-success"
              >
                {!isPending && (
                  <>
                    Se connecter
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>

              {/* Optional: Helper text when button is disabled */}
              {isSubmitDisabled && !isPending && (
                <p className="text-xs text-center text-danger-500 mt-2">
                  {isFormEmpty && "Veuillez remplir tous les champs"}
                  {hasValidationErrors &&
                    !isFormEmpty &&
                    "Veuillez corriger les erreurs avant de continuer"}
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

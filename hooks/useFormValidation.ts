import { useState, useCallback } from "react";

type ValidationErrors = Record<string, string[]>;

interface UseFormValidationReturn<T> {
  errors: ValidationErrors;
  touched: Record<keyof T, boolean>;
  hasError: (field: keyof T) => boolean;
  getErrorMessages: (field: keyof T) => string[] | undefined;
  validateField: (field: keyof T, value: any, formData: T) => boolean;
  validateForm: (formData: T) => boolean;
  markAsTouched: (field: keyof T) => void;
  setErrorsState: (errors: ValidationErrors) => void;
  isBackendValidationError: boolean;
  setIsBackendValidationError: (value: boolean) => void;
}

export function useFormValidation<T extends Record<string, any>>(
  validateFn: (data: T) => { data: T | null; validationErrors: ValidationErrors | null }
): UseFormValidationReturn<T> {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<keyof T, boolean>>({} as Record<keyof T, boolean>);
  const [isBackendValidationError, setIsBackendValidationError] = useState(false);

  const hasError = useCallback(
    (field: keyof T) => {
      return !!errors[field as string] && errors[field as string]?.length > 0;
    },
    [errors]
  );

  const getErrorMessages = useCallback(
    (field: keyof T) => {
      return errors[field as string];
    },
    [errors]
  );

  const validateField = useCallback(
    (field: keyof T, value: any, formData: T) => {
      const { validationErrors } = validateFn(formData);
      if (validationErrors && validationErrors[field as string]) {
        setErrors((prev) => ({
          ...prev,
          [field as string]: validationErrors[field as string],
        }));
        return false;
      } else {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[field as string];
          return newErrors;
        });
        return true;
      }
    },
    [validateFn]
  );

  const validateForm = useCallback(
    (formData: T) => {
      const { validationErrors } = validateFn(formData);
      if (validationErrors) {
        setErrors(validationErrors);
        return false;
      }
      setErrors({});
      return true;
    },
    [validateFn]
  );

  const markAsTouched = useCallback((field: keyof T) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const setErrorsState = useCallback((newErrors: ValidationErrors) => {
    setErrors(newErrors);
  }, []);

  return {
    errors,
    touched,
    hasError,
    getErrorMessages,
    validateField,
    validateForm,
    markAsTouched,
    setErrorsState,
    isBackendValidationError,
    setIsBackendValidationError,
  };
}
import type {
  FieldPath,
  FieldValues,
  Path,
  RegisterOptions,
  UseFormSetError,
} from "react-hook-form";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorResponse } from "@/types/api";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 30;
export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;

export function getEmailRules<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>(): RegisterOptions<TFieldValues, TName> {
  return {
    validate: {
      required: (value: string) =>
        value.trim().length > 0 || "Email is required.",
      format: (value: string) =>
        EMAIL_REGEX.test(value.trim()) || "Please enter a valid email address.",
    },
  };
}

export function getNameRules<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>(): RegisterOptions<TFieldValues, TName> {
  return {
    validate: {
      required: (value: string) =>
        value.trim().length > 0 || "Full name is required.",
      minLength: (value: string) =>
        value.trim().length >= NAME_MIN_LENGTH ||
        `Full name must be at least ${NAME_MIN_LENGTH} characters.`,
      maxLength: (value: string) =>
        value.trim().length <= NAME_MAX_LENGTH ||
        `Full name must be at most ${NAME_MAX_LENGTH} characters.`,
    },
  };
}

export function getNewPasswordRules<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>(label = "Password"): RegisterOptions<TFieldValues, TName> {
  return {
    required: `${label} is required.`,
    minLength: {
      value: PASSWORD_MIN_LENGTH,
      message: `${label} must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    },
    validate: {
      notBlank: (value: string) =>
        value.trim().length > 0 || `${label} cannot be only spaces.`,
    },
  };
}

export function getConfirmPasswordRules<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>(
  getPassword: () => string,
  label = "password",
): RegisterOptions<TFieldValues, TName> {
  return {
    required: `Please confirm your ${label}.`,
    validate: (value: string) =>
      value === getPassword() || "Passwords do not match.",
  };
}

export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldMap: Record<string, Path<T>>,
  fallbackMessage: string,
): string | null {
  if (error && typeof error === "object") {
    const err = error as Partial<ApiErrorResponse>;
    if (err.errors && typeof err.errors === "object") {
      let mappedAny = false;
      const unmappedMessages: string[] = [];

      for (const [key, messages] of Object.entries(err.errors)) {
        const firstMessage = Array.isArray(messages) ? messages[0] : undefined;
        if (!firstMessage) continue;

        const formField = fieldMap[key];
        if (formField) {
          setError(formField, { type: "server", message: firstMessage });
          mappedAny = true;
        } else {
          unmappedMessages.push(firstMessage);
        }
      }

      if (unmappedMessages.length > 0) {
        return unmappedMessages[0];
      }

      if (mappedAny) {
        return null;
      }
    }
  }

  return getApiErrorMessage(error, fallbackMessage);
}

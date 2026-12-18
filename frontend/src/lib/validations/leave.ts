import type { FieldPath, FieldValues, RegisterOptions } from "react-hook-form";

export function getRequiredTextRules<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>(label: string, maxLength: number): RegisterOptions<TFieldValues, TName> {
  return {
    validate: {
      required: (value: string) =>
        value.trim().length > 0 || `${label} is required.`,
      maxLength: (value: string) =>
        value.trim().length <= maxLength ||
        `${label} must be at most ${maxLength} characters.`,
    },
  };
}

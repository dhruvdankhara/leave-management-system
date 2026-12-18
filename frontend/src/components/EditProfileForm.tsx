"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateProfileApi } from "@/lib/api/client";
import { formatRoleLabel } from "@/lib/leave-utils";
import {
  applyApiErrors,
  getNameRules,
  NAME_MAX_LENGTH,
} from "@/lib/validations/auth";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setAuth } from "@/store/slices/authSlice";

interface EditProfileFormValues {
  name: string;
}

export function EditProfileForm() {
  const { user } = useAppSelector((state) => state.auth);
  const roles = useAppSelector((state) => state.constraints.data.roles);
  const dispatch = useAppDispatch();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<EditProfileFormValues>({
    mode: "onTouched",
    defaultValues: {
      name: user?.name ?? "",
    },
  });

  useEffect(() => {
    if (user) {
      reset({ name: user.name });
    }
  }, [user, reset]);

  if (!user) return null;

  async function onSubmit(values: EditProfileFormValues) {
    setServerError("");

    try {
      const response = await updateProfileApi({ name: values.name.trim() });

      if (response.success && response.data?.user) {
        dispatch(setAuth({ user: response.data.user }));
        reset({ name: response.data.user.name });
        toast.success(response.message || "Profile updated successfully.");
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        setError,
        {
          name: "name",
        },
        "Could not update your profile.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">Edit Profile</h1>

      <div>
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input
                id="name"
                placeholder="Full name"
                className="h-11"
                maxLength={NAME_MAX_LENGTH}
                aria-invalid={Boolean(errors.name)}
                {...register("name", getNameRules())}
              />
              <FieldError errors={[errors.name]} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  className="h-11"
                  value={user.email}
                  disabled
                  readOnly
                />
              </Field>

              <Field>
                <FieldLabel>Role</FieldLabel>
                <div className="flex h-11 items-center">
                  <Badge variant="outline" className="h-11 px-4 text-base">
                    {formatRoleLabel(user.role, roles)}
                  </Badge>
                </div>
              </Field>
            </div>
          </FieldGroup>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              disabled={isSubmitting || !isDirty}
              onClick={() => {
                setServerError("");
                reset({ name: user.name });
              }}
            >
              Reset
            </Button>
            <Button
              className="h-11"
              type="submit"
              disabled={isSubmitting || !isDirty}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

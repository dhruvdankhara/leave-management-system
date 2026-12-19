"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { registerApi } from "@/lib/api/client";
import {
  applyApiErrors,
  getConfirmPasswordRules,
  getEmailRules,
  getNameRules,
  getNewPasswordRules,
  NAME_MAX_LENGTH,
} from "@/lib/validations/auth";
import { useAppDispatch } from "@/store/hooks";
import { setAuth } from "@/store/slices/authSlice";
import { getRoleHomePath } from "@/components/providers/AuthProvider";

interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export default function RegisterPage() {
  const [serverError, setServerError] = useState("");
  const dispatch = useAppDispatch();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    trigger,
    formState: { errors, isSubmitting, touchedFields, isSubmitted },
  } = useForm<RegisterFormValues>({
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError("");

    try {
      const response = await registerApi({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (response.success) {
        dispatch(setAuth({ user: response.data.user }));
        toast.success(
          response.message || "Account created. Please sign in to continue.",
        );
        router.replace(getRoleHomePath(response.data.user.role));
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        setError,
        {
          name: "name",
          email: "email",
          password: "password",
        },
        "Registration failed.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  return (
    <Card className="w-full border-0 bg-transparent py-0 shadow-none ring-0">
      <CardHeader className="px-0 text-center">
        <CardTitle className="text-3xl font-bold">Create account</CardTitle>
      </CardHeader>

      <CardContent className="px-0">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor="name">Full name</FieldLabel>
              <Input
                id="name"
                className="h-11 px-4"
                maxLength={NAME_MAX_LENGTH}
                placeholder="Name"
                type="text"
                aria-invalid={Boolean(errors.name)}
                {...register("name", getNameRules())}
              />
              <FieldError errors={[errors.name]} />
            </Field>

            <Field data-invalid={Boolean(errors.email)}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                className="h-11 px-4"
                placeholder="Email"
                type="email"
                aria-invalid={Boolean(errors.email)}
                {...register("email", getEmailRules())}
              />
              <FieldError errors={[errors.email]} />
            </Field>

            <Field data-invalid={Boolean(errors.password)}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                id="password"
                className="h-11"
                placeholder="Password"
                aria-invalid={Boolean(errors.password)}
                {...register("password", {
                  ...getNewPasswordRules("Password"),
                  onChange: () => {
                    if (
                      touchedFields.confirmPassword ||
                      isSubmitted ||
                      getValues("confirmPassword")
                    ) {
                      void trigger("confirmPassword");
                    }
                  },
                })}
              />
              <FieldError errors={[errors.password]} />
            </Field>

            <Field data-invalid={Boolean(errors.confirmPassword)}>
              <FieldLabel htmlFor="confirmPassword">
                Confirm password
              </FieldLabel>
              <PasswordInput
                id="confirmPassword"
                className="h-11"
                placeholder="Confirm password"
                aria-invalid={Boolean(errors.confirmPassword)}
                {...register(
                  "confirmPassword",
                  getConfirmPasswordRules(
                    () => getValues("password"),
                    "password",
                  ),
                )}
              />
              <FieldError errors={[errors.confirmPassword]} />
            </Field>

            <Button
              className="h-11 w-full"
              size="lg"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating account..." : "Create account"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center px-0">
        <p className="text-muted-foreground text-xs">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-medium">
            Login
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

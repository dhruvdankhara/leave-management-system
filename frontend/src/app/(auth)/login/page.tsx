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
import { getRoleHomePath } from "@/components/providers/AuthProvider";
import { loginApi } from "@/lib/api/client";
import { applyApiErrors, getEmailRules } from "@/lib/validations/auth";
import { useAppDispatch } from "@/store/hooks";
import { setAuth } from "@/store/slices/authSlice";

interface LoginFormValues {
  email: string;
  password: string;
}

export default function LoginPage() {
  const [serverError, setServerError] = useState("");
  const router = useRouter();
  const dispatch = useAppDispatch();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    mode: "onTouched",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError("");

    try {
      const response = await loginApi({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (response.success && response.data?.user) {
        dispatch(setAuth({ user: response.data.user }));
        toast.success(response.message || "Login successful");
        router.replace(getRoleHomePath(response.data.user.role));
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        setError,
        {
          email: "email",
          password: "password",
        },
        "Invalid email or password.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  return (
    <Card className="w-full border-0 bg-transparent py-0 shadow-none ring-0">
      <CardHeader className="px-0 text-center">
        <CardTitle className="text-3xl font-bold">Sign in</CardTitle>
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
                  required: "Password is required.",
                })}
              />
              <FieldError errors={[errors.password]} />
              <div className="flex justify-end">
                <Link
                  href="/forgot-password"
                  className="text-muted-foreground hover:text-primary text-xs underline-offset-4 hover:underline"
                >
                  Forgot ?
                </Link>
              </div>
            </Field>

            <Button
              className="h-11 w-full"
              size="lg"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>

      <CardFooter className="justify-center px-0">
        <p className="text-xs">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-primary font-medium">
            Create account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

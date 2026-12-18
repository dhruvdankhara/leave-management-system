"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  forgotPasswordApi,
  resetPasswordApi,
  verifyOtpApi,
} from "@/lib/api/client";
import {
  applyApiErrors,
  getConfirmPasswordRules,
  getEmailRules,
  getNewPasswordRules,
  OTP_LENGTH,
} from "@/lib/validations/auth";

type Step = "email" | "otp" | "reset";

interface EmailStepValues {
  email: string;
}

interface OtpStepValues {
  otp: string;
}

interface ResetStepValues {
  newPassword: string;
  confirmPassword: string;
}

const STEP_DESCRIPTIONS: Record<Step, string> = {
  email: "Enter your email to receive a 6-digit verification code",
  otp: "Enter the 6-digit verification code sent to your email",
  reset: "Choose a new password for your account",
};

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [serverError, setServerError] = useState("");
  const router = useRouter();

  const emailForm = useForm<EmailStepValues>({
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  const otpForm = useForm<OtpStepValues>({
    mode: "onTouched",
    defaultValues: { otp: "" },
  });

  const resetForm = useForm<ResetStepValues>({
    mode: "onTouched",
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  async function handleSendOtp(values: EmailStepValues) {
    setServerError("");
    const normalizedEmail = values.email.trim().toLowerCase();

    try {
      const response = await forgotPasswordApi(normalizedEmail);
      if (response.success) {
        setSubmittedEmail(normalizedEmail);
        otpForm.reset({ otp: "" });
        toast.success(response.message || "OTP sent to your email.");
        setStep("otp");
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        emailForm.setError,
        { email: "email" },
        "Unable to send OTP.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  async function handleVerifyOtp(values: OtpStepValues) {
    setServerError("");

    try {
      const response = await verifyOtpApi({
        email: submittedEmail,
        otp: values.otp,
      });
      if (response.success && response.data?.token) {
        setResetToken(response.data.token);
        resetForm.reset({ newPassword: "", confirmPassword: "" });
        toast.success(response.message || "OTP verified.");
        setStep("reset");
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        otpForm.setError,
        { otp: "otp" },
        "Invalid OTP.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  async function handleResetPassword(values: ResetStepValues) {
    setServerError("");

    try {
      const response = await resetPasswordApi({
        token: resetToken,
        new_password: values.newPassword,
      });
      if (response.success) {
        toast.success(response.message || "Password reset successful.");
        router.push("/login");
      }
    } catch (err) {
      const message = applyApiErrors(
        err,
        resetForm.setError,
        { new_password: "newPassword" },
        "Unable to reset password.",
      );
      if (message) {
        setServerError(message);
      }
    }
  }

  return (
    <Card className="w-full border-0 bg-transparent py-0 shadow-none ring-0">
      <CardHeader className="px-0 text-center">
        <CardTitle className="text-3xl font-bold">Reset password</CardTitle>
        <CardDescription>
          {step === "otp" && submittedEmail
            ? `Enter the 6-digit code sent to ${submittedEmail}`
            : STEP_DESCRIPTIONS[step]}
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0">
        {serverError && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        {step === "email" && (
          <form
            onSubmit={emailForm.handleSubmit(handleSendOtp)}
            noValidate
            className="space-y-4"
          >
            <FieldGroup className="gap-4">
              <Field data-invalid={Boolean(emailForm.formState.errors.email)}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  className="h-11 px-4"
                  type="email"
                  placeholder="Email"
                  aria-invalid={Boolean(emailForm.formState.errors.email)}
                  {...emailForm.register("email", getEmailRules())}
                />
                <FieldError errors={[emailForm.formState.errors.email]} />
              </Field>

              <Button
                className="h-11 w-full"
                size="lg"
                type="submit"
                disabled={emailForm.formState.isSubmitting}
              >
                {emailForm.formState.isSubmitting
                  ? "Sending OTP..."
                  : "Send OTP"}
              </Button>
            </FieldGroup>
          </form>
        )}

        {step === "otp" && (
          <form
            onSubmit={otpForm.handleSubmit(handleVerifyOtp)}
            noValidate
            className="space-y-4"
          >
            <FieldGroup className="gap-4">
              <Field data-invalid={Boolean(otpForm.formState.errors.otp)}>
                <FieldLabel>Verification code</FieldLabel>
                <div className="flex justify-center py-1">
                  <Controller
                    control={otpForm.control}
                    name="otp"
                    rules={{
                      required: "Verification code is required.",
                      pattern: {
                        value: /^\d+$/,
                        message: "Verification code must contain only digits.",
                      },
                      validate: (value) =>
                        value.length === OTP_LENGTH ||
                        `Please enter the ${OTP_LENGTH}-digit verification code.`,
                    }}
                    render={({ field, fieldState }) => (
                      <InputOTP
                        maxLength={OTP_LENGTH}
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(value) =>
                          field.onChange(value.replace(/\D/g, ""))
                        }
                      >
                        <InputOTPGroup>
                          <InputOTPSlot
                            index={0}
                            className="size-11"
                            aria-invalid={Boolean(fieldState.error)}
                          />
                          <InputOTPSlot
                            index={1}
                            className="size-11"
                            aria-invalid={Boolean(fieldState.error)}
                          />
                        </InputOTPGroup>
                        <InputOTPSeparator />
                        <InputOTPGroup>
                          <InputOTPSlot
                            index={2}
                            className="size-11"
                            aria-invalid={Boolean(fieldState.error)}
                          />
                          <InputOTPSlot
                            index={3}
                            className="size-11"
                            aria-invalid={Boolean(fieldState.error)}
                          />
                        </InputOTPGroup>
                        <InputOTPSeparator />
                        <InputOTPGroup>
                          <InputOTPSlot
                            index={4}
                            className="size-11"
                            aria-invalid={Boolean(fieldState.error)}
                          />
                          <InputOTPSlot
                            index={5}
                            className="size-11"
                            aria-invalid={Boolean(fieldState.error)}
                          />
                        </InputOTPGroup>
                      </InputOTP>
                    )}
                  />
                </div>
                <FieldError
                  errors={[otpForm.formState.errors.otp]}
                  className="text-center"
                />
              </Field>

              <Button
                className="h-11 w-full"
                size="lg"
                type="submit"
                disabled={otpForm.formState.isSubmitting}
              >
                {otpForm.formState.isSubmitting ? "Verifying..." : "Verify OTP"}
              </Button>

              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  otpForm.reset({ otp: "" });
                  setServerError("");
                }}
                className="text-muted-foreground hover:text-primary text-xs underline-offset-4 hover:underline"
              >
                Change email
              </button>
            </FieldGroup>
          </form>
        )}

        {step === "reset" && (
          <form
            onSubmit={resetForm.handleSubmit(handleResetPassword)}
            noValidate
            className="space-y-4"
          >
            <FieldGroup className="gap-3.5">
              <Field
                data-invalid={Boolean(resetForm.formState.errors.newPassword)}
              >
                <FieldLabel htmlFor="newPassword">New password</FieldLabel>
                <PasswordInput
                  id="newPassword"
                  className="h-11"
                  placeholder="New password"
                  aria-invalid={Boolean(resetForm.formState.errors.newPassword)}
                  {...resetForm.register("newPassword", {
                    ...getNewPasswordRules("New password"),
                    onChange: () => {
                      if (
                        resetForm.formState.touchedFields.confirmPassword ||
                        resetForm.formState.isSubmitted ||
                        resetForm.getValues("confirmPassword")
                      ) {
                        void resetForm.trigger("confirmPassword");
                      }
                    },
                  })}
                />
                <FieldError errors={[resetForm.formState.errors.newPassword]} />
              </Field>

              <Field
                data-invalid={Boolean(
                  resetForm.formState.errors.confirmPassword,
                )}
              >
                <FieldLabel htmlFor="confirmPassword">
                  Confirm new password
                </FieldLabel>
                <PasswordInput
                  id="confirmPassword"
                  className="h-11"
                  placeholder="Confirm new password"
                  aria-invalid={Boolean(
                    resetForm.formState.errors.confirmPassword,
                  )}
                  {...resetForm.register(
                    "confirmPassword",
                    getConfirmPasswordRules(
                      () => resetForm.getValues("newPassword"),
                      "new password",
                    ),
                  )}
                />
                <FieldError
                  errors={[resetForm.formState.errors.confirmPassword]}
                />
              </Field>

              <Button
                className="h-11 w-full"
                size="lg"
                type="submit"
                disabled={resetForm.formState.isSubmitting}
              >
                {resetForm.formState.isSubmitting
                  ? "Resetting..."
                  : "Reset password"}
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>

      <CardFooter className="justify-center px-0">
        <Link
          href="/login"
          className="text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 text-xs"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

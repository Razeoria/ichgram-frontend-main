import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { yupResolver } from "@hookform/resolvers/yup";

import TextField from "../../../layouts/TextField/TextField";
import Button from "../../../layouts/Button/Button";

import { signupSchema } from "./signupSchema";
import type { SignupFormInputs } from "./signupSchema";
import { selectAuth } from "../../../redux/auth/auth-selectors";

import useFieldValidation from "../../../shared/hooks/useFieldValidation";

import styles from "../Auth.module.css";

interface SignupFormProps {
  submitForm: (
    data: SignupFormInputs
  ) => Promise<{ success: boolean; error?: string }>;
  loading: boolean;
}

const fieldId = (name: keyof SignupFormInputs) => `signup-${name}`;

const SignupForm: React.FC<
  Partial<SignupFormProps> & { submitForm: SignupFormProps["submitForm"] }
> = ({ submitForm, loading = false }) => {
  const { loading: authLoading } = useSelector(selectAuth);
  const isBusy = useMemo(() => Boolean(authLoading || loading), [authLoading, loading]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormInputs>({
    resolver: yupResolver(signupSchema),
    mode: "onChange",
  });

  useFieldValidation({ control, setError, clearErrors });

  const onSubmit = async (raw: SignupFormInputs) => {
    if (isBusy || isSubmitting) return;

    const data: SignupFormInputs = {
      email: raw.email.trim().toLowerCase(),
      fullname: raw.fullname.trim(),
      username: raw.username.trim().toLowerCase(),
      password: raw.password.trim(),
    };

    const result = await submitForm(data);

    if (result.success) {
      reset();
      return;
    }

    if (result.error) {
      const msg = result.error.toLowerCase();
      if (msg.includes("email")) {
        setError("email", { type: "server", message: result.error });
      } else if (msg.includes("username")) {
        setError("username", { type: "server", message: result.error });
      } else {
        setError("password", { type: "server", message: result.error });
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
      <div className={styles.formfields}>
        <TextField
          id={fieldId("email")}
          placeholder="Email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? `${fieldId("email")}-err` : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id={`${fieldId("email")}-err`} className="errorMessage" aria-live="polite">
            {errors.email.message}
          </p>
        )}

        <TextField
          id={fieldId("fullname")}
          placeholder="Fullname"
          autoComplete="name"
          aria-invalid={!!errors.fullname}
          aria-describedby={errors.fullname ? `${fieldId("fullname")}-err` : undefined}
          {...register("fullname")}
        />
        {errors.fullname && (
          <p id={`${fieldId("fullname")}-err`} className="errorMessage" aria-live="polite">
            {errors.fullname.message}
          </p>
        )}

        <TextField
          id={fieldId("username")}
          placeholder="Username"
          autoComplete="username"
          aria-invalid={!!errors.username}
          aria-describedby={errors.username ? `${fieldId("username")}-err` : undefined}
          {...register("username")}
        />
        {errors.username && (
          <p id={`${fieldId("username")}-err`} className="errorMessage" aria-live="polite">
            {errors.username.message}
          </p>
        )}

        <TextField
          id={fieldId("password")}
          placeholder="Password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? `${fieldId("password")}-err` : undefined}
          {...register("password")}
        />
        {errors.password && (
          <p id={`${fieldId("password")}-err`} className="errorMessage" aria-live="polite">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className={styles.termsBox}>
        <p className={styles.policyText}>
          People who use our service may have uploaded your contact information to Instagram{" "}
          <a href="/learn-more" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Learn More
          </a>
          .
        </p>

        <p className={styles.policyText}>
          By signing up, you agree to our{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Terms
          </a>
          ,{" "}
          <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Privacy Policy
          </a>{" "}
          and{" "}
          <a href="/cookies-policy" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Cookies Policy
          </a>
          .
        </p>
      </div>

      <Button
        type="submit"
        text={isBusy ? "Please wait..." : "Sign up"}
        color="primary"
        loading={isBusy}
        disabled={isBusy}
      />
    </form>
  );
};

export default SignupForm;

import React, { useMemo } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useSelector } from "react-redux";

import TextField from "../../../../layouts/TextField/TextField";
import Button from "../../../../layouts/Button/Button";

import loginSchema from "./loginSchema";
import { selectAuth } from "../../../../redux/auth/auth-selectors";

import useFieldValidation from "../../../../shared/hooks/useFieldValidation";

import styles from "../../Auth.module.css";

interface LoginFormInputs {
  identifier: string;
  password: string;
}

interface LoginFormProps {
  submitForm: (
    data: LoginFormInputs
  ) => Promise<{ success: boolean; error?: string }>;
  loading: boolean;
}

const fieldId = (name: keyof LoginFormInputs) => `login-${name}`;

const LoginForm: React.FC<LoginFormProps> = ({ submitForm, loading }) => {
  const { loading: authLoading } = useSelector(selectAuth);
  const isBusy = useMemo(() => Boolean(loading || authLoading), [loading, authLoading]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormInputs>({
    resolver: yupResolver(loginSchema),
    mode: "onChange",
  });

  useFieldValidation({ control, setError, clearErrors });

  const onSubmit = async (raw: LoginFormInputs) => {
    if (isBusy || isSubmitting) return;

    // ВАЖНО: не понижаем регистр для username.
    // Обрезаем пробелы; email можно в нижний регистр, но решает schema.
    const data: LoginFormInputs = {
      identifier: raw.identifier.trim(),
      password: raw.password,
    };

    const result = await submitForm(data);

    if (result.success) {
      reset();
    } else if (result.error) {
      const msg = result.error.toLowerCase();
      if (msg.includes("identifier") || msg.includes("email") || msg.includes("username")) {
        setError("identifier", { type: "server", message: result.error });
      } else if (msg.includes("password")) {
        setError("password", { type: "server", message: result.error });
      } else {
        setError("identifier", { type: "server", message: result.error });
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
      <div className={styles.formfields}>
        <TextField
          id={fieldId("identifier")}
          placeholder="Email or Username"
          type="text"
          autoComplete="username"
          aria-invalid={!!errors.identifier}
          aria-describedby={errors.identifier ? `${fieldId("identifier")}-err` : undefined}
          {...register("identifier")}
        />
        <p
          id={`${fieldId("identifier")}-err`}
          className="errorMessage"
          aria-live="polite"
          style={{ display: errors.identifier ? "block" : "none" }}
        >
          {errors.identifier?.message}
        </p>

        <TextField
          id={fieldId("password")}
          placeholder="Password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? `${fieldId("password")}-err` : undefined}
          {...register("password")}
        />
        <p
          id={`${fieldId("password")}-err`}
          className="errorMessage"
          aria-live="polite"
          style={{ display: errors.password ? "block" : "none" }}
        >
          {errors.password?.message}
        </p>
      </div>

      <Button
        type="submit"
        text={isBusy ? "Please wait..." : "Log in"}
        color="primary"
        loading={isBusy}
        disabled={isBusy}
      />

      <div className={styles.separatorContainer}>
        <div className={styles.separator}></div>
        <span className={styles.orText}>OR</span>
        <div className={styles.separator}></div>
      </div>

      <a className={styles.link} href="/forgot-password">
        Forgot password?
      </a>
    </form>
  );
};

export default LoginForm;

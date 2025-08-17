import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { sendResetLinkApi } from "../../../shared/api/register-api";

import Button from "../../../layouts/Button/Button";
import TextField from "../../../layouts/TextField/TextField";

import styles from "../Auth.module.css";

type FormInputs = {
  identifier: string;
};

// простые проверки (совместимо с login-схемой на бэке)
const emailLike = (v: string) => /\S+@\S+\.\S+/.test(v);
const usernameLike = (v: string) =>
  /^[a-zA-Z0-9._]{3,30}$/.test(v) && !/[._]{2,}/.test(v) && !/^[._]|[._]$/.test(v);

const ForgotPassword: React.FC = () => {
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormInputs>({
    mode: "onChange",
  });

  const isBusy = useMemo(() => submitting || isSubmitting, [submitting, isSubmitting]);

  const onSubmit = async (raw: FormInputs) => {
    if (isBusy) return;
    const identifier = (raw.identifier || "").trim().toLowerCase();

    if (!identifier) {
      setError("identifier", { type: "manual", message: "Field is required" });
      return;
    }
    if (!emailLike(identifier) && !usernameLike(identifier)) {
      setError("identifier", { type: "manual", message: "Enter a valid email or username" });
      return;
    }

    try {
      setSubmitting(true);
      await sendResetLinkApi(identifier);
      navigate("/forgot-password/complete", { replace: true });
    } catch (err: any) {
      const message = err?.response?.data?.message || "Something went wrong";
      setError("identifier", { type: "manual", message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.formSection}>
        <div className={styles.card}>
          <img src="/icon-password-reset.svg" alt="" />
          <p className={styles.subtitleBlack}>Trouble logging in?</p>
          <h5>
            Enter your email, phone, or username and we'll send you a link to
            get back into your account.
          </h5>

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form} noValidate>
            <TextField
              placeholder="Email or Username"
              autoComplete="username"
              aria-invalid={!!errors.identifier}
              aria-describedby={errors.identifier ? "fp-identifier-err" : undefined}
              {...register("identifier", { required: "Field is required" })}
            />
            <p
              id="fp-identifier-err"
              className="errorMessage"
              aria-live="polite"
              style={{ display: errors.identifier ? "block" : "none" }}
            >
              {errors.identifier?.message as string}
            </p>

            <Button
              type="submit"
              text={isBusy ? "Please wait..." : "Reset your password"}
              color="primary"
              loading={isBusy}
              disabled={isBusy}
            />
          </form>

          <div className={styles.separatorContainer}>
            <div className={styles.separator}></div>
            <span className={styles.orText}>OR</span>
            <div className={styles.separator}></div>
          </div>

          <div className={styles.linkWithoutBorder}>
            <Link to="/signup" className={styles.backToLoginLink}>
              Create new account
            </Link>
          </div>
        </div>

        <div className={styles.backToLogin}>
          <Link to="/login" className={styles.backToLoginLink}>
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;

import React, { useCallback, useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { selectAuth } from "../../../redux/auth/auth-selectors";
import { login } from "../../../redux/auth/auth-thunks";
import type { AppDispatch } from "../../../redux/store";

import { verifyUserApi } from "../../../shared/api/register-api";
import LoginForm from "./LoginForm/LoginForm";

import styles from "../Auth.module.css";

interface LoginFormInputs {
  identifier: string;
  password: string;
}

const Login: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const verificationCode = searchParams.get("verificationCode");

  const [successVerify, setSuccessVerify] = useState(false);

  const { loading } = useSelector(selectAuth);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  // верификация по ссылке ?verificationCode=...
  useEffect(() => {
    if (!verificationCode) return;
    let cancelled = false;

    (async () => {
      try {
        await verifyUserApi(verificationCode);
        if (!cancelled) setSuccessVerify(true);
      } catch (error) {
        console.error("Verification failed", error);
      } finally {
        // убираем параметр из адресной строки
        if (!cancelled) setSearchParams({}, { replace: true });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [verificationCode, setSearchParams]);

  const submitForm = useCallback(
    async (
      payload: LoginFormInputs
    ): Promise<{ success: boolean; error?: string }> => {
      if (loading) return { success: false, error: "Please wait..." };

      // лёгкая нормализация
      const normalized = {
        identifier: payload.identifier.trim(),
        password: payload.password,
      };

      const result = await dispatch(login(normalized));

      if (login.fulfilled.match(result)) {
        navigate("/dashboard", { replace: true });
        return { success: true };
      }

      if (login.rejected.match(result)) {
        return {
          success: false,
          error: (result.payload as string) || "Invalid credentials",
        };
      }

      return { success: false, error: "Unknown error" };
    },
    [dispatch, navigate, loading]
  );

  return (
    <div className={styles.container}>
      <div className={styles.imageSection}>
        <img
          src="/login_pic.png"
          alt="App preview"
          className={styles.previewImage}
          loading="lazy"
        />
      </div>

      <div className={styles.formSection}>
        <div className={styles.card}>
          <img src="/logo.svg" alt="ICHGRAM logo" className={styles.logo} />
          <p className={styles.subtitle}>
            Log in to see your friends' photos and videos.
          </p>

          {/* Сообщение после успешной верификации */}
          <p
            className={styles.subtitleBlack}
            style={{ margin: successVerify ? undefined : 0, height: successVerify ? undefined : 0, overflow: "hidden" }}
            aria-live="polite"
          >
            {successVerify ? "Email successfully verified" : ""}
          </p>

          <LoginForm submitForm={submitForm} loading={loading} />
        </div>

        <div className={styles.signupCard}>
          <p>
            Don’t have an account?{" "}
            <Link to="/signup" className={styles.signupText}>
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

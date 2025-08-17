import React, { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { selectAuth } from "../../../redux/auth/auth-selectors";
import { signup } from "../../../redux/auth/auth-thunks";
import type { AppDispatch } from "../../../redux/store";

import SignupForm from "./SignupForm";
import type { SignupFormInputs } from "./signupSchema";

import styles from "../Auth.module.css";

const Signup: React.FC = () => {
  const { loading } = useSelector(selectAuth);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const submitForm = useCallback(
    async (payload: SignupFormInputs) => {
      if (loading) return { success: false, error: "Please wait..." };

      const result = await dispatch(signup(payload));

      if (signup.fulfilled.match(result)) {
        navigate("/verify", { replace: true });
        return { success: true };
      }

      if (signup.rejected.match(result)) {
        return {
          success: false,
          error: (result.payload as string) || "Something went wrong",
        };
      }

      return { success: false, error: "Unknown error" };
    },
    [dispatch, navigate, loading]
  );

  return (
    <div className={styles.container}>
      <div className={styles.formSection}>
        <div className={styles.card}>
          <img src="/logo.svg" alt="ICHGRAM logo" className={styles.logo} />
          <p className={styles.subtitle}>
            Sign up to see photos and videos from your friends.
          </p>

          {/* зона для потенциального верхнего ответа формы */}
          <div aria-live="polite" aria-atomic="true" />

          <SignupForm submitForm={submitForm} loading={loading} />
        </div>

        <div className={styles.signupCard}>
          <p>
            Have an account?{" "}
            <Link to="/login" className={styles.signupText}>
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;

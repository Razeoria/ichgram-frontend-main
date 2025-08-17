import { useSearchParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { resetPasswordApi } from "../../shared/api/register-api";
import styles from "./ResetPasswordPage.module.css";

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const verificationCode = params.get("verificationCode") || "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!verificationCode) {
      setError("Invalid or missing verification code.");
    }
  }, [verificationCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setError("");
    setMessage("");

    if (!verificationCode) {
      setError("Invalid or missing verification code.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordApi(verificationCode, newPassword);
      setMessage("Password successfully reset. Redirecting to login…");
      setTimeout(() => navigate("/"), 2000);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.formSection}>
        <h2 className={styles.title}>Reset Password</h2>

        {message && <p className={`${styles.message} ${styles.success}`}>{message}</p>}
        {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}

        <form className={styles.form} onSubmit={handleSubmit}>
          <input
            className={styles.input}
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            disabled={submitting}
          />
          <input
            className={styles.input}
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={submitting}
          />
          <button className={styles.button} type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;

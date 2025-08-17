import React from "react";
import styles from "./Button.module.css";

interface ButtonProps {
  text: string;
  color?: "primary" | "secondary" | "danger";
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
}

const Button: React.FC<ButtonProps> = ({
  text,
  color = "primary",
  loading = false,
  disabled = false,
  type = "button", // безопасный дефолт
  onClick,
}) => {
  const isDisabled = disabled || loading;

  const handleClick = () => {
    if (isDisabled) return;
    onClick?.();
  };

  return (
    <button
      type={type}
      className={`${styles.button} ${styles[color]}`}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={handleClick}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      <span className={styles.content}>{loading ? "Loading..." : text}</span>
    </button>
  );
};

export default Button;

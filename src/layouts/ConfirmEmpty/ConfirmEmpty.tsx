// layouts/ConfirmEmpty/ConfirmEmpty.tsx
import { type ReactNode, useMemo } from "react";
import styles from "./ConfirmEmpty.module.css";

interface ConfirmEmptyProps {
  imageSrc?: string;
  title: string;
  message: string;
  children?: ReactNode;
}

const resolveSrc = (src?: string) => {
  if (!src) return "/graphic.png";
  if (/^(?:https?:)?\/\//i.test(src) || src.startsWith("data:")) return src;
  const base = import.meta.env.VITE_BACKEND_URL || "";
  return src.startsWith("/") ? `${base}${src}` : `${base}/${src}`;
};

const ConfirmEmpty = ({
  imageSrc = "/graphic.png",
  title,
  message,
  children,
}: ConfirmEmptyProps) => {
  const resolved = useMemo(() => resolveSrc(imageSrc), [imageSrc]);

  return (
    <section
      className={styles.confirmContainer}
      role="status"
      aria-live="polite"
    >
      <img
        src={resolved}
        alt="Confirmation illustration"
        className={styles.confirmImage}
        loading="lazy"
        decoding="async"
      />
      <h1 className={styles.confirmTitle}>{title}</h1>
      <p className={styles.confirmText}>{message}</p>
      {children}
    </section>
  );
};

export default ConfirmEmpty;


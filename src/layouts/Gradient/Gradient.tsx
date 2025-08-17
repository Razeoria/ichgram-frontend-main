import React, { useMemo, useState } from "react";
import styles from "./Gradient.module.css";

interface GradientAvatarProps {
  src: string;
  size?: number;
  alt?: string;
  noBorder?: boolean;
}

const isAbsolute = (url: string) =>
  /^(?:https?:)?\/\//i.test(url) || /^data:image\//i.test(url);

const resolveSrc = (raw: string, backendUrl = "") => {
  if (!raw || !raw.trim()) return "/n-icon.jpg";
  if (isAbsolute(raw)) return raw;
  // относительный путь — подставим BACKEND_URL (учтём ведущий слэш)
  return `${backendUrl ?? ""}${raw.startsWith("/") ? raw : `/${raw}`}`;
};

const Gradient: React.FC<GradientAvatarProps> = ({
  src,
  size = 60,
  alt = "avatar",
  noBorder = false,
}) => {
  const backendUrl = import.meta.env.VITE_BACKEND_URL || "";
  const initial = useMemo(() => resolveSrc(src, backendUrl), [src, backendUrl]);

  const [imgSrc, setImgSrc] = useState<string>(initial);

  // геометрия через CSS-переменные — чище и проще переиспользовать
  const border = noBorder ? 0 : Math.max(Math.floor(size * 0.03), 2);
  const spacer = noBorder ? 0 : Math.max(Math.floor(size * 0.02), 2);

  return (
    <div
      className={styles.avatarWrapper}
      style={
        {
          "--ga-size": `${size}px`,
          "--ga-border": `${border}px`,
          "--ga-spacer": `${spacer}px`,
          // отключаем градиент при noBorder
          "--ga-bg": noBorder ? "none" : undefined,
          "--ga-inner": noBorder ? "none" : undefined,
        } as React.CSSProperties
      }
      aria-hidden={alt === "" ? true : undefined}
    >
      <div className={styles.avatarInner}>
        <img
          src={imgSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={styles.avatarImage}
          onError={() => setImgSrc("/n-icon.jpg")}
        />
      </div>
    </div>
  );
};

export default Gradient;

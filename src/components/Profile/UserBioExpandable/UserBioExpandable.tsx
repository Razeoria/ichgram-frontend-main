import { useState, useMemo } from "react";
import styles from "./UserBioExpandable.module.css";

interface Props {
  text: string;
  /** Кол-во строк, после которых делаем «clamp» */
  clampLines?: number;
}

const UserBioExpandable: React.FC<Props> = ({ text, clampLines = 5 }) => {
  const [expanded, setExpanded] = useState(false);

  const hasText = !!text?.trim();

  const needsToggle = useMemo(() => {
    if (!hasText) return false;
    const lines = text.split(/\r?\n/);
    return lines.length > clampLines || text.length > 110;
  }, [hasText, text, clampLines]);

  if (!hasText) return null;

  return (
    <p
      className={`${styles.bioText} ${!expanded ? styles.clamped : ""}`}
      style={
        !expanded
          ? ({ WebkitLineClamp: clampLines, lineClamp: clampLines } as React.CSSProperties)
          : undefined
      }
    >
      {text}
      {needsToggle && (
        <>
          {" "}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={styles.toggleButton}
          >
            {expanded ? "less" : "more"}
          </button>
        </>
      )}
    </p>
  );
};

export default UserBioExpandable;

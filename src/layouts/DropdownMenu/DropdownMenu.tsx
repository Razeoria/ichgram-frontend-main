import React, { useEffect, useId, useRef, useCallback } from "react";
import styles from "./DropdownMenu.module.css";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const DropdownMenu: React.FC<Props> = ({ isOpen, onClose, title, children }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const titleId = useId();

  // Закрытие по Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Возврат фокуса на предыдущий элемент после закрытия
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    // Переводим фокус внутрь панели при открытии (если есть заголовок)
    setTimeout(() => panelRef.current?.focus(), 0);
    return () => prev?.focus?.();
  }, [isOpen]);

  const onOverlayClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // клики по затемнению закрывают, по панели — нет
      if (e.target === rootRef.current) onClose();
    },
    [onClose]
  );

  if (!isOpen) return null;

  return (
    <div
      ref={rootRef}
      className={styles.overlay}
      onClick={onOverlayClick}
      aria-hidden={false}
    >
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </aside>
    </div>
  );
};

export default DropdownMenu;

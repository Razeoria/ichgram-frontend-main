import React, { useState, useRef, useEffect, useId, useCallback } from "react";
import EmojiPicker from "emoji-picker-react";
import type { EmojiClickData } from "emoji-picker-react";
import styles from "./Emoji.module.css";

type EmojiPickerButtonProps = {
  onSelect: (emoji: string) => void;
};

const EmojiPickerButton: React.FC<EmojiPickerButtonProps> = ({ onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pickerId = useId();

  const close = useCallback(() => setIsOpen(false), []);

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onSelect(emojiData.emoji);
    close();
    // вернём фокус на кнопку после выбора
    buttonRef.current?.focus();
  };

  // клик вне виджета — закрыть
  useEffect(() => {
    const onDocPointer = (e: PointerEvent) => {
      const root = wrapRef.current;
      if (!root) return;
      if (!root.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDocPointer);
    return () => document.removeEventListener("pointerdown", onDocPointer);
  }, [close]);

  // Esc для закрытия
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  return (
    <div className={styles.wrapper} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.iconButton}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={pickerId}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <img src="/emoji-icon.svg" alt="Insert emoji" />
      </button>

      {isOpen && (
        <div className={styles.picker} id={pickerId} role="dialog" aria-label="Emoji picker">
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            className={styles.customEmojiPicker}
          />
        </div>
      )}
    </div>
  );
};

export default EmojiPickerButton;

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import type { RootState, AppDispatch } from "../../redux/store";
import { addNewPostCard, type AddNewPostCardArgs } from "../../redux/posts/posts-thunks";

import { useDropzone } from "react-dropzone";
import EmojiPickerButton from "../../layouts/Emoji/Emoji";
import Gradient from "../../layouts/Gradient/Gradient";
import { getPostCardById } from "../../shared/api/posts-api";

import styles from "./NewPostDialog.module.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPT = { "image/*": [] };

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";
const toAbs = (url?: string) => {
  if (!url) return "/n-icon.jpg";
  if (/^(?:https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  if (url.startsWith("/")) return `${BACKEND}${url}`;
  return `${BACKEND}/uploads/${url}`;
};

const NewPostDialog: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const author = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);

  const handleEmojiInsert = (emoji: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const updated = caption.slice(0, start) + emoji + caption.slice(end);
    setCaption(updated);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
    });
  };

  // авто-блокировка прокрутки фона + Esc для закрытия
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onEsc);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewUrl]);

  // авто-resize textarea
  useEffect(() => {
    const t = textareaRef.current;
    if (!t) return;
    t.style.height = "0px";
    t.style.height = Math.min(t.scrollHeight, 240) + "px";
  }, [caption]);

  // ---- react-dropzone ----
  const onDrop = useCallback((accepted: File[], rejections: any[]) => {
    setErrorMsg(null);
    if (accepted && accepted[0]) {
      const file = accepted[0];
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedImage(file);
      setPreviewUrl(URL.createObjectURL(file));
      return;
    }
    if (rejections && rejections[0]) {
      const r = rejections[0];
      const tooBig = r.errors?.some((e: any) => e.code === "file-too-large");
      const invalidType = r.errors?.some((e: any) => e.code === "file-invalid-type");
      if (tooBig) setErrorMsg("Image is too large. Max 5 MB.");
      else if (invalidType) setErrorMsg("Unsupported file type.");
      else setErrorMsg("Failed to add image.");
    }
  }, [previewUrl]);

  const { getRootProps, getInputProps, isDragActive, isDragReject, isDragAccept, open } =
    useDropzone({
      onDrop,
      accept: ACCEPT,
      maxSize: MAX_FILE_SIZE,
      multiple: false,
      useFsAccessApi: true,
      noKeyboard: true,
    });

  const removeImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedImage(null);
    setPreviewUrl(null);
    setErrorMsg(null);
  };

  const handleClose = () => navigate(-1);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedImage || !caption.trim()) return;
    if (!token) {
      navigate("/login");
      return;
    }

    const formData = new FormData();
    formData.append("image", selectedImage);
    formData.append("caption", caption);

    try {
      setIsSubmitting(true);
      setUploadPercent(0);
      const args: AddNewPostCardArgs = {
        formData,
        token,
        onProgress: (p) => setUploadPercent(p),
      };

      // 1) создаём пост
      const createdPostCard = await dispatch(addNewPostCard(args)).unwrap();

      // 2) пробуем получить «полный» пост с популяцией
      let payloadPostCard = createdPostCard;
      try {
        const full = await getPostCardById(createdPostCard._id);
        payloadPostCard = full;
      } catch {
        if (author) {
          payloadPostCard = {
            ...createdPostCard,
            author: {
              _id: (author as any)._id,
              username: (author as any).username,
              avatarUrl:
                (author as any).avatarUrl ||
                (author as any).avatarURL ||
                (author as any).avatar,
            },
          } as any;
        }
      }

      // 3) сообщаем ленте/Explore
      window.dispatchEvent(
        new CustomEvent("post:created", { detail: { post: payloadPostCard } })
      );

      navigate(-1);
    } catch (err) {
      console.error("Ошибка при создании поста:", err);
      setErrorMsg("Failed to publish. Try again.");
    } finally {
      setIsSubmitting(false);
      setUploadPercent(0);
    }
  };

  return (
    <div
      className={styles.overlay}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-title"
    >
      <div onClick={(e) => e.stopPropagation()} className={styles.modalWrapper}>
        <div className={styles.modalHeader}>
          <button
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Close modal"
            type="button"
          >
            <img src="/icon-close-lg.svg" alt="Close" />
          </button>

          <h3 id="create-post-title" className={styles.modalTitle}>Create new post</h3>

          <button
            className={styles.shareBtn}
            onClick={() => handleSubmit()}
            disabled={isSubmitting || !selectedImage || !caption.trim()}
            type="button"
            title={!selectedImage ? "Select an image first" : undefined}
          >
            {isSubmitting ? `PostCarding ${uploadPercent}%` : "Share"}
          </button>
        </div>

        <div className={styles.modal}>
          {/* Левая: dropzone / превью */}
          <div
            {...getRootProps({
              className: [
                styles.photoSection,
                styles.dropzone,
                isDragActive ? styles.dzActive : "",
                isDragAccept ? styles.dzAccept : "",
                isDragReject ? styles.dzReject : "",
                isSubmitting ? styles.disabled : "",
              ].join(" "),
            })}
          >
            <input {...getInputProps()} />

            {previewUrl ? (
              <>
                <img src={previewUrl} alt="Preview" className={styles.photo} />

                {/* Кнопки управления на превью */}
                <div className={styles.overlayActions}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      open();
                    }}
                  >
                    Replace
                  </button>
                  <button type="button" className={styles.dangerBtn} onClick={removeImage}>
                    Remove
                  </button>
                </div>

                {/* Прогресс загрузки */}
                {isSubmitting && (
                  <div className={styles.progressWrap} aria-live="polite">
                    <div className={styles.progressTrack}>
                      <div
                        className={styles.progressBar}
                        style={{ width: `${uploadPercent}%` }}
                      />
                    </div>
                    <div className={styles.progressLabel}>{uploadPercent}%</div>
                  </div>
                )}
              </>
            ) : (
              <div className={styles.uploadPlaceholder}>
                <div className={styles.placeholderCircle}>
                  <img src="/icon-upload.svg" alt="Upload" />
                </div>
                <div className={styles.dropTitle}>
                  {isDragActive ? "Drop the image here" : "Drag & drop your photo"}
                </div>
                <div className={styles.dropSubtitle}>JPG, PNG, WEBP up to 5 MB</div>

                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    open();
                  }}
                >
                  Select from computer
                </button>

                {errorMsg && <div className={styles.errorMsg}>{errorMsg}</div>}
              </div>
            )}
          </div>

          {/* Правая: инфо и подпись */}
          <div className={styles.infoSection}>
            {author && (
              <div className={styles.authorInfo}>
                <Gradient
                  src={toAbs(
                    (author as any)?.avatarURL ||
                    (author as any)?.avatarUrl ||
                    (author as any)?.avatar
                  )}
                  alt="avatar"
                  size={32}
                />
                <p>{author.username}</p>
              </div>
            )}

            <EmojiPickerButton onSelect={handleEmojiInsert} />

            <form className={styles.form} onSubmit={handleSubmit}>
              <div className={styles.captionCounter}>{caption.length}/2200</div>
              <textarea
                className={styles.textarea}
                ref={textareaRef}
                placeholder="Write a caption..."
                value={caption}
                maxLength={2200}
                onChange={(e) => setCaption(e.target.value)}
              />
              {errorMsg && previewUrl && (
                <div className={styles.errorInline}>{errorMsg}</div>
              )}
              {/* невидимая submit-кнопка для Enter в форме, если потребуется */}
              <button type="submit" style={{ display: "none" }} />
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewPostDialog;

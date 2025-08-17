import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../../redux/store";

import {
  getUserByUsername,
  updateUserProfile,
} from "../../../shared/api/profile-api";

import styles from "./EditProfile.module.css";
import Button from "../../../layouts/Button/Button";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "";

const resolveSrc = (src?: string) => {
  if (!src || !src.trim()) return "/n-icon.jpg";
  if (/^(?:https?:)?\/\//i.test(src) || src.startsWith("data:")) return src;
  return src.startsWith("/") ? `${BACKEND}${src}` : `${BACKEND}/${src}`;
};

const EditProfile = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();

  const currentUser = useSelector((state: RootState) => state.auth.user);
  const tokenFromStore = useSelector((state: RootState) => state.auth.token);
  const effectiveToken = tokenFromStore || (currentUser as any)?.token || "";

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fullNameRef = useRef<HTMLInputElement | null>(null);

  const [fullname, setFullname] = useState("");
  const [bio, setBio] = useState("");
  const [link, setLink] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initial, setInitial] = useState<{ fullname: string; bio: string; link: string; avatarUrl: string }>({
    fullname: "",
    bio: "",
    link: "",
    avatarUrl: "",
  });

  // автофокус на поле имени
  useEffect(() => {
    const id = setTimeout(() => fullNameRef.current?.focus(), 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!username || currentUser?.username !== username) {
      navigate("/dashboard");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const user = await getUserByUsername(username);
        if (cancelled) return;
        const a = resolveSrc(user.avatarUrl);
        setFullname(user.fullname || "");
        setBio(user.bio || "");
        setLink(user.link || "");
        setAvatarPreview(a);
        setInitial({ fullname: user.fullname || "", bio: user.bio || "", link: user.link || "", avatarUrl: a });
      } catch (err) {
        if (!cancelled) setError("Ошибка при загрузке данных");
        console.error("Ошибка при загрузке данных:", err);
      }
    })();

    return () => { cancelled = true; };
  }, [username, currentUser, navigate]);

  // освобождаем blob-URL при смене файла/размонте
  useEffect(() => {
    return () => {
      if (avatarPreview.startsWith("blob:")) {
        try { URL.revokeObjectURL(avatarPreview); } catch {}
      }
    };
  }, [avatarPreview]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const nextUrl = URL.createObjectURL(file);
    if (avatarPreview.startsWith("blob:")) {
      try { URL.revokeObjectURL(avatarPreview); } catch {}
    }
    setAvatarPreview(nextUrl);
  };

  const hasChanges = useMemo(() => {
    const baseChanged =
      fullname !== initial.fullname ||
      bio !== initial.bio ||
      link !== initial.link;
    return baseChanged || !!avatarFile;
  }, [fullname, bio, link, initial, avatarFile]);

  const handleSave = useCallback(async () => {
    if (!username || saving || !hasChanges) return;

    const formData = new FormData();
    formData.append("fullname", fullname);
    formData.append("bio", bio);
    formData.append("link", link);
    if (avatarFile) formData.append("avatar", avatarFile);

    try {
      if (!effectiveToken) throw new Error("Нет токена");
      setSaving(true);
      setError(null);
      await updateUserProfile(formData, effectiveToken);
      navigate(`/users/${username}`);
    } catch (err) {
      setError("Ошибка при сохранении");
      console.error("Ошибка при сохранении:", err);
    } finally {
      setSaving(false);
    }
  }, [username, fullname, bio, link, avatarFile, effectiveToken, navigate, saving, hasChanges]);

  const onFormKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div className={styles.editPage} onKeyDown={onFormKeyDown}>
      <h2>Edit Profile</h2>

      <div className={styles.avatarPreviewBox}>
        <div className={styles.userInfoBox}>
          <label htmlFor="avatar-upload" className={styles.avatarLabel}>
            <img
              src={avatarPreview || "/n-icon.jpg"}
              alt="avatar preview"
              className={styles.avatarImg}
              loading="lazy"
              decoding="async"
            />
          </label>

          <div className={styles.userInfo}>
            <p>{fullname || currentUser?.username}</p>
            <p>{bio}</p>
          </div>
        </div>

        <Button
          type="button"
          text="New photo"
          onClick={() => fileInputRef.current?.click()}
          color="primary"
        />

        <input
          ref={fileInputRef}
          id="avatar-upload"
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={handleAvatarChange}
        />
      </div>

      <div className={styles.userInfo}>
        <h3>Full name</h3>
        <input
          ref={fullNameRef}
          type="text"
          placeholder="Full name"
          value={fullname}
          onChange={(e) => setFullname(e.target.value)}
          className={styles.input}
          aria-label="Full name"
        />
      </div>

      <div className={styles.userInfo}>
        <h3>Website</h3>
        <input
          type="url"
          placeholder="https://example.com"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          className={styles.input}
          aria-label="Website"
          inputMode="url"
        />
      </div>

      <div className={styles.userInfo} style={{ position: "relative" }}>
        <h3>About</h3>
        <textarea
          placeholder="About"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className={styles.textarea}
          maxLength={150}
          aria-label="About"
        />
        <div className={styles.captionCounter}>{bio.length}/150</div>
      </div>

      {error && <p style={{ color: "#b91c1c", margin: 0 }}>{error}</p>}

      <Button
        onClick={handleSave}
        text={saving ? "Saving..." : "Save"}
        color="primary"
        disabled={saving || !hasChanges}
      />
    </div>
  );
};

export default EditProfile;

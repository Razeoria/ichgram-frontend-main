import { Link, useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import type { PostCard } from "../../../types/PostCard";
import styles from "./ProfilePostCards.module.css";

interface Props {
  posts: PostCard[];
}

const BACKEND = import.meta.env.VITE_BACKEND_URL || "";

const resolveSrc = (raw: string) => {
  if (!raw) return "";
  if (/^(?:https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${BACKEND}${raw.startsWith("/") ? raw : `/${raw}`}`;
};

export default function ProfilePostCards({ posts }: Props) {
  const location = useLocation();

  if (!posts.length) {
    return <p>У пользователя пока нет постов</p>;
  }

  return (
    <div className={styles.postGrid}>
      {posts.map((post) => (
        <PostCardTile
          key={post._id}
          id={post._id}
          src={post.imageUrl}
          background={location}
        />
      ))}
    </div>
  );
}

/** маленькая внутренняя плитка — чтобы не плодить логику в map */
function PostCardTile({
  id,
  src,
  background,
}: {
  id: string;
  src: string;
  background: ReturnType<typeof useLocation>;
}) {
  const [loaded, setLoaded] = useState(false);
  const imgSrc = useMemo(() => resolveSrc(src), [src]);

  return (
    <div className={styles.postItem}>
      <Link
        to={`/posts/${id}`}
        state={{ background }}
        aria-label="Open post"
      >
        <img
          src={imgSrc}
          alt="PostCard"
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          data-loaded={loaded}
        />
      </Link>
    </div>
  );
}

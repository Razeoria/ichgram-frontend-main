import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../redux/store";

import { useFollow } from "../../shared/hooks/useFollow";
import { getUserByUsername } from "../../shared/api/profile-api";
import { fetchPostCardsByUsername } from "../../redux/posts/posts-thunks";

import type { User } from "../../types/User";
import Gradient from "../../layouts/Gradient/Gradient";
import Button from "../../layouts/Button/Button";
import UserBioExpandable from "./UserBioExpandable/UserBioExpandable";
import ProfilePostCards from "./ProfilePostCards/ProfilePostCards";

import styles from "./Profile.module.css";

const Profile = () => {
  const { username } = useParams<{ username: string }>();
  const [user, setUser] = useState<User | null>(null);

  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const currentUser = useSelector((state: RootState) => state.auth.user);
  const posts = useSelector((state: RootState) => state.posts.posts);
  const loading = useSelector((state: RootState) => state.posts.loading);
  const error = useSelector((state: RootState) => state.posts.error);

  const { isFollowing, handleFollow, handleUnfollow, isProcessing } = useFollow(user, setUser);

  // Загружаем посты при смене username
  useEffect(() => {
    if (!username) return;
    dispatch(fetchPostCardsByUsername(username));
  }, [username, dispatch]);

  // Загружаем данные пользователя
  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    (async () => {
      try {
        const freshUser = await getUserByUsername(username);
        if (!cancelled) setUser(freshUser);
      } catch (err) {
        console.error("Ошибка при загрузке профиля:", err);
      }
    })();
    return () => { cancelled = true; };
  }, [username]);

  const postsCount = useMemo(() => posts.length, [posts]);
  const followersCount = useMemo(() => user?.followers?.length ?? 0, [user]);
  const followingCount = useMemo(() => user?.following?.length ?? 0, [user]);

  if (!user) return <p>Loading profile...</p>;
  if (loading) return <p>Loading posts...</p>;
  if (error) return <p>{error}</p>;

  const isOwnProfile = currentUser?.username === user.username;

  return (
    <div className={styles.profilePage}>
      <div className={styles.profileHeader}>
        <Gradient
          src={user.avatarUrl || "/n-icon.jpg"}
          size={168}
          alt={`${user.username} avatar`}
        />

        <div className={styles.profileInfo}>
          <div className={styles.topRow}>
            <h2>{user.username}</h2>

            {isOwnProfile ? (
              <button
                className={styles.editBtn}
                onClick={() => navigate(`/users/${user.username}/edit-my-profile`)}
              >
                Edit Profile
              </button>
            ) : (
              <Button
                text={isFollowing ? "Unfollow" : "Follow"}
                color={isFollowing ? "danger" : "primary"}
                onClick={isFollowing ? handleUnfollow : handleFollow}
                disabled={isProcessing}
              />
            )}
          </div>

          <div className={styles.stats}>
            <div className={styles.userInfo}>
              <p className={styles.boldNumber}>{postsCount}</p>
              <p>posts</p>
            </div>
            <div className={styles.userInfo}>
              <p className={styles.boldNumber}>{followersCount}</p>
              <p>followers</p>
            </div>
            <div className={styles.userInfo}>
              <p className={styles.boldNumber}>{followingCount}</p>
              <p>following</p>
            </div>
          </div>

          <div className={styles.bio}>
            <strong>{user.fullname}</strong>
            <UserBioExpandable text={user.bio} />
            {user.link && (
              <a href={user.link} target="_blank" rel="noopener noreferrer">
                {user.link}
              </a>
            )}
          </div>
        </div>
      </div>

      <ProfilePostCards posts={posts} />
    </div>
  );
};

export default Profile;

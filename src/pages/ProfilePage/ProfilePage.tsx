import Profile from "../../components/Profile/ProfilePostCards";
import styles from "./ProfilePage.module.css";

const ProfilePage = () => {
  return (
    <div className={styles.pageContainer}>
      <Profile />
    </div>
  );
};

export default ProfilePage;

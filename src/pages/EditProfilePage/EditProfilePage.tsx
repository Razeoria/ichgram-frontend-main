import EditProfile from "../../components/Profile/EditProfile/EditProfile";
import styles from "./EditProfilePage.module.css";

const EditProfilePage = () => {
  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <EditProfile />
      </div>
    </div>
  );
};

export default EditProfilePage;


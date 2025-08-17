import ForgotPassword from "../../components/Auth/ForgotPassword/ForgotPassword";
import styles from "./ForgotPasswordPage.module.css";

const ForgotPasswordPage = () => {
  return (
    <div className={styles.page}>
      <div className={styles.formWrapper}>
        <ForgotPassword />
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

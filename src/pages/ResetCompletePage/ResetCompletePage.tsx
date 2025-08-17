import ConfirmEmpty from "../../layouts/ConfirmEmpty/ConfirmEmpty";
import styles from "./ResetCompletePage.module.css";

const ResetCompletePage = () => {
  return (
    <div className={styles.resetContainer}>
      <ConfirmEmpty
        title="Reset link has been successfully sent!"
        message="Please check your email to complete the password change."
      />
    </div>
  );
};

export default ResetCompletePage;

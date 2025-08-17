import { Link } from "react-router-dom";
import ConfirmEmpty from "../../layouts/ConfirmEmpty/ConfirmEmpty";
import styles from "./VerifyPage.module.css";

const VerifyPage = () => {
  return (
    <div className={styles.pageContainer}>
      <ConfirmEmpty
        title="Your account is successfully registered!"
        message="Check your email to confirm and login via invitation link"
      >
        <Link to="/" className={styles.linkButton}>
          Go to Login
        </Link>
      </ConfirmEmpty>
    </div>
  );
};

export default VerifyPage;



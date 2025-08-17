import Login from "../../components/Auth/Login/Login";
import styles from "./LoginPage.module.css";

export default function LoginPage() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Login />
      </div>
    </div>
  );
}


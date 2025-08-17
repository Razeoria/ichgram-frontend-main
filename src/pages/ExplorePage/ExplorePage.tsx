import Explore from "../../components/Explore/Explore";
import styles from "./ExplorePage.module.css";

const ExplorePage = () => {
  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <Explore />
      </div>
    </div>
  );
};

export default ExplorePage;


import React from "react";
import styles from "./PostCardsFinished.module.css";

const PostCardsFinished: React.FC = () => (
  <section className={styles.wrap}>
    <img
      src="/graphic.png"
      alt="End of feed"
      className={styles.image}
    />
    <span className={styles.note}>You've seen all the updates</span>
    <span className={styles.caption}>You have viewed all new publications</span>
  </section>
);

export default PostCardsFinished;

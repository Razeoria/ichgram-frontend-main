import React from "react";
import styles from "./Footer.module.css";

const Footer: React.FC = () => {
  return (
    <footer className={styles.footer}>
      <nav className={styles.nav} aria-label="Footer navigation">
        <a href="#" className={styles.link}>Home</a>
        <a href="#" className={styles.link}>Search</a>
        <a href="#" className={styles.link}>Explore</a>
        <a href="#" className={styles.link}>Messages</a>
        <a href="#" className={styles.link}>Notifications</a>
        <a href="#" className={styles.link}>Create</a>
      </nav>
      <p className={styles.copy}>&copy; {new Date().getFullYear()} ICHgram</p>
    </footer>
  );
};

export default Footer;

import React from "react";
import styles from "./CookiesPolicy.module.css";

const CookiesPolicy: React.FC = () => {
  return (
    <main className={styles.container}>
      <h1>Cookie Usage Policy</h1>

      <section>
        <h2>1. Understanding Cookies</h2>
        <p>
          Cookies are tiny text files saved on your device when you browse our
          site. They help us remember your preferences and enhance your overall
          experience.
        </p>
      </section>

      <section>
        <h2>2. Purpose of Cookies</h2>
        <p>
          We use cookies to keep you signed in, personalize content, and gather
          anonymous statistics about how visitors interact with our website.
        </p>
      </section>

      <section>
        <h2>3. Managing Your Cookie Preferences</h2>
        <p>
          Most browsers allow you to review, disable, or delete cookies at any
          time. Be aware that turning off cookies may affect how some features
          work.
        </p>
      </section>
    </main>
  );
};

export default CookiesPolicy;


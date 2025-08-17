import React from "react";
import styles from "./PrivacyPolicy.module.css";

const PrivacyPolicy: React.FC = () => {
  return (
    <main className={styles.privacyContainer}>
      <h1>Privacy Policy</h1>

      <section>
        <h2>1. Data We Collect</h2>
        <p>
          We may collect information that you provide directly when creating an account,
          filling out forms, or interacting with our services. This may include your name,
          contact details, and any other information you choose to share.
        </p>
      </section>

      <section>
        <h2>2. Use of Your Data</h2>
        <p>
          The information we collect is used to operate and improve our platform,
          personalize your experience, and provide important updates or notifications.
        </p>
      </section>

      <section>
        <h2>3. Protecting Your Information</h2>
        <p>
          We apply appropriate technical and organizational measures to protect your personal data
          from unauthorized access, loss, or misuse. However, no system is entirely immune to risks.
        </p>
      </section>
    </main>
  );
};

export default PrivacyPolicy;


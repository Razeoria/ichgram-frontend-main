import React from "react";
import styles from "./TermsOfService.module.css";

const TermsOfService: React.FC = () => {
  return (
    <main className={styles.termsContainer}>
      <h1>Terms of Service</h1>

      <section>
        <h2>1. Acceptance of Agreement</h2>
        <p>
          By accessing or using our platform, you confirm that you have read, understood,
          and agreed to follow these Terms of Service. If you do not agree, please stop using the service.
        </p>
      </section>

      <section>
        <h2>2. Proper Use of the Service</h2>
        <p>
          You are responsible for any actions taken under your account.
          Do not engage in activities that disrupt the work of the platform,
          harm other users, or violate applicable laws.
        </p>
      </section>

      <section>
        <h2>3. Updates and Modifications</h2>
        <p>
          We reserve the right to revise or expand these Terms at any time.
          The updated version will be published here, and continued use of the service will be considered
          as your acceptance of the new rules.
        </p>
      </section>
    </main>
  );
};

export default TermsOfService;

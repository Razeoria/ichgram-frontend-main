import styles from "./NotFoundPage.module.css";

const NotFoundPage = () => {
  return (
    <div className={styles.container}>
      <div className={styles.notFoundContainer}>
        <div className={styles.imageSection}>
          <img
            src="/login_pic.png"
            alt="404 illustration"
            className={styles.previewImage}
          />
        </div>
        <div className={styles.notFoundText}>
          <h1>Oops! Page Not Found (404 Error)</h1>
          <p className={styles.notFoundParagraph}>
            We're sorry, but the page you're looking for doesn’t exist. 
            Please check the URL or return to the homepage.
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;


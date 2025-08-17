import React from "react";
import styles from "./TextField.module.css";

type Props = React.InputHTMLAttributes<HTMLInputElement>;

const TextField = React.forwardRef<HTMLInputElement, Props>(
  ({ className = "", ...props }, ref) => (
    <input
      ref={ref}
      {...props}
      autoComplete="off"
      className={`${styles.field} ${className}`}
    />
  )
);

TextField.displayName = "TextField";

export default TextField;

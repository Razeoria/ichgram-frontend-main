// src/components/Auth/Signup/signupSchema.ts
import * as Yup from "yup";
import { passwordSchema, emailSchema } from "../../../shared/utils/validation";

export interface SignupFormInputs {
  email: string;
  fullname: string;
  username: string;
  password: string;
}

export const signupSchema: Yup.ObjectSchema<SignupFormInputs> = Yup.object({
  email: (emailSchema as Yup.StringSchema<string>)
    .transform((v) => (typeof v === "string" ? v.trim().toLowerCase() : v)),

  fullname: Yup.string()
    .transform((v) => (typeof v === "string" ? v.trim() : v))
    .min(2, "Fullname must be at least 2 characters")
    .max(50, "Fullname must be at most 50 characters")
    .required("Fullname is required"),

  username: Yup.string()
    .transform((v) => (typeof v === "string" ? v.trim().toLowerCase() : v))
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .matches(/^[a-z0-9._]+$/i, "Only letters, numbers, underscores and dots allowed")
    .test("no-edges", "Cannot start or end with '.' or '_'", (v) =>
      v ? !/^[._]|[._]$/.test(v) : false
    )
    .test("no-consecutive", "No consecutive '.' or '_'", (v) =>
      v ? !/([._])\1/.test(v) : false
    )
    .test("not-all-digits", "Username cannot be only numbers", (v) =>
      v ? !/^\d+$/.test(v) : false
    )
    .required("Username is required"),

  password: passwordSchema,
});


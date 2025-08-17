import * as Yup from "yup";
import {
  passwordSchema,
  usernameSchema,
  emailSchema,
} from "../../../../shared/utils/validation";

// Если похоже на email — нормализуем к нижнему регистру; иначе оставляем как есть.
const idTransform = (v: unknown) => {
  if (typeof v !== "string") return v as any;
  const trimmed = v.trim();
  return trimmed.includes("@") ? trimmed.toLowerCase() : trimmed;
};

const loginSchema = Yup.object({
  identifier: Yup.string()
    .transform(idTransform)
    .required("Email or Username is required")
    .max(254, "Identifier is too long")
    .test("no-spaces", "Spaces are not allowed", (v) => (v ? !/\s/.test(v) : false))
    .test(
      "is-email-or-username",
      "Must be a valid email or username",
      function (value) {
        if (!value) return false;
        const isEmail = emailSchema.isValidSync(value);
        const isUsername = usernameSchema.isValidSync(value);
        return isEmail || isUsername;
      }
    ),
  password: passwordSchema,
});

export default loginSchema;

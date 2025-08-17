import { useEffect, useMemo } from "react";
import { useWatch } from "react-hook-form";
import type {
  Control,
  UseFormClearErrors,
  UseFormSetError,
} from "react-hook-form";
import debounce from "lodash.debounce";

type Fields = {
  email?: string;
  username?: string;
};

interface Props {
  control: Control<Fields>;
  setError: UseFormSetError<Fields>;
  clearErrors: UseFormClearErrors<Fields>;
}

const useFieldValidation = ({ control, setError, clearErrors }: Props) => {
  const email = useWatch({ control, name: "email" }) as string | undefined;
  const username = useWatch({ control, name: "username" }) as string | undefined;

  const runValidation = useMemo(
    () =>
      debounce(async (emailVal?: string, usernameVal?: string) => {
        const ctrlEmail = new AbortController();
        const ctrlUser = new AbortController();

        const check = async (
          field: "email" | "username",
          value: string,
          signal: AbortSignal
        ): Promise<{ exists?: boolean } | null> => {
          const qs =
            field === "email"
              ? `/api/users/check-email?email=${encodeURIComponent(value)}`
              : `/api/users/check-username?username=${encodeURIComponent(value)}`;
          const res = await fetch(qs, { signal });
          if (!res.ok) return null;
          try {
            return (await res.json()) as { exists?: boolean };
          } catch (err) {
            // ignore bad JSON
            void err;
            return null;
          }
        };

        if (emailVal) {
          try {
            const data = await check("email", emailVal, ctrlEmail.signal);
            if (data?.exists) {
              setError("email", {
                type: "manual",
                message: "Email is already registered",
              });
            } else {
              clearErrors("email");
            }
          } catch (err) {
            // ignore network/abort errors
            void err;
          }
        } else {
          clearErrors("email");
        }

        if (usernameVal) {
          try {
            const data = await check("username", usernameVal, ctrlUser.signal);
            if (data?.exists) {
              setError("username", {
                type: "manual",
                message: "Username is taken",
              });
            } else {
              clearErrors("username");
            }
          } catch (err) {
            // ignore network/abort errors
            void err;
          }
        } else {
          clearErrors("username");
        }
      }, 500),
    [setError, clearErrors]
  );

  useEffect(() => {
    runValidation(email, username);
    return () => {
      runValidation.cancel();
    };
  }, [email, username, runValidation]);
};

export default useFieldValidation;


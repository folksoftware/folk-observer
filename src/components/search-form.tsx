import { Button } from "@/components/ui/button";
import styles from "./search-form.module.css";

/**
 * The lookup box. `action` is the caller's server action, which resolves the
 * input and redirects - this component never sees the result.
 */
export function SearchForm({
  action,
  placeholder = "handle, did, or at:// uri",
  submitLabel = "observe",
}: {
  action: (formData: FormData) => void | Promise<void>;
  /** Artists get plain language here; the parser accepts the same input. */
  placeholder?: string;
  submitLabel?: string;
}) {
  return (
    <form action={action} className={styles.form}>
      <input
        className={styles.input}
        name="q"
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <Button variant="secondary" type="submit">
        {submitLabel}
      </Button>
    </form>
  );
}

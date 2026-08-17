import styles from "./search-form.module.css";

/**
 * The lookup box. `action` is the caller's server action, which resolves the
 * input and redirects - this component never sees the result.
 */
export function SearchForm({
  action,
}: {
  action: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <form action={action} className={styles.form}>
      <input
        className={styles.input}
        name="q"
        placeholder="handle, did, or at:// uri"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <button className={styles.button} type="submit">
        observe
      </button>
    </form>
  );
}

import styles from "./text-link.module.css";

/**
 * Underlined anchor for links that leave the site. `className` is merged so a
 * caller can add its own behaviour - the footer's hover lift, for instance -
 * without reaching into this module's hashed class name.
 */
export function TextLink({
  className,
  children,
  ...props
}: React.ComponentProps<"a">) {
  return (
    <a
      {...props}
      className={className ? `${styles.link} ${className}` : styles.link}
    >
      {children}
    </a>
  );
}

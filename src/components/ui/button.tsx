"use client";

import styles from "./button.module.css";
import { useSpringPress } from "./use-spring-press";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "success"
  | "success-soft"
  | "danger"
  | "danger-soft";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: styles.primary,
  secondary: styles.secondary,
  outline: styles.outline,
  ghost: styles.ghost,
  success: styles.success,
  "success-soft": styles.successSoft,
  danger: styles.danger,
  "danger-soft": styles.dangerSoft,
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
};

export interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Collapses the button to a square so a lone icon sits centred. */
  isIconOnly?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  isIconOnly = false,
  className,
  ref,
  ...props
}: ButtonProps) {
  const spring = useSpringPress<HTMLButtonElement>(props, ref);

  return (
    <button
      {...props}
      {...spring}
      className={[
        styles.button,
        SIZE_CLASS[size],
        VARIANT_CLASS[variant],
        isIconOnly ? styles.iconOnly : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

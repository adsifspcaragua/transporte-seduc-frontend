import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/utils/cn";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "neutral"
  | "approved"
  | "danger"
  | "light"
  | "success"
  | "ghost";
type ButtonSize = "sm" | "md" | "lg" | "icon";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children?: ReactNode;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const secondaryClasses = `
  border-border-default bg-surface-primary text-content-secondary
  hover:border-content-muted hover:bg-surface-muted
  active:bg-border-subtle
  disabled:border-border-subtle disabled:bg-surface-primary disabled:text-content-disabled
`;

const variantClasses: Record<ButtonVariant, string> = {
  primary: `
    border-edit-default bg-edit-default text-content-inverse
    hover:border-edit-hover hover:bg-edit-hover
    active:border-edit-pressing active:bg-edit-pressing
    disabled:border-edit-disabled disabled:bg-edit-disabled disabled:text-content-inverse/75
    shadow-sm
  `,
  secondary: secondaryClasses,
  neutral: secondaryClasses,
  light: secondaryClasses,
  approved: `
    border-approve-default bg-approve-default text-content-inverse
    hover:border-approve-hover hover:bg-approve-hover
    active:border-approve-pressing active:bg-approve-pressing
    disabled:border-approve-disabled disabled:bg-approve-disabled disabled:text-content-inverse/75
    shadow-sm
  `,
  danger: `
    border-danger-600 bg-danger-600 text-content-inverse
    hover:border-danger-700 hover:bg-danger-700
    active:border-danger-800 active:bg-danger-800
    disabled:border-delete-disabled disabled:bg-delete-disabled disabled:text-content-inverse/75
    shadow-sm
  `,
  success: `
    border-approve-default bg-approve-default text-content-inverse
    hover:border-approve-hover hover:bg-approve-hover
    active:border-approve-pressing active:bg-approve-pressing
    disabled:border-approve-disabled disabled:bg-approve-disabled disabled:text-content-inverse/75
    shadow-sm
  `,
  ghost: `
    border-transparent bg-transparent text-brand-700
    hover:bg-brand-600/5 active:bg-brand-600/10
    disabled:bg-transparent disabled:text-content-disabled
  `,
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3 py-2 text-sm",
  md: "min-h-10 px-4 py-2 text-sm",
  lg: "min-h-10 px-5 py-1.5 text-base",
  icon: "size-10 p-0",
};

const spinnerClasses: Record<ButtonVariant, string> = {
  primary: "border-content-inverse border-t-transparent",
  secondary: "border-brand-600 border-t-transparent",
  neutral: "border-brand-600 border-t-transparent",
  approved: "border-content-inverse border-t-transparent",
  danger: "border-content-inverse border-t-transparent",
  light: "border-brand-600 border-t-transparent",
  success: "border-content-inverse border-t-transparent",
  ghost: "border-brand-600 border-t-transparent",
};

export default function Button({
  children,
  leftIcon,
  rightIcon,
  fullWidth = true,
  loading = false,
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  const isIconOnly = size === "icon";

  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(
        "inline-flex min-w-0 max-w-full items-center justify-center gap-2 rounded-lg border font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-default",
        "normal-case tracking-normal",
        fullWidth && !isIconOnly && "w-full",
        !fullWidth && "self-center",
        variantClasses[variant],
        sizeClasses[size],
        !loading && "cursor-pointer active:scale-[0.99]",
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "h-5 w-5 shrink-0 animate-spin rounded-full border-2",
              spinnerClasses[variant],
            )}
          />
          {children && <span className="sr-only">{children}</span>}
        </>
      ) : (
        <>
          {leftIcon && (
            <span className="flex shrink-0 items-center justify-center [&>svg]:size-5">
              {leftIcon}
            </span>
          )}

          {!isIconOnly && children && (
            <span className="min-w-0 whitespace-normal break-words">
              {children}
            </span>
          )}

          {rightIcon && (
            <span className="flex shrink-0 items-center justify-center [&>svg]:size-5">
              {rightIcon}
            </span>
          )}
        </>
      )}
    </button>
  );
}

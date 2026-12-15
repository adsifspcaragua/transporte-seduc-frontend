import { CircleX } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { forwardRef, useId } from "react";

import { cn } from "@/utils/cn";

export type InputVariant = "dark" | "white";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  hint?: string;
  formatGuide?: ReactNode;
  rightElement?: ReactNode;
  containerClassName?: string;
  errorClassName?: string;
  formatGuideClassName?: string;
  hintClassName?: string;
  labelClassName?: string;
  rightElementClassName?: string;
  variant?: InputVariant;
};

const variantClasses: Record<
  InputVariant,
  {
    input: string;
    state: string;
    labelPosition: string;
    label: string;
    formatGuide: string;
    hint: string;
    error: string;
  }
> = {
  dark: {
    input:
      "h-14 rounded-full border-2 bg-brand-700 px-8 pb-1 pt-6 text-base text-content-inverse",
    state: "border-brand-700 focus:border-brand-100",
    labelPosition:
      "left-8 top-1/2 origin-left -translate-y-1/2 scale-100 text-base peer-focus:-translate-y-[1.45rem] peer-focus:scale-75 peer-[:not(:placeholder-shown)]:-translate-y-[1.45rem] peer-[:not(:placeholder-shown)]:scale-75",
    label: `
      text-content-inverse/70
    `,
    formatGuide: "h-14 px-8 pb-1 pt-6 text-base text-content-inverse/40",
    hint: "text-content-inverse/60",
    error: "font-semibold text-danger-600",
  },
  white: {
    input: "rounded-lg border-2 bg-surface-primary text-content-primary",
    state: "border-border-default focus:border-brand-600",
    labelPosition:
      "left-3 top-1/2 -translate-y-1/2 text-sm peer-focus:top-0 peer-focus:-translate-y-1/2 peer-focus:text-xs peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:-translate-y-1/2 peer-[:not(:placeholder-shown)]:text-xs",
    label: `
      bg-surface-primary
      text-content-muted
      peer-focus:text-brand-600
      peer-[:not(:placeholder-shown)]:text-brand-600
    `,
    formatGuide: "h-10 px-4 py-0 text-sm text-content-muted/55",
    hint: "text-content-muted",
    error: "font-medium text-danger-700",
  },
};

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      formatGuide,
      rightElement,
      className = "",
      containerClassName = "",
      errorClassName = "",
      formatGuideClassName = "",
      hintClassName = "",
      labelClassName = "",
      rightElementClassName = "",
      variant = "white",
      id,
      required,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hasError = Boolean(error);

    return (
      <div
        className={cn("flex min-w-0 w-full flex-col gap-2", containerClassName)}
        data-field-container={hasError ? "true" : undefined}
      >
        <div className="relative min-w-0 w-full">
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={hasError || undefined}
            aria-describedby={error || hint ? `${inputId}-feedback` : undefined}
            placeholder=" "
            data-field-error={hasError ? "true" : undefined}
            data-input-variant={variant}
            className={cn(
              "peer h-10 min-w-0 w-full px-4 py-0 text-sm outline-none transition-colors duration-200 placeholder:text-transparent disabled:cursor-default disabled:border-field-disabled-border disabled:bg-field-disabled-surface disabled:text-field-disabled-content disabled:shadow-inner disabled:shadow-content-disabled/10",
              variantClasses[variant].input,
              hasError
                ? "border-danger-600 focus:border-danger-600"
                : variantClasses[variant].state,
              Boolean(rightElement) && "pr-12",
              className,
            )}
            {...props}
          />

          {formatGuide && (
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 flex items-center whitespace-pre",
                variantClasses[variant].formatGuide,
                formatGuideClassName,
              )}
            >
              {formatGuide}
            </span>
          )}

          {label && (
            <label
              htmlFor={inputId}
              className={cn(
                "pointer-events-none absolute z-10 flex items-center px-1 transition-all duration-200",
                variantClasses[variant].labelPosition,
                variantClasses[variant].label,
                labelClassName,
              )}
            >
              {label}
              {required && <span className="ml-1 text-danger-600">*</span>}
            </label>
          )}

          {rightElement && (
            <div
              className={cn(
                "absolute right-4 top-1/2 z-10 -translate-y-1/2",
                rightElementClassName,
              )}
            >
              {rightElement}
            </div>
          )}
        </div>

        {error ? (
          <span
            id={`${inputId}-feedback`}
            className={cn(
              "flex items-start gap-1.5 text-sm",
              variantClasses[variant].error,
              errorClassName,
            )}
          >
            <CircleX className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </span>
        ) : hint ? (
          <span
            id={`${inputId}-feedback`}
            className={cn(
              "text-sm",
              variantClasses[variant].hint,
              hintClassName,
            )}
          >
            {hint}
          </span>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";

export default Input;

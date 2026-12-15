"use client";

import { Minus, Plus } from "lucide-react";
import {
  type ChangeEvent,
  forwardRef,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/buttons";
import { cn } from "@/utils/cn";
import Input, { type InputProps } from "./Input";

export type NumberInputProps = Omit<
  InputProps,
  | "type"
  | "inputMode"
  | "value"
  | "defaultValue"
  | "min"
  | "max"
  | "step"
  | "rightElement"
> & {
  value?: string | number;
  defaultValue?: string | number;
  min?: number;
  max?: number;
  step?: number;
  integer?: boolean;
  compact?: boolean;
};

const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value,
      defaultValue = "",
      min,
      max,
      step = 1,
      integer = false,
      compact = false,
      onChange,
      onKeyDown,
      onBlur,
      disabled,
      readOnly,
      label,
      name,
      error,
      className,
      ...props
    },
    ref,
  ) => {
    const [internalValue, setInternalValue] = useState(String(defaultValue));
    const [showError, setShowError] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const setInputRef = useCallback(
      (element: HTMLInputElement | null) => {
        inputRef.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      },
      [ref],
    );
    const currentValue = String(value ?? internalValue);
    const numericValue =
      currentValue.trim() === "" ? NaN : Number(currentValue);
    const increment =
      Number.isFinite(step) && step > 0 && (!integer || Number.isInteger(step))
        ? step
        : 1;
    const inactive = disabled || readOnly;
    const numericPattern = integer ? /^-?\d*$/ : /^-?\d*(\.\d*)?$/;
    const controlLabel = label ?? props["aria-label"] ?? "valor";
    const controlClassName = cn(
      "size-8 rounded-md border-0 bg-transparent shadow-none disabled:border-0 disabled:bg-transparent",
      compact && "size-6",
    );
    let validationError: string | undefined;
    if (currentValue && !Number.isFinite(numericValue)) {
      validationError = "Informe um número válido.";
    } else if (
      integer &&
      Number.isFinite(numericValue) &&
      !Number.isInteger(numericValue)
    ) {
      validationError = "Informe um número inteiro.";
    } else if (min !== undefined && numericValue < min) {
      validationError = `Informe um valor maior ou igual a ${min}.`;
    } else if (max !== undefined && numericValue > max) {
      validationError = `Informe um valor menor ou igual a ${max}.`;
    }

    useEffect(() => {
      inputRef.current?.setCustomValidity(validationError ?? "");
    }, [validationError]);

    const fieldError = error || (showError ? validationError : undefined);

    function preserveInputFocus(event: PointerEvent<HTMLButtonElement>) {
      if (event.button !== 0 || inactive) return;
      event.preventDefault();
      inputRef.current?.focus({ preventScroll: true });
    }

    function update(nextValue: string, event?: ChangeEvent<HTMLInputElement>) {
      if (value === undefined) setInternalValue(nextValue);
      setShowError(false);
      if (event) {
        event.target.value = nextValue;
        onChange?.(event);
      } else {
        onChange?.({
          target: { name, value: nextValue },
          currentTarget: { name, value: nextValue },
        } as ChangeEvent<HTMLInputElement>);
      }
    }

    function adjust(direction: 1 | -1) {
      if (inactive) return;
      inputRef.current?.focus({ preventScroll: true });
      const nextValue = Number.isFinite(numericValue)
        ? numericValue + direction * increment
        : (min ?? 0);
      update(
        String(
          Number(
            Math.min(
              max ?? Infinity,
              Math.max(min ?? -Infinity, nextValue),
            ).toFixed(10),
          ),
        ),
      );
    }

    return (
      <Input
        {...props}
        ref={setInputRef}
        name={name}
        label={label}
        type="text"
        inputMode={
          integer || Number.isInteger(increment) ? "numeric" : "decimal"
        }
        autoComplete={props.autoComplete ?? "off"}
        role="spinbutton"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Number.isFinite(numericValue) ? numericValue : undefined}
        aria-invalid={Boolean(fieldError)}
        value={currentValue}
        disabled={disabled}
        readOnly={readOnly}
        error={fieldError}
        className={cn("pr-24 tabular-nums", compact && "px-2 pr-14", className)}
        rightElementClassName={compact ? "right-1" : "right-2"}
        onChange={(event) => {
          const nextValue = event.target.value.replace(",", ".");
          if (numericPattern.test(nextValue)) update(nextValue, event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || inactive) return;
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            adjust(event.key === "ArrowUp" ? 1 : -1);
          }
        }}
        onBlur={(event) => {
          setShowError(true);
          onBlur?.(event);
        }}
        rightElement={
          <div className={cn("flex items-center gap-1", compact && "gap-0")}>
            <Button
              aria-label={`Diminuir ${controlLabel}`}
              className={controlClassName}
              leftIcon={<Minus className="size-4" />}
              size="icon"
              variant="ghost"
              disabled={inactive || (min !== undefined && numericValue <= min)}
              onClick={() => adjust(-1)}
              onPointerDown={preserveInputFocus}
              type="button"
            />
            <Button
              aria-label={`Aumentar ${controlLabel}`}
              className={controlClassName}
              leftIcon={<Plus className="size-4" />}
              size="icon"
              variant="ghost"
              disabled={inactive || (max !== undefined && numericValue >= max)}
              onClick={() => adjust(1)}
              onPointerDown={preserveInputFocus}
              type="button"
            />
          </div>
        }
      />
    );
  },
);

NumberInput.displayName = "NumberInput";
export default NumberInput;

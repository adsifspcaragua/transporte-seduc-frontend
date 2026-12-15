"use client";

import { Check, ChevronDown, CircleX, type LucideIcon } from "lucide-react";
import {
  type ChangeEvent,
  Children,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  type SelectHTMLAttributes,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/utils/cn";
import type { InputVariant } from "./Input";
import SearchInput from "./SearchInput";

type SelectOption = {
  label: string;
  value: string;
  disabled?: boolean;
};

type ListboxPlacement = "top" | "bottom";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  containerClassName?: string;
  errorClassName?: string;
  labelClassName?: string;
  hintClassName?: string;
  listboxClassName?: string;
  optionClassName?: string;
  rightElementClassName?: string;
  variant?: InputVariant;
  options?: SelectOption[];
  placeholder?: string;
  rightElement?: ReactNode;
  search?: {
    label: string;
    onChange?: (value: string) => void;
    status?: string;
    pending?: boolean;
    footer?: (focusSearch: () => void) => ReactNode;
  };
};

const variantClasses: Record<
  InputVariant,
  {
    field: string;
    state: string;
    label: string;
    labelFloating: string;
    labelResting: string;
    hint: string;
    error: string;
    icon: string;
    placeholder: string;
  }
> = {
  dark: {
    field: "rounded-lg border-2 bg-transparent text-content-inverse",
    state: "border-border-default focus:border-brand-600",
    label: "text-content-inverse/70",
    labelFloating: "bg-brand-600 text-xs",
    labelResting: "text-sm",
    hint: "text-content-inverse/60",
    error: "font-semibold text-danger-600",
    icon: "text-content-inverse/70",
    placeholder: "text-content-inverse/70",
  },
  white: {
    field: "rounded-lg border-2 bg-surface-primary text-content-primary",
    state: "border-border-default focus:border-brand-600",
    label: "text-content-muted",
    labelFloating: "bg-surface-primary text-xs text-brand-600",
    labelResting: "text-sm",
    hint: "text-content-muted",
    error: "font-medium text-danger-700",
    icon: "text-brand-600",
    placeholder: "text-content-muted",
  },
};

function normalizeValue(
  value: SelectHTMLAttributes<HTMLSelectElement>["value"],
) {
  if (Array.isArray(value)) {
    return String(value[0] ?? "");
  }

  return value === undefined || value === null ? "" : String(value);
}

function getTextContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(getTextContent).join("");
  }

  return "";
}

function getOptionsFromChildren(children: ReactNode): SelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child) || child.type !== "option") {
      return [];
    }

    const props = child.props as {
      children?: ReactNode;
      disabled?: boolean;
      value?: string | number;
    };

    return {
      disabled: props.disabled,
      label: getTextContent(props.children),
      value: String(props.value ?? ""),
    };
  });
}

function getNextEnabledIndex(
  options: SelectOption[],
  startIndex: number,
  direction: 1 | -1,
) {
  if (!options.length) {
    return -1;
  }

  let nextIndex = startIndex < 0 && direction === -1 ? 0 : startIndex;

  for (let count = 0; count < options.length; count += 1) {
    nextIndex = (nextIndex + direction + options.length) % options.length;

    if (!options[nextIndex]?.disabled) {
      return nextIndex;
    }
  }

  return -1;
}

function getOverflowContainer(element: HTMLElement) {
  let parent = element.parentElement;

  while (parent) {
    const { overflowY } = window.getComputedStyle(parent);

    if (["auto", "scroll", "hidden", "clip"].includes(overflowY)) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return null;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      hint,
      icon: Icon,
      containerClassName = "",
      errorClassName = "",
      labelClassName = "",
      hintClassName = "",
      listboxClassName = "",
      optionClassName = "",
      rightElementClassName = "",
      className = "",
      variant = "white",
      id,
      required,
      options,
      placeholder = "",
      children,
      rightElement,
      search,
      value,
      defaultValue,
      disabled,
      onChange,
      "aria-label": ariaLabel,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const listboxId = `${selectId}-listbox`;
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const listboxRef = useRef<HTMLDivElement>(null);
    const menuContentRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const selectRef = useRef<HTMLSelectElement | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);
    const [searchValue, setSearchValue] = useState("");
    const [listboxPlacement, setListboxPlacement] =
      useState<ListboxPlacement>("bottom");
    const [listboxMaxHeight, setListboxMaxHeight] = useState<number>();
    const [internalValue, setInternalValue] = useState(() =>
      normalizeValue(defaultValue),
    );
    const isControlled = value !== undefined;
    const selectedValue = isControlled ? normalizeValue(value) : internalValue;

    const parsedOptions = useMemo(
      () =>
        options && options.length > 0
          ? options
          : getOptionsFromChildren(children),
      [children, options],
    );

    const localSearch = search && !search.onChange;
    const allOptions = useMemo(() => {
      const term = localSearch
        ? searchValue.trim().toLocaleLowerCase("pt-BR")
        : "";
      return term
        ? parsedOptions.filter(
            (option) =>
              !option.value ||
              option.label.toLocaleLowerCase("pt-BR").includes(term),
          )
        : parsedOptions;
    }, [localSearch, parsedOptions, searchValue]);

    const selectedOption = parsedOptions.find(
      (option) => option.value === selectedValue,
    );
    const hasSelectedOption = Boolean(selectedOption);
    const displayLabel = selectedOption?.label ?? "";
    const displayText = displayLabel || (!label ? placeholder : "");
    const shouldFloatLabel = isOpen || hasSelectedOption;
    const hasError = Boolean(error);
    const shouldRenderListboxInPopover = Boolean(
      triggerRef.current?.closest('[role="dialog"]'),
    );

    function setSelectRef(node: HTMLSelectElement | null) {
      selectRef.current = node;

      if (typeof ref === "function") {
        ref(node);
        return;
      }

      if (ref) {
        (ref as MutableRefObject<HTMLSelectElement | null>).current = node;
      }
    }

    function emitChange(nextValue: string) {
      const selectElement = selectRef.current;

      if (!selectElement) {
        return;
      }

      selectElement.value = nextValue;
      onChange?.({
        currentTarget: selectElement,
        target: selectElement,
      } as ChangeEvent<HTMLSelectElement>);
    }

    function chooseOption(option: SelectOption) {
      if (disabled || option.disabled || search?.pending) {
        return;
      }

      if (!isControlled) {
        setInternalValue(option.value);
      }

      emitChange(option.value);
      setIsOpen(false);
      if (search) triggerRef.current?.focus();
    }

    function openListbox() {
      if (disabled) {
        return;
      }

      setIsOpen(true);
    }

    function handleKeyDown(event: KeyboardEvent, fromSearch = false) {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();

        if (!isOpen) {
          openListbox();
          return;
        }

        const index = getNextEnabledIndex(
          allOptions,
          activeIndex,
          event.key === "ArrowDown" ? 1 : -1,
        );
        setActiveIndex(index);
        document
          .getElementById(`${listboxId}-option-${index}`)
          ?.scrollIntoView({ block: "nearest" });
      }

      if (event.key === "Enter" || (!fromSearch && event.key === " ")) {
        event.preventDefault();

        if (!isOpen) {
          openListbox();
          return;
        }

        const activeOption = allOptions[activeIndex];

        if (activeOption) {
          chooseOption(activeOption);
        }
      }

      if (event.key === "Escape") {
        if (isOpen && search) {
          event.preventDefault();
          event.stopPropagation();
          triggerRef.current?.focus();
        }
        setIsOpen(false);
      }
    }

    const searchable = Boolean(search);
    useEffect(() => {
      if (isOpen && searchable) searchRef.current?.focus();
    }, [isOpen, searchable]);

    useEffect(() => {
      if (!isOpen) {
        return;
      }

      const selectedIndex = allOptions.findIndex(
        (option) => option.value === selectedValue && !option.disabled,
      );

      setActiveIndex(
        selectedIndex >= 0
          ? selectedIndex
          : getNextEnabledIndex(allOptions, -1, 1),
      );

      function closeOutside(event: Event) {
        if (!rootRef.current?.contains(event.target as Node)) {
          setIsOpen(false);
        }
      }

      document.addEventListener("pointerdown", closeOutside);
      if (searchable) document.addEventListener("focusin", closeOutside);

      return () => {
        document.removeEventListener("pointerdown", closeOutside);
        if (searchable) document.removeEventListener("focusin", closeOutside);
      };
    }, [allOptions, isOpen, searchable, selectedValue]);

    useLayoutEffect(() => {
      if (!isOpen || !triggerRef.current || shouldRenderListboxInPopover) {
        return;
      }

      const trigger = triggerRef.current;

      function updateListboxPlacement() {
        const triggerRect = trigger.getBoundingClientRect();

        const overflowContainer = getOverflowContainer(trigger);
        const containerRect = overflowContainer?.getBoundingClientRect();
        const viewportTop = containerRect?.top ?? 0;
        const viewportBottom = containerRect?.bottom ?? window.innerHeight;
        const spacing = 8;
        const availableAbove = Math.max(
          0,
          triggerRect.top - viewportTop - spacing,
        );
        const availableBelow = Math.max(
          0,
          viewportBottom - triggerRect.bottom - spacing,
        );
        const desiredHeight = Math.min(
          256,
          Math.max(48, allOptions.length * 48 + (searchable ? 112 : 0)),
        );
        const shouldOpenAbove =
          availableBelow < desiredHeight && availableAbove > availableBelow;
        const availableHeight = shouldOpenAbove
          ? availableAbove
          : availableBelow;

        setListboxPlacement(shouldOpenAbove ? "top" : "bottom");
        setListboxMaxHeight(
          Math.min(256, Math.max(availableHeight, searchable ? 112 : 0)),
        );
      }

      updateListboxPlacement();
      window.addEventListener("resize", updateListboxPlacement);
      window.addEventListener("scroll", updateListboxPlacement, true);

      return () => {
        window.removeEventListener("resize", updateListboxPlacement);
        window.removeEventListener("scroll", updateListboxPlacement, true);
      };
    }, [allOptions.length, isOpen, searchable, shouldRenderListboxInPopover]);

    useLayoutEffect(() => {
      if (
        !isOpen ||
        !shouldRenderListboxInPopover ||
        !triggerRef.current ||
        !listboxRef.current ||
        !menuContentRef.current
      ) {
        return;
      }

      const trigger = triggerRef.current;
      const listbox = listboxRef.current;
      const menuContent = menuContentRef.current;

      listbox.showPopover();

      function positionListbox() {
        const triggerRect = trigger.getBoundingClientRect();
        const spacing = 8;
        listbox.style.width = `${triggerRect.width}px`;
        const desiredHeight = Math.min(
          256,
          Math.max(
            48,
            listbox.scrollHeight + listbox.offsetHeight - listbox.clientHeight,
          ),
        );
        const availableAbove = triggerRect.top - spacing * 2;
        const availableBelow =
          window.innerHeight - triggerRect.bottom - spacing * 2;
        const above =
          availableBelow < desiredHeight && availableAbove > availableBelow;
        const height = Math.min(
          desiredHeight,
          Math.max(spacing, above ? availableAbove : availableBelow),
        );
        const top = above
          ? triggerRect.top - spacing - height
          : triggerRect.bottom + spacing;
        const left = Math.max(
          spacing,
          Math.min(
            triggerRect.left,
            window.innerWidth - listbox.offsetWidth - spacing,
          ),
        );

        listbox.style.maxHeight = `${height}px`;
        listbox.style.top = `${top}px`;
        listbox.style.left = `${left}px`;
      }

      positionListbox();
      const resizeObserver = new ResizeObserver(positionListbox);
      resizeObserver.observe(menuContent);
      window.addEventListener("resize", positionListbox);
      window.addEventListener("scroll", positionListbox, true);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener("resize", positionListbox);
        window.removeEventListener("scroll", positionListbox, true);

        if (listbox.matches(":popover-open")) {
          listbox.hidePopover();
        }
      };
    }, [isOpen, shouldRenderListboxInPopover]);

    useEffect(() => {
      const trigger = triggerRef.current;

      if (!trigger) return;

      const triggerElement = trigger;

      function handleOpenSelectListbox() {
        if (!triggerElement.disabled) {
          setIsOpen(true);
        }
      }

      triggerElement.addEventListener(
        "open-select-listbox",
        handleOpenSelectListbox,
      );

      return () => {
        triggerElement.removeEventListener(
          "open-select-listbox",
          handleOpenSelectListbox,
        );
      };
    }, []);

    return (
      <div
        ref={rootRef}
        className={cn(
          "relative flex min-w-0 w-full flex-col gap-2",
          containerClassName,
        )}
        data-field-container={hasError ? "true" : undefined}
      >
        <div className="relative min-w-0 w-full">
          <select
            ref={setSelectRef}
            tabIndex={-1}
            aria-hidden="true"
            aria-label={ariaLabel}
            required={required}
            disabled={disabled}
            value={selectedValue}
            className="sr-only"
            onChange={onChange ?? (() => undefined)}
            {...props}
          >
            <option value="" disabled>
              {placeholder}
            </option>
            {parsedOptions.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </option>
            ))}
          </select>

          <button
            ref={triggerRef}
            id={selectId}
            type="button"
            disabled={disabled}
            aria-controls={listboxId}
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            aria-label={ariaLabel}
            aria-describedby={
              ariaLabel && displayText ? `${selectId}-value` : undefined
            }
            aria-invalid={hasError}
            data-field-error={hasError ? "true" : undefined}
            data-field-role="select"
            onClick={() => setIsOpen((current) => !current && !disabled)}
            onKeyDown={(event) => handleKeyDown(event)}
            className={cn(
              "peer flex min-h-10 min-w-0 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left text-sm font-medium outline-none transition-all duration-200 disabled:cursor-default disabled:border-field-disabled-border disabled:bg-field-disabled-surface disabled:text-field-disabled-content disabled:shadow-inner disabled:shadow-content-disabled/10",
              variantClasses[variant].field,
              hasError
                ? "border-danger-600 focus:border-danger-600"
                : variantClasses[variant].state,
              "pr-12",
              className,
            )}
          >
            <span
              id={`${selectId}-value`}
              className={cn(
                "min-w-0 whitespace-normal break-words",
                !selectedValue && variantClasses[variant].placeholder,
              )}
            >
              {displayText}
            </span>
          </button>

          {label && (
            <label
              htmlFor={selectId}
              className={cn(
                "pointer-events-none absolute left-3 z-10 flex items-center px-1 transition-all duration-200 [&>svg]:size-4",
                shouldFloatLabel
                  ? "top-0 -translate-y-1/2"
                  : "top-1/2 -translate-y-1/2",
                variantClasses[variant].label,
                shouldFloatLabel
                  ? variantClasses[variant].labelFloating
                  : variantClasses[variant].labelResting,
                labelClassName,
              )}
            >
              {Icon && <Icon className="mb-0.5 mr-1.5" />}
              {label}
              {required && <span className="ml-1 text-danger-600">*</span>}
            </label>
          )}

          <div
            className={cn(
              "pointer-events-none absolute right-4 top-1/2 z-10 -translate-y-1/2 transition-transform duration-200",
              isOpen && "rotate-180",
              variantClasses[variant].icon,
              rightElementClassName,
            )}
          >
            {rightElement ?? <ChevronDown className="size-5" />}
          </div>

          {isOpen && (
            <div
              ref={listboxRef}
              popover={shouldRenderListboxInPopover ? "manual" : undefined}
              className={cn(
                "select-scrollbar z-[60] w-full overflow-y-auto rounded-lg border border-border-subtle bg-surface-primary py-1 text-sm text-content-primary shadow-xl shadow-content-primary/10",
                shouldRenderListboxInPopover
                  ? "fixed inset-auto m-0"
                  : cn(
                      "absolute left-0",
                      listboxPlacement === "top"
                        ? "bottom-full mb-2"
                        : "top-full mt-2",
                    ),
                listboxClassName,
              )}
              style={
                shouldRenderListboxInPopover
                  ? undefined
                  : { maxHeight: listboxMaxHeight }
              }
            >
              <div ref={menuContentRef}>
                {search && (
                  <div className="sticky top-0 z-10 bg-surface-primary p-2">
                    <SearchInput
                      ref={searchRef}
                      aria-label={search.label}
                      role="combobox"
                      aria-expanded={isOpen}
                      aria-controls={listboxId}
                      aria-autocomplete="list"
                      aria-activedescendant={
                        !search.pending && activeIndex >= 0
                          ? `${listboxId}-option-${activeIndex}`
                          : undefined
                      }
                      maxLength={100}
                      placeholder={search.label}
                      value={searchValue}
                      onChange={(event) => {
                        setSearchValue(event.target.value);
                        search.onChange?.(event.target.value);
                      }}
                      onKeyDown={(event) => handleKeyDown(event, true)}
                    />
                  </div>
                )}
                <div
                  id={listboxId}
                  role="listbox"
                  aria-labelledby={selectId}
                  aria-busy={search?.pending}
                >
                  {allOptions.length > 0 && !search?.pending ? (
                    allOptions.map((option, index) => {
                      const isSelected = option.value === selectedValue;
                      const isActive = index === activeIndex;

                      return (
                        <button
                          key={`${option.value}-${option.label}`}
                          id={`${listboxId}-option-${index}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          disabled={option.disabled}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => chooseOption(option)}
                          className={cn(
                            "flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left font-medium transition-colors",
                            isSelected &&
                              "bg-[#e4ebf5] text-brand-600 hover:bg-[#dbe6f2] active:bg-[#d1dfed]",
                            !isSelected &&
                              isActive &&
                              "bg-surface-muted text-brand-700 active:bg-[#e4ebf5]",
                            !isSelected &&
                              !isActive &&
                              "text-content-secondary hover:bg-surface-muted hover:text-brand-700 active:bg-[#e4ebf5]",
                            option.disabled &&
                              "cursor-default bg-transparent text-content-disabled hover:bg-transparent hover:text-content-disabled",
                            optionClassName,
                          )}
                        >
                          <span
                            className={cn(
                              "min-w-0 flex-1 whitespace-normal break-words",
                              isSelected && "font-bold",
                            )}
                          >
                            {option.label}
                          </span>
                          {isSelected && (
                            <Check className="size-4 shrink-0 text-brand-600" />
                          )}
                        </button>
                      );
                    })
                  ) : !search ? (
                    <div className="flex min-h-10 w-full items-center px-4 py-2.5 text-left font-medium text-content-disabled">
                      Nenhuma opção disponível
                    </div>
                  ) : null}
                </div>
                {search && (
                  <>
                    <div
                      aria-live="polite"
                      className="px-3 text-xs text-content-muted"
                    >
                      {search.status ??
                        (allOptions.some((option) => option.value)
                          ? ""
                          : "Nenhum resultado encontrado.")}
                    </div>
                    {search.footer?.(() => searchRef.current?.focus())}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {error ? (
          <span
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

Select.displayName = "Select";

export default Select;

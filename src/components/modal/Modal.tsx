"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/buttons";
import { cn } from "@/utils/cn";

type ModalSaveVariant = "primary" | "danger";

type ModalProps = {
  open: boolean;
  title: string;
  description?: string;
  icon?: ReactNode;
  centered?: boolean;
  children: ReactNode;
  onClose: () => void;
  onCancel?: () => void;
  onSave?: () => void;
  cancelLabel?: string;
  saveLabel?: string;
  saveVariant?: ModalSaveVariant;
  saveLoading?: boolean;
  saveDisabled?: boolean;
  hideSave?: boolean;
  className?: string;
  contentClassName?: string;
};

type ModalHeaderProps = {
  title: string;
  onClose: () => void;
  titleId: string;
  description?: string;
  icon?: ReactNode;
};

type ModalContentProps = {
  children: ReactNode;
  className?: string;
};

type ModalFooterProps = {
  cancelLabel: string;
  saveLabel: string;
  saveVariant?: ModalSaveVariant;
  saveLoading?: boolean;
  saveDisabled?: boolean;
  hideSave?: boolean;
  onClose: () => void;
  onSave?: () => void;
};

function ModalHeader({
  title,
  onClose,
  titleId,
  description,
  icon,
}: ModalHeaderProps) {
  return (
    <header className="shrink-0 border-b border-border-subtle px-5 py-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-050/70 text-brand-700 [&>svg]:size-5"
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2
              id={titleId}
              className="break-words text-base font-bold text-brand-600"
            >
              {title}
            </h2>
            {description && (
              <p
                id={`${titleId}-description`}
                className="mt-1 text-sm text-content-secondary"
              >
                {description}
              </p>
            )}
          </div>
        </div>
        <button
          aria-label="Fechar modal"
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-content-muted transition-colors hover:bg-surface-muted hover:text-content-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          onClick={onClose}
          type="button"
        >
          <X className="size-5" />
        </button>
      </div>
    </header>
  );
}

function ModalContent({ children, className }: ModalContentProps) {
  return (
    <div
      className={cn(
        "min-h-0 min-w-0 flex-1 overflow-y-auto break-words px-5 py-5",
        className,
      )}
    >
      {children}
    </div>
  );
}

function ModalFooter({
  cancelLabel,
  saveLabel,
  saveVariant = "primary",
  saveLoading,
  saveDisabled,
  hideSave = false,
  onClose,
  onSave,
}: ModalFooterProps) {
  return (
    <footer
      className="flex shrink-0 flex-col-reverse gap-3 border-t border-border-subtle px-5 py-4 sm:flex-row sm:flex-wrap sm:justify-end"
      data-modal-footer
    >
      <Button
        className="w-full min-h-10 px-4 py-2 text-sm sm:w-auto"
        fullWidth={false}
        onClick={onClose}
        variant="ghost"
      >
        {cancelLabel}
      </Button>
      {!hideSave && (
        <Button
          className="w-full min-h-10 px-4 py-2 text-sm sm:w-auto"
          disabled={saveDisabled}
          fullWidth={false}
          loading={saveLoading}
          onClick={onSave}
          variant={saveVariant}
        >
          {saveLabel}
        </Button>
      )}
    </footer>
  );
}

export function ModalTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3 className={cn("text-base font-bold text-brand-700", className)}>
      {children}
    </h3>
  );
}

export function ModalSection({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-lg border border-border-subtle", className)}
    >
      {children}
    </section>
  );
}

export function ModalSectionHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("border-b border-border-subtle px-5 py-4", className)}>
      {children}
    </div>
  );
}

export function ModalSectionContent({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("px-5 py-5", className)}>{children}</div>;
}

export function Modal({
  open,
  title,
  description,
  icon,
  centered = false,
  children,
  onClose,
  onCancel = onClose,
  onSave,
  cancelLabel = "Cancelar",
  saveLabel = "Salvar",
  saveVariant = "primary",
  saveLoading = false,
  saveDisabled = false,
  hideSave = false,
  className,
  contentClassName,
}: ModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || !centered) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (
      dialog.querySelector<HTMLElement>("[data-modal-autofocus]") ?? dialog
    ).focus();

    function trapFocus(event: KeyboardEvent) {
      if (event.key !== "Tab" || !dialog) return;
      const elements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, input, select, textarea, a[href], [tabindex="0"]',
        ),
      ).filter(
        (element) =>
          element.tabIndex >= 0 &&
          !element.matches(":disabled") &&
          !element.closest("[inert], [aria-hidden='true']") &&
          element.getClientRects().length > 0,
      );
      const first = elements[0];
      const last = elements.at(-1);
      const active = document.activeElement;
      if (
        !first ||
        !last ||
        active === dialog ||
        !dialog.contains(active) ||
        (event.shiftKey ? active === first : active === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }

    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, [open, centered]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose, open]);

  if (!open) return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[80] flex items-start justify-center p-4",
        centered && "items-center",
      )}
    >
      <button
        aria-label="Fechar pelo fundo"
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 cursor-default bg-overlay/45"
        onClick={onClose}
        type="button"
      />
      <section
        ref={dialogRef}
        tabIndex={-1}
        aria-describedby={description ? `${titleId}-description` : undefined}
        aria-labelledby={titleId}
        aria-modal="true"
        className={cn(
          "relative z-10 flex max-h-[calc(100dvh-2rem)] min-w-0 w-full max-w-xl flex-col overflow-hidden rounded-md bg-surface-primary shadow-[0_18px_50px_var(--color-modal-shadow)]",
          centered && "rounded-2xl border border-border-subtle outline-none",
          className,
        )}
        role="dialog"
      >
        <ModalHeader
          description={description}
          icon={icon}
          onClose={onClose}
          title={title}
          titleId={titleId}
        />
        <ModalContent className={contentClassName}>{children}</ModalContent>
        <ModalFooter
          cancelLabel={cancelLabel}
          onClose={onCancel}
          onSave={onSave}
          hideSave={hideSave}
          saveDisabled={saveDisabled}
          saveLabel={saveLabel}
          saveLoading={saveLoading}
          saveVariant={saveVariant}
        />
      </section>
    </div>,
    document.body,
  );
}

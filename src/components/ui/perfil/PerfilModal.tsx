"use client";

import type { ComponentProps } from "react";
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/modal";

type Props = Omit<
  ComponentProps<typeof Modal>,
  "open" | "centered" | "onCancel"
> & {
  dirty?: boolean;
};

export function PerfilModal({
  children,
  dirty,
  onClose,
  onSave,
  saveLoading,
  ...props
}: Props) {
  const [discarding, setDiscarding] = useState(false);
  const confirmation = useRef<HTMLParagraphElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  useEffect(() => {
    if (discarding) confirmation.current?.focus();
  }, [discarding]);

  function keepEditing() {
    setDiscarding(false);
    requestAnimationFrame(() => previousFocus.current?.focus());
  }

  function dismiss() {
    if (saveLoading) return;
    if (discarding) {
      keepEditing();
    } else if (dirty) {
      previousFocus.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      setDiscarding(true);
    } else {
      onClose();
    }
  }

  return (
    <Modal
      {...props}
      centered
      open
      title={discarding ? "Descartar alterações?" : props.title}
      description={discarding ? undefined : props.description}
      onClose={dismiss}
      onCancel={
        discarding
          ? keepEditing
          : () => {
              if (!saveLoading) onClose();
            }
      }
      onSave={discarding ? onClose : onSave}
      saveLoading={saveLoading}
      saveVariant={discarding ? "danger" : props.saveVariant}
      saveDisabled={!discarding && props.saveDisabled}
      saveLabel={discarding ? "Descartar alterações" : props.saveLabel}
      cancelLabel={discarding ? "Continuar editando" : props.cancelLabel}
    >
      <div hidden={discarding}>{children}</div>
      {discarding && (
        <p
          ref={confirmation}
          tabIndex={-1}
          className="text-sm text-content-secondary"
        >
          As alterações que você fez serão perdidas.
        </p>
      )}
    </Modal>
  );
}

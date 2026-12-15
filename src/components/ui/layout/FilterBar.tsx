import { Filter } from "lucide-react";
import type { FormEventHandler, ReactNode } from "react";
import { cn } from "@/utils/cn";
import { SectionHeader } from "./PageHeader";

export function FilterBar({
  children,
  className,
  onSubmit,
}: {
  children: ReactNode;
  className?: string;
  onSubmit?: FormEventHandler<HTMLFormElement>;
}) {
  const classes = cn(
    "min-w-0 space-y-4 rounded-xl border border-border-subtle bg-surface-primary p-4",
    className,
  );

  if (onSubmit) {
    return (
      <form aria-label="Filtros" className={classes} onSubmit={onSubmit}>
        {children}
      </form>
    );
  }

  return (
    <section aria-label="Filtros" className={classes}>
      <SectionHeader title="Filtros" icon={<Filter />} />
      {children}
    </section>
  );
}

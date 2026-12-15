import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type HeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  icon?: ReactNode;
  className?: string;
};

export function PageHeader(props: HeaderProps & { description: string }) {
  return <Header {...props} level="h1" />;
}

export function SectionHeader(props: HeaderProps) {
  return <Header {...props} level="h2" />;
}

function Header({
  title,
  description,
  actions,
  icon,
  className,
  level: Heading,
}: HeaderProps & { level: "h1" | "h2" }) {
  const isPage = Heading === "h1";

  return (
    <header
      className={cn(
        "flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 basis-56 items-center gap-3 sm:gap-4">
        {icon && (
          <span
            aria-hidden="true"
            className={
              isPage
                ? "grid size-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-content-inverse [&>svg]:size-5"
                : "grid size-10 shrink-0 place-items-center rounded-xl bg-brand-050 text-brand-700 [&>svg]:size-5"
            }
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <Heading
            className={
              isPage
                ? "break-words text-2xl font-bold text-brand-700"
                : "break-words text-lg font-bold text-brand-700"
            }
          >
            {title}
          </Heading>
          {description && (
            <p className="mt-1 text-sm leading-6 text-content-muted">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex max-w-full flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}

"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuthz } from "@/hooks/use-authz";
import {
  type ModuleLink,
  moduleGroups,
} from "@/services/navigation/module-navigation";
import { cn } from "@/utils/cn";
import { PageHeader } from "./PageHeader";

export function ModuleNavigation({
  label,
  items,
}: {
  label: string;
  items: readonly ModuleLink[];
}) {
  const pathname = usePathname();
  const { canAny } = useAuthz();

  return (
    <nav
      aria-label={label}
      className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
    >
      {items
        .filter((item) => canAny(item.permissions))
        .map((item) => {
          const active =
            pathname === item.href ||
            (item.matchDescendants && pathname.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                active
                  ? "bg-brand-700 text-content-inverse"
                  : "bg-surface-primary text-brand-700 hover:bg-surface-muted",
              )}
            >
              {item.label}
            </Link>
          );
        })}
    </nav>
  );
}

export function ModuleDirectory({
  group,
  navigation,
}: {
  group: "recursos";
  navigation?: ReactNode;
}) {
  const { canAny } = useAuthz();
  const { title, description, entries } = moduleGroups[group];

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      {navigation}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {entries
          .filter((entry) => canAny(entry.permissions))
          .map((entry) => (
            <li key={entry.href}>
              <Link
                href={entry.href}
                className="flex h-full items-start gap-3 rounded-xl border border-border-subtle bg-surface-primary p-5 hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <entry.icon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-brand-700"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-brand-700">{entry.label}</h2>
                  <p className="mt-1 text-sm leading-6 text-content-muted">
                    {entry.description}
                  </p>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-brand-700"
                />
              </Link>
            </li>
          ))}
      </ul>
    </div>
  );
}

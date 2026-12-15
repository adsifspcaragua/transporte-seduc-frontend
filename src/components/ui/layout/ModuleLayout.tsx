"use client";

import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { useAuthz } from "@/hooks/use-authz";
import {
  type ModuleGroup,
  moduleGroups,
} from "@/services/navigation/module-navigation";
import { ModuleNavigation } from "./ModuleNavigation";
import { PageHeader } from "./PageHeader";

type TabbedModule = Exclude<ModuleGroup, "recursos">;

export function ModuleLayout({
  group,
  children,
  actions,
}: {
  group: TabbedModule;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const pathname = usePathname();
  const { title, description, entries } = moduleGroups[group];
  if (!entries.some((entry) => entry.href === pathname)) return children;

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader title={title} description={description} actions={actions} />
      <ModuleNavigation label={title} items={entries} />
      {children}
    </div>
  );
}

export function ModuleLanding({ group }: { group: TabbedModule }) {
  const router = useRouter();
  const { canAny } = useAuthz();
  const destination = moduleGroups[group].entries.find((entry) =>
    canAny(entry.permissions),
  )?.href;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  return null;
}

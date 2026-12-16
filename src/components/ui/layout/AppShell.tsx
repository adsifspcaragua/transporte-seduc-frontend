"use client";

import type { ReactNode } from "react";
import { useCallback, useState, useSyncExternalStore } from "react";
import { PermissionBoundary } from "@/components/guard";
import { AppFooter } from "@/components/ui/layout/AppFooter";
import { AppHeader } from "@/components/ui/layout/AppHeader";
import {
  AppSidebar,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_EXPANDED_WIDTH,
} from "@/components/ui/layout/AppSidebar";
import { LembreteConfiguracaoTransporte } from "@/components/ui/layout/LembreteConfiguracaoTransporte";
import { useAuthStore } from "@/contexts/auth-store";
import { getQuerySessionVersion } from "@/services/api/query-cache";

export function AppShell({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(
    useAuthStore.subscribe,
    getQuerySessionVersion,
    () => 0,
  );
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const closeMobileSidebar = useCallback(
    () => setIsMobileSidebarOpen(false),
    [],
  );

  return (
    <div className="min-h-screen bg-app-surface text-slate-950">
      <AppSidebar
        isOpen={isSidebarOpen}
        isMobileOpen={isMobileSidebarOpen}
        onMobileClose={closeMobileSidebar}
        onToggle={() => setIsSidebarOpen((current) => !current)}
      />

      <div
        className="min-w-0 transition-[padding-left] duration-300 ease-in-out lg:pl-[var(--sidebar-width)]"
        style={
          {
            "--sidebar-width": `${
              isSidebarOpen ? SIDEBAR_EXPANDED_WIDTH : SIDEBAR_COLLAPSED_WIDTH
            }px`,
          } as React.CSSProperties
        }
      >
        <AppHeader
          isMobileSidebarOpen={isMobileSidebarOpen}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        />
        <main className="min-w-0 px-5 py-6 lg:px-8">
          <LembreteConfiguracaoTransporte />
          <PermissionBoundary key={session}>{children}</PermissionBoundary>
        </main>
        <AppFooter />
      </div>
    </div>
  );
}

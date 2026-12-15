import type { ReactNode } from "react";
import { ModuleLayout } from "@/components/ui/layout/ModuleLayout";

export default function AdministracaoLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <ModuleLayout group="administracao">{children}</ModuleLayout>;
}

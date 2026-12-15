"use client";

import { ModuleNavigation } from "@/components/ui/layout/ModuleNavigation";
import { useAuthz } from "@/hooks/use-authz";
import { getQuerySessionVersion } from "@/services/api/query-cache";
import {
  administracaoModules,
  moduleGroups,
  recursosModules,
} from "@/services/navigation/module-navigation";
import { TransporteResourcePanel } from "./TransporteResourcePanel";
import { TransporteSectionNav } from "./TransporteSectionNav";
import { transporteConfigs } from "./transporteConfig";

const resources = {
  roles: administracaoModules.cargos,
  instituicoes: administracaoModules.instituicoes,
  auditoria: administracaoModules.auditoria,
  veiculos: recursosModules.veiculos,
  pontos: recursosModules.pontos,
};

export function TransporteResourceWorkspace({
  group,
  resource,
}: {
  group: "administracao" | "recursos";
  resource: keyof typeof resources;
}) {
  const { canAny } = useAuthz();
  const config = transporteConfigs.find((item) => item.key === resource);
  const { entries, title } = moduleGroups.recursos;
  const entry = resources[resource];

  if (!config || !canAny(entry.permissions)) return null;

  if (group === "administracao") {
    return (
      <TransporteResourcePanel
        config={config}
        key={`${resource}-${getQuerySessionVersion()}`}
      />
    );
  }

  return (
    <TransporteResourcePanel
      config={config}
      key={`${resource}-${getQuerySessionVersion()}`}
      pageHeader={{
        title: entry.label,
        description: entry.description,
        icon: <entry.icon />,
        nav: (
          <>
            <TransporteSectionNav area="gestao" />
            <ModuleNavigation label={title} items={entries} />
          </>
        ),
      }}
    />
  );
}

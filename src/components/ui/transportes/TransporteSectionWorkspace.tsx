"use client";

import { DiarioClasseLinha } from "@/components/ui/diario/DiarioClasseLinha";
import { PageHeader } from "@/components/ui/layout/PageHeader";

import { useAuthz } from "@/hooks/use-authz";
import { getQuerySessionVersion } from "@/services/api/query-cache";
import type { TransporteResource } from "@/types/transporte";
import { TransporteIndicadores } from "./TransporteIndicadores";
import { TransporteResourcePanel } from "./TransporteResourcePanel";
import { TransporteSectionNav } from "./TransporteSectionNav";
import { type TransporteConfig, transporteConfigs } from "./transporteConfig";

type Section =
  | "calendario"
  | "presencas"
  | "ocorrencias"
  | "dispositivos"
  | "embarques";
const sections: Record<
  Section,
  {
    title: string;
    description: string;
    resources: TransporteResource[];
    area?: "gestao" | "embarques";
  }
> = {
  calendario: {
    title: "Calendário geral",
    description:
      "Consulte viagens por período, ajuste ocorrências e programe viagens explicitamente.",
    area: "gestao",
    resources: ["viagens", "dias", "horarios"],
  },
  embarques: {
    title: "Embarques e presenças",
    description: "Acompanhe registros, ocorrências e dispositivos autorizados.",
    area: "embarques",
    resources: [],
  },
  presencas: {
    title: "Diário e presenças",
    description:
      "Diário de classe do mês por linha e os registros de embarque de cada estudante.",
    area: "embarques",
    resources: ["presencas"],
  },
  ocorrencias: {
    title: "Ocorrências e revisões",
    description: "Analise tentativas negadas, revisões e exceções autorizadas.",
    area: "embarques",
    resources: ["tentativas"],
  },
  dispositivos: {
    title: "Dispositivos autorizados",
    description: "Analise solicitações e gerencie credenciais dos estudantes.",
    area: "embarques",
    resources: ["solicitacoes", "dispositivos"],
  },
};

export function TransporteSectionWorkspace({ section }: { section: Section }) {
  const { can, canAny } = useAuthz();
  const data = sections[section];
  const session = getQuerySessionVersion();
  const available = data.resources
    .map((key) => transporteConfigs.find((item) => item.key === key))
    .filter((item): item is TransporteConfig =>
      Boolean(item && canAny(item.view)),
    );
  const nav = data.area && (
    <div data-tutorial={`${data.area}-nav`}>
      <TransporteSectionNav area={data.area} />
    </div>
  );
  // A página de presenças também tem o diário, então não usa o atalho de
  // recurso único (que ocupa a página inteira com a tabela).
  const singleResource =
    section !== "presencas" && data.resources.length === 1 && available[0];

  if (singleResource) {
    return (
      <TransporteResourcePanel
        config={singleResource}
        key={`${singleResource.key}-${session}`}
        pageHeader={{ title: data.title, description: data.description, nav }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={data.title} description={data.description} />
      {nav}
      {section === "embarques" && can("presencas.view") && (
        <TransporteIndicadores key={`indicadores-${session}`} />
      )}
      {section === "presencas" && can("presencas.view") && (
        <DiarioClasseLinha key={`diario-${session}`} />
      )}
      {available.map((config) => (
        <TransporteResourcePanel
          config={config}
          key={`${config.key}-${session}`}
        />
      ))}
      {section !== "embarques" && available.length === 0 && (
        <p role="alert" className="rounded-xl bg-white p-5 text-sm">
          Seu perfil não permite consultar esta seção.
        </p>
      )}
    </div>
  );
}

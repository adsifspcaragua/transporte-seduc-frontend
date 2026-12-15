import { ModuleNavigation } from "@/components/ui/layout/ModuleNavigation";
import type { ModuleLink } from "@/services/navigation/module-navigation";

const areas = {
  gestao: [
    { label: "Linhas", href: "/transportes", permissions: ["linhas.view"] },
    {
      label: "Calendário",
      href: "/transportes/calendario",
      permissions: ["viagens.view"],
    },
    {
      label: "Recursos",
      href: "/transportes/recursos",
      matchDescendants: true,
      permissions: ["veiculos.view", "geocercas.view"],
    },
  ],
  embarques: [
    {
      label: "Visão geral",
      href: "/embarques",
      permissions: ["presencas.view"],
    },
    {
      label: "Presenças registradas",
      href: "/embarques/presencas",
      permissions: ["presencas.view"],
    },
    {
      label: "Ocorrências e revisões",
      href: "/embarques/ocorrencias",
      permissions: ["presencas.view"],
    },
    {
      label: "Dispositivos autorizados",
      href: "/embarques/dispositivos",
      permissions: ["dispositivos.view"],
    },
  ],
} satisfies Record<string, ModuleLink[]>;

export function TransporteSectionNav({ area }: { area: keyof typeof areas }) {
  return (
    <ModuleNavigation
      label={
        area === "gestao" ? "Gestão do transporte" : "Embarques e presenças"
      }
      items={areas[area]}
    />
  );
}

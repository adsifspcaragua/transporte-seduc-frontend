import {
  Building2,
  CalendarDays,
  ClipboardCheck,
  History,
  type LucideIcon,
  MapPin,
  Shield,
  Truck,
} from "lucide-react";

export type ModuleLink = {
  label: string;
  href: string;
  permissions: string[];
  matchDescendants?: boolean;
};

type ModuleEntry = ModuleLink & {
  icon: LucideIcon;
  description: string;
};

export const administracaoModules = {
  cargos: {
    label: "Cargos",
    href: "/administracao/cargos",
    permissions: ["roles.view"],
    icon: Shield,
    description: "Consulte e cadastre os cargos do sistema.",
  },
  instituicoes: {
    label: "Instituições",
    href: "/administracao/instituicoes",
    permissions: ["instituicoes.write", "instituicoes.delete"],
    icon: Building2,
    description: "Gerencie instituições, endereços e vínculos com linhas.",
  },
  auditoria: {
    label: "Auditoria",
    href: "/administracao/auditoria",
    permissions: ["auditoria.view"],
    icon: History,
    description: "Consulte os registros de atividade do sistema.",
  },
} satisfies Record<string, ModuleEntry>;

export const recursosModules = {
  veiculos: {
    label: "Veículos",
    href: "/transportes/recursos/veiculos",
    permissions: ["veiculos.view"],
    icon: Truck,
    description: "Gerencie a frota compartilhada e os códigos QR.",
  },
  pontos: {
    label: "Pontos de embarque",
    href: "/transportes/recursos/pontos-de-embarque",
    permissions: ["geocercas.view"],
    icon: MapPin,
    description: "Cadastre os locais de embarque usados pelas linhas.",
  },
} satisfies Record<string, ModuleEntry>;

export const recadastramentoModules = {
  periodos: {
    label: "Períodos",
    href: "/recadastramento/periodos",
    permissions: ["periodos.view"],
    icon: CalendarDays,
    description: "Gerencie prazos, abertura, fechamento e estudantes ausentes.",
  },
  solicitacoes: {
    label: "Solicitações",
    href: "/recadastramento/solicitacoes",
    permissions: ["solicitacoes.view"],
    icon: ClipboardCheck,
    description: "Consulte e analise as solicitações de recadastro.",
  },
} satisfies Record<string, ModuleEntry>;

export const moduleGroups = {
  administracao: {
    title: "Administração",
    description:
      "Gerencie cargos, instituições e consulte os registros de auditoria do sistema.",
    href: "/administracao",
    entries: Object.values(administracaoModules),
  },
  recursos: {
    title: "Recursos compartilhados",
    description: "Gerencie veículos e pontos de embarque usados pelas linhas.",
    href: "/transportes/recursos",
    entries: Object.values(recursosModules),
  },
  recadastramento: {
    title: "Recadastramento",
    description:
      "Gerencie os períodos de recadastro e acompanhe as solicitações dos estudantes.",
    href: "/recadastramento",
    entries: Object.values(recadastramentoModules),
  },
};

export type ModuleGroup = keyof typeof moduleGroups;

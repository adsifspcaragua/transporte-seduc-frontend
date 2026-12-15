import { PerfilWorkspace } from "@/components/ui/perfil/PerfilWorkspace";

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ secao?: string }>;
}) {
  const { secao } = await searchParams;
  const section = secao === "seguranca" ? "seguranca" : "dados";
  return <PerfilWorkspace initialSection={section} key={section} />;
}

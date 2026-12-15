import { PasswordRecoveryWorkspace } from "@/components/ui/auth/PasswordRecoveryWorkspace";
import { readAuthPortal } from "@/services/navigation/account-navigation";

export default async function RecuperarSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ portal?: string | string[] }>;
}) {
  const { portal } = await searchParams;
  return <PasswordRecoveryWorkspace portal={readAuthPortal(portal)} />;
}

import { PasswordRecoveryWorkspace } from "@/components/ui/auth/PasswordRecoveryWorkspace";
import { readAuthPortal } from "@/services/navigation/account-navigation";

export default async function RedefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    email?: string | string[];
    portal?: string | string[];
  }>;
}) {
  const params = await searchParams;
  return (
    <PasswordRecoveryWorkspace
      reset
      token={typeof params.token === "string" ? params.token : ""}
      initialEmail={typeof params.email === "string" ? params.email : ""}
      portal={readAuthPortal(params.portal)}
    />
  );
}

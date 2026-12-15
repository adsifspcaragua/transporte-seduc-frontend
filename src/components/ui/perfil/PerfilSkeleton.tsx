import { UserRound } from "lucide-react";
import { Skeleton } from "@/components/loading/skeleton/Skeleton";
import { PageHeader } from "@/components/ui/layout/PageHeader";

export const perfilGridClass =
  "grid min-w-0 items-start gap-4 md:grid-cols-[13rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)] 2xl:grid-cols-[19rem_minmax(0,1fr)]";

export const perfilPanelClass =
  "min-w-0 rounded-2xl border border-border-subtle bg-surface-primary shadow-sm";

export const perfilInfoGridClass =
  "grid gap-3 sm:gap-4 @sm:grid-cols-2 @sm:[&>*:last-child]:col-span-2 @xl:grid-cols-6 @xl:[&>*]:col-span-2 @xl:[&>*:nth-child(-n+4)]:col-span-3";

export function PerfilHeader() {
  return (
    <PageHeader
      title="Meu perfil"
      description="Gerencie suas informações pessoais e configurações da conta."
      icon={<UserRound />}
    />
  );
}

export function PerfilSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <PerfilHeader />
      <output className="sr-only">Carregando perfil…</output>
      <div className={perfilGridClass} aria-hidden="true">
        <div className={`${perfilPanelClass} space-y-4 p-4`}>
          <div className="flex items-center gap-3 md:flex-col md:py-2">
            <Skeleton className="size-14 shrink-0 rounded-full md:size-20" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-28 rounded-md" />
              <Skeleton className="h-4 w-24 rounded-md md:mx-auto" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
        <div className={perfilPanelClass}>
          <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-5 sm:px-6">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-6 w-36 max-w-full rounded-md" />
              <Skeleton className="h-4 w-64 max-w-full rounded-md" />
            </div>
          </div>
          <div className="@container px-4 py-5 sm:px-6 sm:py-6">
            <div className={perfilInfoGridClass}>
              {[
                "name",
                "cpf",
                "email",
                "phone",
                "role",
                "registration",
                "birth",
              ].map((field) => (
                <Skeleton key={field} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          </div>
          <div className="border-t border-border-subtle px-4 py-4 sm:px-6">
            <Skeleton className="h-5 w-72 max-w-full rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}

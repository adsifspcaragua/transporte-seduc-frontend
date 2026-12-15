import { Skeleton, TextSkeleton } from "@/components/loading";

function RecadastroCardSkeleton() {
  return (
    <div className="min-w-0 rounded-xl border border-border-subtle bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Skeleton className="size-10 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1">
          <Skeleton className="h-5 w-32 max-w-full rounded-full" />
          <TextSkeleton className="mt-2" lines={["75%", "55%"]} />
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-16 rounded-lg" />
      </div>
    </div>
  );
}

export function RecadastroPageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="@container/recadastro min-w-0"
    >
      <div
        aria-hidden="true"
        className="mb-5 flex flex-wrap items-center justify-between gap-3"
      >
        <Skeleton className="h-8 w-52 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>

      <div className="space-y-6" aria-hidden="true">
        <RecadastroPeriodosSkeleton />

        <section className="rounded-xl border border-border-subtle bg-white p-5 shadow-sm lg:p-6">
          <div className="flex items-start gap-3">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-5 w-56 max-w-full rounded-full" />
              <Skeleton className="mt-2 h-4 w-80 max-w-full rounded-full" />
            </div>
          </div>
          <div className="mt-5 space-y-4 rounded-xl border border-border-subtle p-4">
            {["solicitacao-1", "solicitacao-2", "solicitacao-3"].map((key) => (
              <Skeleton className="h-12 w-full rounded-lg" key={key} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function RecadastroPeriodosSkeleton() {
  return (
    <section
      aria-label={"Carregando per\u00edodos"}
      aria-busy="true"
      className="@container/recadastro min-w-0 space-y-6"
    >
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <Skeleton className="h-5 w-40 rounded-full" />
            <Skeleton className="mt-2 h-3 w-28 rounded-full" />
          </div>
          <div className="flex max-w-full flex-wrap gap-2">
            <Skeleton className="h-10 w-44 rounded-lg" />
            <Skeleton className="h-10 w-28 rounded-lg" />
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-4">
          {["periodo-1", "periodo-2", "periodo-3"].map((key) => (
            <RecadastroCardSkeleton key={key} />
          ))}
        </div>
      </section>
    </section>
  );
}

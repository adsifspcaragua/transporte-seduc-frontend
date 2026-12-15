import { Button } from "@/components/buttons";

export function QueryFeedback({
  loading = false,
  error,
  onRetry,
}: {
  loading?: boolean;
  error?: string;
  onRetry: () => void;
}) {
  if (error)
    return (
      <div
        role="alert"
        className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-600/20 bg-surface-primary p-4 text-sm text-danger-600"
      >
        <p>{error}</p>
        <Button
          fullWidth={false}
          size="sm"
          variant="secondary"
          onClick={onRetry}
        >
          Tentar novamente
        </Button>
      </div>
    );
  return loading ? (
    <output className="mb-4 block text-xs text-content-muted">
      Carregando opções dos filtros…
    </output>
  ) : null;
}

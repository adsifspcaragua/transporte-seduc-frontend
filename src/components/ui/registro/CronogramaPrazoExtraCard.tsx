"use client";

import { CalendarClock, CheckCircle2, Upload } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/buttons";
import { formatRecadastroDate } from "@/components/ui/recadastro/recadastroPresentation";
import { recadastroService } from "@/services/api/modules/recadastro";
import type { SituacaoRecadastro } from "@/types/recadastro";

const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const EXTENSOES = /\.(pdf|png|jpe?g)$/i;

/**
 * Quem enviou o recadastro sem o cronograma de aulas manda o arquivo depois,
 * até o prazo extra do período. Logo depois de finalizar a sessão acaba (o
 * token é descartado), então aqui só orienta a voltar pela Área do Aluno;
 * quem entrou de novo com o CPF já envia por aqui.
 */
export function CronogramaPrazoExtraCard({
  situacao,
  onEnviado,
}: {
  situacao: SituacaoRecadastro;
  onEnviado: (situacao: SituacaoRecadastro) => void;
}) {
  const inputId = useId();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const prazo = formatRecadastroDate(situacao.cronograma.prazo_ate);

  if (enviado) {
    return (
      <output className="mt-6 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-left text-sm text-emerald-800">
        <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        Cronograma de aulas recebido. Ele segue para a análise junto com o seu
        recadastro.
      </output>
    );
  }

  if (!situacao.cronograma.pode_enviar) return null;

  async function enviar() {
    if (!arquivo || !situacao.token) return;

    if (arquivo.size > TAMANHO_MAXIMO) {
      setErro("O arquivo deve ter no máximo 5MB.");
      return;
    }

    if (!EXTENSOES.test(arquivo.name)) {
      setErro("Envie um arquivo PDF, PNG ou JPG.");
      return;
    }

    try {
      setEnviando(true);
      setErro("");
      const resposta = await recadastroService.enviarDocumento(
        situacao.solicitacao_id,
        situacao.token,
        "cronograma_aulas",
        arquivo,
      );
      setEnviado(true);
      onEnviado(resposta.data);
    } catch {
      setErro(
        "Não foi possível enviar o cronograma. Entre de novo com o seu CPF e tente outra vez.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section
      aria-labelledby={`${inputId}-titulo`}
      className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-left"
    >
      <div className="flex items-start gap-3">
        <CalendarClock
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-amber-700"
        />
        <div className="min-w-0 flex-1">
          <h2
            id={`${inputId}-titulo`}
            className="text-sm font-bold text-amber-900"
          >
            Falta o cronograma de aulas
          </h2>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            {situacao.atrasado ? (
              <>
                O prazo terminou e seu cadastro ficou inativo. Envie o
                cronograma: o transporte volta quando a responsável aprovar.{" "}
              </>
            ) : (
              <>
                Você pode enviá-lo até <strong>{prazo}</strong>.{" "}
              </>
            )}
            {situacao.token
              ? "Escolha o arquivo abaixo."
              : "Quando tiver o arquivo, entre de novo na Área do Aluno com o seu CPF."}
          </p>

          {situacao.token && (
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="sr-only" htmlFor={inputId}>
                Arquivo do cronograma de aulas
              </label>
              <input
                accept=".pdf,.png,.jpg,.jpeg"
                className="min-w-0 flex-1 text-sm text-content-secondary file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-brand-700"
                disabled={enviando}
                id={inputId}
                onChange={(event) => {
                  setArquivo(event.target.files?.[0] ?? null);
                  setErro("");
                }}
                type="file"
              />
              <Button
                disabled={!arquivo}
                fullWidth={false}
                leftIcon={<Upload className="size-4" />}
                loading={enviando}
                onClick={() => void enviar()}
                size="sm"
                variant="primary"
              >
                Enviar cronograma
              </Button>
            </div>
          )}

          {erro && (
            <p
              role="alert"
              className="mt-2 text-sm font-semibold text-danger-600"
            >
              {erro}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

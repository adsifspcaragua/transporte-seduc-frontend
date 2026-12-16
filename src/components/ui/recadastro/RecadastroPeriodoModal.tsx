"use client";

import { useState } from "react";
import {
  DateInput,
  NumberInput,
  Select,
  Textarea,
} from "@/components/form/inputs";
import { Modal } from "@/components/modal";
import { formatRecadastroDate } from "@/components/ui/recadastro/recadastroPresentation";
import type {
  PeriodoRecadastro,
  PeriodoRecadastroPayload,
} from "@/types/recadastro";

export function RecadastroPeriodoModal({
  periodo,
  onClose,
  onSave,
}: {
  periodo?: PeriodoRecadastro;
  onClose: () => void;
  onSave: (payload: PeriodoRecadastroPayload) => Promise<string | undefined>;
}) {
  const [ano, setAno] = useState(
    String(periodo?.ano ?? new Date().getFullYear()),
  );
  const [semestre, setSemestre] = useState(String(periodo?.semestre ?? 1));
  const [inicio, setInicio] = useState(periodo?.data_inicio ?? "");
  const [fim, setFim] = useState(periodo?.data_fim ?? "");
  const [observacoes, setObservacoes] = useState(periodo?.observacoes ?? "");
  const [cronogramaAte, setCronogramaAte] = useState(
    periodo?.cronograma_ate ?? "",
  );
  const [cronogramaInvalido, setCronogramaInvalido] = useState(false);
  const [inicioInvalido, setInicioInvalido] = useState(false);
  const [fimInvalido, setFimInvalido] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const anoNumero = Number(ano);
  const anoInvalido =
    !Number.isInteger(anoNumero) || anoNumero < 2000 || anoNumero > 2100;
  const erroInicio =
    !inicio || inicioInvalido ? "Informe uma data inicial válida." : undefined;
  const erroFim =
    !fim || fimInvalido
      ? "Informe uma data final válida."
      : inicio && fim < inicio
        ? "A data final deve ser igual ou posterior à inicial."
        : undefined;
  // Opcional: vazio, o cronograma vai até o fim do recadastro.
  const erroCronograma = cronogramaInvalido
    ? "Informe uma data válida ou deixe em branco."
    : cronogramaAte && fim && cronogramaAte < fim
      ? "Escolha uma data igual ou posterior ao fim do recadastro."
      : undefined;
  const cronogramaHint =
    cronogramaAte && !erroCronograma
      ? `Só quem concluir o recadastro sem o cronograma poderá enviá-lo até ${formatRecadastroDate(cronogramaAte)}.`
      : "Opcional. Em branco, o cronograma vai até o fim do recadastro, como os outros documentos.";

  async function save() {
    if (saving) return;

    setSubmitted(true);
    setError(undefined);
    if (
      anoInvalido ||
      erroInicio ||
      erroFim ||
      erroCronograma ||
      (semestre !== "1" && semestre !== "2")
    )
      return;

    setSaving(true);
    try {
      setError(
        await onSave({
          ano: anoNumero,
          semestre: semestre === "1" ? 1 : 2,
          data_inicio: inicio,
          data_fim: fim,
          cronograma_ate: cronogramaAte || null,
          observacoes: observacoes || null,
        }),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      cancelLabel="Cancelar"
      centered
      className="max-w-[41.25rem]"
      description={
        periodo
          ? "Atualize os dados do período de recadastramento."
          : "Cadastre um novo período de recadastramento."
      }
      onClose={() => {
        if (!saving) onClose();
      }}
      onSave={() => void save()}
      open
      saveLabel={periodo ? "Salvar alterações" : "Criar período"}
      saveLoading={saving}
      title={periodo ? "Editar período de recadastro" : "Novo período"}
    >
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-danger-600/10 p-3 text-sm text-danger-600"
        >
          {error}
        </p>
      )}
      <form
        autoComplete="off"
        className="space-y-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex w-[17.125rem] max-w-full flex-wrap items-start gap-3">
            <NumberInput
              compact
              containerClassName="w-28 max-w-full"
              disabled={saving}
              error={
                submitted && anoInvalido
                  ? "Informe um ano entre 2000 e 2100."
                  : undefined
              }
              integer
              label="Ano"
              max={2100}
              min={2000}
              name="ano"
              onChange={(event) => setAno(event.target.value)}
              required
              value={ano}
            />
            <Select
              containerClassName="w-[9.375rem] max-w-full"
              disabled={saving}
              label="Semestre"
              name="semestre"
              onChange={(event) => setSemestre(event.target.value)}
              options={[
                { label: "1º semestre", value: "1" },
                { label: "2º semestre", value: "2" },
              ]}
              required
              value={semestre}
            />
          </div>
          <div className="flex w-[20.75rem] max-w-full flex-wrap items-start gap-3">
            <DateInput
              disabled={saving}
              error={submitted ? erroInicio : undefined}
              label="Data de início"
              name="data_inicio"
              onChange={(event) => setInicio(event.target.value)}
              onInvalidDateChange={setInicioInvalido}
              required
              value={inicio}
              variant="white"
            />
            <DateInput
              calendarAlign="right"
              disabled={saving}
              error={submitted ? erroFim : undefined}
              label="Data de fim"
              name="data_fim"
              onChange={(event) => setFim(event.target.value)}
              onInvalidDateChange={setFimInvalido}
              required
              value={fim}
              variant="white"
            />
          </div>
        </div>
        <div className="w-full max-w-[26rem]">
          <DateInput
            disabled={saving}
            error={submitted ? erroCronograma : undefined}
            hint={cronogramaHint}
            label="Cronograma de aulas até"
            name="cronograma_ate"
            onChange={(event) => setCronogramaAte(event.target.value)}
            onInvalidDateChange={setCronogramaInvalido}
            value={cronogramaAte}
            variant="white"
          />
        </div>
        <Textarea
          className="min-h-20"
          disabled={saving}
          label="Observações"
          maxLength={255}
          name="observacoes"
          onChange={(event) => setObservacoes(event.target.value)}
          rows={2}
          value={observacoes}
        />
      </form>
    </Modal>
  );
}

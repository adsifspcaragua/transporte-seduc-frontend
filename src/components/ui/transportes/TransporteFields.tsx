"use client";

import {
  Checkbox,
  DateInput,
  Input,
  NumberInput,
  Select,
  Textarea,
  TimeInput,
} from "@/components/form/inputs";
import { useAuthz } from "@/hooks/use-authz";
import { TransporteEstudanteField } from "./TransporteEstudanteField";
import {
  TransporteLinhaField,
  TransporteLinhasField,
  TransporteReferenceField,
  TransporteResponsavelField,
  TransporteViagemField,
} from "./TransporteReferenceField";
import type { TransporteField } from "./transporteConfig";
import type { TransporteFormValues } from "./transportePresentation";
import { weekDays } from "./transportePresentation";

type Props = {
  children?: React.ReactNode;
  fields: TransporteField[];
  values: TransporteFormValues;
  errors?: Record<string, string>;
  disabled?: boolean;
  resetKey?: number;
  onChange: (key: string, value: string) => void;
};

export function TransporteFields({
  children,
  fields,
  values,
  errors = {},
  disabled,
  resetKey,
  onChange,
}: Props) {
  const { can } = useAuthz();
  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-5">
      {fields.map((field) => {
        const reactKey = `${resetKey ?? 0}:${field.key}`;
        const props = {
          label: field.label,
          name: field.key,
          value: values[field.key] ?? "",
          required: field.required,
          disabled,
          error: errors[field.key],
          hint: field.hint,
          onChange: (
            event: React.ChangeEvent<
              HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
            >,
          ) => onChange(field.key, event.target.value),
        };
        if (field.type === "boolean")
          return (
            <Checkbox
              key={reactKey}
              label={field.label}
              disabled={disabled}
              checked={values[field.key] === "true"}
              onChange={(event) =>
                onChange(field.key, String(event.target.checked))
              }
              error={errors[field.key]}
            />
          );
        if (field.type === "days") {
          const selected = values[field.key]?.split(",").filter(Boolean) ?? [];
          return (
            <fieldset
              className="min-w-0 basis-full"
              key={reactKey}
              disabled={disabled}
            >
              <legend className="mb-3 text-sm font-medium">
                {field.label}
              </legend>
              <div className="flex flex-wrap gap-4">
                {weekDays.map((day, index) => (
                  <Checkbox
                    key={day}
                    label={day}
                    checked={selected.includes(String(index))}
                    onChange={(event) =>
                      onChange(
                        field.key,
                        (event.target.checked
                          ? [...selected, String(index)]
                          : selected.filter((item) => item !== String(index))
                        )
                          .sort()
                          .join(","),
                      )
                    }
                  />
                ))}
              </div>
              {errors[field.key] && (
                <p className="mt-2 text-sm text-danger-600">
                  {errors[field.key]}
                </p>
              )}
            </fieldset>
          );
        }
        if (field.options)
          return (
            <Select
              {...props}
              key={reactKey}
              containerClassName={
                field.key === "ativo" || field.key === "sentido"
                  ? "max-w-28"
                  : field.key === "tipo"
                    ? "max-w-36"
                    : "max-w-44"
              }
              placeholder="Selecione"
              options={field.options.map((option) => ({
                value: option,
                label:
                  field.key === "ativo"
                    ? option === "1"
                      ? "Ativo"
                      : "Inativo"
                    : option,
              }))}
            />
          );
        if (field.key === "estudante_id")
          return can("estudantes.view") ? (
            <TransporteEstudanteField {...props} field={field} key={reactKey} />
          ) : (
            <Input
              {...props}
              key={reactKey}
              label="Estudante"
              disabled
              containerClassName="max-w-sm"
              value=""
              hint="Seu perfil não permite consultar o cadastro de estudantes."
            />
          );
        if (field.key === "linhas_ids")
          return can("linhas.view") ? (
            <TransporteLinhasField {...props} field={field} key={reactKey} />
          ) : (
            <Input
              {...props}
              key={reactKey}
              label="Linhas vinculadas"
              disabled
              containerClassName="max-w-sm"
              value=""
              hint="Seu perfil não permite consultar as linhas."
            />
          );
        if (field.key === "user_id" && can("users.view"))
          return (
            <TransporteResponsavelField
              {...props}
              field={field}
              key={reactKey}
            />
          );
        if (field.key === "linha_id" && can("linhas.view"))
          return (
            <TransporteLinhaField {...props} field={field} key={reactKey} />
          );
        if (field.key === "veiculo_id" && can("veiculos.view"))
          return (
            <TransporteReferenceField
              {...props}
              field={field}
              resource="veiculos"
              key={reactKey}
            />
          );
        if (field.key === "ponto_id" && can("geocercas.view"))
          return (
            <TransporteReferenceField
              {...props}
              field={field}
              resource="pontos"
              key={reactKey}
            />
          );
        if (field.key === "viagem_id" && can("viagens.view"))
          return (
            <TransporteViagemField {...props} field={field} key={reactKey} />
          );
        if (
          [
            "linha_id",
            "veiculo_id",
            "ponto_id",
            "viagem_id",
            "user_id",
          ].includes(field.key)
        )
          return (
            <Input
              {...props}
              key={reactKey}
              disabled
              containerClassName="max-w-sm"
              value=""
              hint="Seu perfil não permite consultar este cadastro."
            />
          );
        if (field.type === "number")
          return (
            <NumberInput
              {...props}
              key={reactKey}
              containerClassName={
                field.step && field.step < 1 ? "max-w-56" : "max-w-44"
              }
              min={field.min}
              max={field.max}
              step={field.step ?? 1}
            />
          );
        if (field.type === "date")
          return <DateInput {...props} key={reactKey} />;
        if (field.type === "time")
          return <TimeInput {...props} key={reactKey} />;
        if (field.type === "textarea")
          return (
            <Textarea
              {...props}
              key={reactKey}
              minLength={field.minLength}
              maxLength={field.maxLength}
              containerClassName="basis-full"
            />
          );
        return (
          <Input
            {...props}
            key={reactKey}
            containerClassName={
              field.key === "placa"
                ? "max-w-36"
                : field.type === "datetime-local"
                  ? "max-w-64"
                  : field.key === "codigo" || field.key === "acao"
                    ? "max-w-56"
                    : "max-w-md flex-[1_1_18rem]"
            }
            minLength={field.minLength}
            maxLength={field.maxLength}
            type={field.type === "datetime-local" ? field.type : "text"}
          />
        );
      })}
      {children}
    </div>
  );
}

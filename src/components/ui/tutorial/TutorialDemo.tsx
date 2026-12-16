import { Check, LockKeyhole, Smartphone } from "lucide-react";
import type { CSSProperties } from "react";
import s from "./tutorial.module.css";

export type DemoTutorial =
  | "qr"
  | "gps"
  | "celular"
  | "calendario"
  | "dias"
  | "fluxo"
  | "grade"
  | "prazo"
  | "fila";

const ordem = (i: number) => ({ "--i": i }) as CSSProperties;

// Um mês curto: presença, falta, dia que não usa e um feriado.
const DIAS_DEMO = [
  "#10b981",
  "#e2e8f0",
  "#10b981",
  "#e2e8f0",
  "#e2e8f0",
  "#cbd5e1",
  "#cbd5e1",
  "#10b981",
  "#e2e8f0",
  "#fcd34d",
  "#e2e8f0",
  "#e2e8f0",
  "#cbd5e1",
  "#cbd5e1",
  "#dc2626",
  "#e2e8f0",
  "#10b981",
  "#e2e8f0",
  "#e2e8f0",
  "#cbd5e1",
  "#cbd5e1",
];
const SIGLAS: Record<string, string> = {
  "#10b981": "P",
  "#dc2626": "F",
};

/** Ilustração animada do passo: decorativa, o texto do cartão explica tudo. */
export function TutorialDemo({ demo }: { demo: DemoTutorial }) {
  return (
    <div aria-hidden="true" className={s.demo}>
      {demo === "qr" && (
        <>
          <div className={s.qrCelular}>
            <div className={s.qrCodigo} />
            <div className={s.qrLinha} />
          </div>
          <span className={s.selo} style={{ translate: "34px -30px" }}>
            <Check className="size-4" />
          </span>
        </>
      )}

      {demo === "gps" && (
        <>
          <div className={s.gpsRaio} />
          <div className={s.gpsPino} />
          <span className="absolute bottom-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-700">
            Dentro do ponto de embarque
          </span>
        </>
      )}

      {demo === "celular" && (
        <>
          <Smartphone className="size-16 text-brand-700" strokeWidth={1.5} />
          <span className={`${s.cadeado} absolute`}>
            <LockKeyhole className="size-6 text-slate-500" />
          </span>
          <span className={s.selo}>
            <Check className="size-4" />
          </span>
        </>
      )}

      {(demo === "calendario" || demo === "grade") && (
        <div className={s.miniCalendario}>
          {DIAS_DEMO.map((cor, i) => (
            <span
              className={s.miniDia}
              // biome-ignore lint/suspicious/noArrayIndexKey: ilustração fixa, a ordem não muda.
              key={i}
              style={{ ...ordem(i), background: cor }}
            >
              {SIGLAS[cor] ?? ""}
            </span>
          ))}
        </div>
      )}

      {demo === "dias" && (
        <div className={s.semana}>
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((dia) => (
            <span
              className={`${s.semanaDia} ${dia === "Seg" || dia === "Qua" ? s.semanaEscolhido : ""}`}
              key={dia}
            >
              {dia}
            </span>
          ))}
        </div>
      )}

      {demo === "fluxo" && (
        <div className={s.fluxo}>
          <span className={s.fluxoEtapa} style={ordem(0)}>
            QR da van
          </span>
          <span className={s.fluxoSeta}>→</span>
          <span className={s.fluxoEtapa} style={ordem(1)}>
            GPS no ponto
          </span>
          <span className={s.fluxoSeta}>→</span>
          <span className={s.fluxoEtapa} style={ordem(2)}>
            Diário
          </span>
        </div>
      )}

      {demo === "prazo" && (
        <div className={s.prazo}>
          <div className={s.prazoBarra}>
            <span className={s.prazoRecadastro} />
            <span className={s.prazoExtra} />
          </div>
          <div className={s.prazoLegenda}>
            <span>Recadastro</span>
            <span className="text-amber-700">até a data do cronograma</span>
          </div>
        </div>
      )}

      {demo === "fila" && (
        <div className={s.fila}>
          {["Inscrita em 02/02", "Inscrito em 05/02", "Inscrita em 09/02"].map(
            (texto, i) => (
              <span className={s.filaItem} key={texto} style={ordem(i)}>
                <b>{i + 1}</b>
                {texto}
              </span>
            ),
          )}
        </div>
      )}
    </div>
  );
}

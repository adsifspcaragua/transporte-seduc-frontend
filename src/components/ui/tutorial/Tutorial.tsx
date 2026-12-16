"use client";

import { X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/buttons";
import { cn } from "@/utils/cn";
import { type DemoTutorial, TutorialDemo } from "./TutorialDemo";
import s from "./tutorial.module.css";
import {
  type Caixa,
  destaqueVisivel,
  posicionarCartao,
  recorteDoBloqueio,
} from "./tutorialPosition";

export type PassoTutorial = {
  /** Valor do `data-tutorial` do elemento a acender; sem alvo, o cartão fica no centro. */
  alvo?: string;
  /** Página onde o alvo está: o tutorial navega até ela. */
  rota?: string;
  titulo: string;
  texto: ReactNode;
  demo?: DemoTutorial;
  /** Destaca um controle que a pessoa pode apertar durante o passo. */
  pulsar?: boolean;
  /** Some do roteiro para quem não tem nenhuma destas permissões. */
  permissoes?: string[];
};

export type RoteiroTutorial = {
  chave: string;
  nome: string;
  detalhe: string;
  passos: PassoTutorial[];
};

const ESPERA_DO_ALVO_MS = 8000;

// O espaço fica fora da palavra: dentro de um inline-block ele some.
function palavras(titulo: string) {
  return titulo.split(" ").map((palavra, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a mesma palavra pode repetir no título.
    <Fragment key={`${palavra}-${i}`}>
      {i > 0 && " "}
      <span className={s.palavra} style={{ "--i": i } as CSSProperties}>
        {palavra}
      </span>
    </Fragment>
  ));
}

/**
 * Tutorial guiado: um destaque anda de controle em controle, inclusive entre
 * páginas, e um cartão diz para que cada um serve. O controle destacado
 * continua clicável. Setas do teclado andam entre os passos e Esc sai.
 */
export function Tutorial({
  roteiros,
  onFechar,
}: {
  roteiros: RoteiroTutorial[];
  onFechar: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;
  const [roteiro, setRoteiro] = useState<RoteiroTutorial | null>(
    roteiros.length === 1 ? roteiros[0] : null,
  );
  const [indice, setIndice] = useState(0);
  const [destaque, setDestaque] = useState<Caixa | null>(null);
  const [posicao, setPosicao] = useState({ top: 0, left: 0 });
  const [seguindo, setSeguindo] = useState(true);
  const cartaoRef = useRef<HTMLElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const alvoRef = useRef<Element | null>(null);
  // A rolagem que o próprio tutorial faz não corta o deslizar do destaque.
  const rolandoRef = useRef(false);
  const origemRef = useRef<Element | null>(null);
  const observadorRef = useRef<ResizeObserver | null>(null);

  const passo = roteiro?.passos[indice];
  const total = roteiro?.passos.length ?? 0;
  const ultimo = roteiro !== null && indice === total - 1;

  const medir = useCallback(() => {
    const tela = { width: window.innerWidth, height: window.innerHeight };
    const alvo = alvoRef.current;
    let caixa: Caixa | null = null;

    if (alvo?.isConnected) {
      const r = alvo.getBoundingClientRect();
      const visivel = destaqueVisivel(
        { top: r.top, left: r.left, width: r.width, height: r.height },
        tela,
      );
      if (visivel.width > 0 && visivel.height > 0) caixa = visivel;
    }

    const cartao = cartaoRef.current;
    setDestaque(caixa);
    setPosicao(
      posicionarCartao(
        caixa,
        {
          width: cartao?.offsetWidth ?? 400,
          height: cartao?.offsetHeight ?? 280,
        },
        tela,
      ),
    );
  }, []);

  const fechar = useCallback(() => {
    onFechar();
    if (origemRef.current instanceof HTMLElement) origemRef.current.focus();
  }, [onFechar]);

  const proximo = useCallback(() => {
    if (!roteiro) return;
    if (indice < roteiro.passos.length - 1) setIndice(indice + 1);
    else fechar();
  }, [roteiro, indice, fechar]);

  const anterior = useCallback(() => {
    if (indice > 0) setIndice(indice - 1);
  }, [indice]);

  const escolher = useCallback((escolhido: RoteiroTutorial | null) => {
    setRoteiro(escolhido);
    setIndice(0);
  }, []);

  // Abrir: guarda quem tinha o foco, para devolver ao fechar. No celular a
  // página ganha folga no fim, para o último bloco subir acima do cartão.
  useEffect(() => {
    origemRef.current = document.activeElement;
    observadorRef.current = new ResizeObserver(() => medir());
    if (cartaoRef.current) observadorRef.current.observe(cartaoRef.current);
    const folgaAnterior = document.body.style.paddingBottom;
    if (window.innerWidth < 640) document.body.style.paddingBottom = "70vh";
    // A primeira posição aparece no lugar; daí em diante o destaque desliza.
    const pronto = window.setTimeout(() => setSeguindo(false), 60);

    return () => {
      window.clearTimeout(pronto);
      observadorRef.current?.disconnect();
      document.body.style.paddingBottom = folgaAnterior;
    };
  }, [medir]);

  // Trocar de passo: vai até a página do alvo, se for outra.
  useEffect(() => {
    if (passo?.rota && pathnameRef.current !== passo.rota) {
      router.push(passo.rota);
    }
  }, [passo, router]);

  // Procura o alvo (a página pode estar carregando) e o traz para a tela.
  // Enquanto isso o destaque anterior fica onde está, para deslizar até o novo.
  useEffect(() => {
    const largar = () => {
      if (alvoRef.current) observadorRef.current?.unobserve(alvoRef.current);
      alvoRef.current = null;
      medir();
    };

    if (!passo?.alvo || (passo.rota && pathname !== passo.rota)) {
      largar();
      return;
    }

    const seletor = `[data-tutorial="${passo.alvo}"]`;
    const inicio = performance.now();
    let espera = 0;

    const procurar = () => {
      // O mesmo alvo pode existir duas vezes (o menu do computador e o do
      // celular): vale o que está na tela.
      const alvo = Array.from(document.querySelectorAll(seletor)).find(
        (elemento) => elemento.getClientRects().length > 0,
      );

      if (alvo) {
        if (alvoRef.current && alvoRef.current !== alvo) {
          observadorRef.current?.unobserve(alvoRef.current);
        }
        alvoRef.current = alvo;
        observadorRef.current?.observe(alvo);
        const r = alvo.getBoundingClientRect();
        // No celular o cartão ocupa o rodapé: o alvo sobe para o alto da tela.
        const celular = window.innerWidth < 640;
        const livreEmbaixo = celular
          ? window.innerHeight - (cartaoRef.current?.offsetHeight ?? 320) - 28
          : window.innerHeight - 24;

        if (r.top < 80 || r.bottom > livreEmbaixo) {
          rolandoRef.current = true;
          window.setTimeout(() => {
            rolandoRef.current = false;
          }, 150);
          (alvo as HTMLElement).style.scrollMarginTop = "88px";
          (alvo as HTMLElement).style.scrollMarginBottom = "24px";
          alvo.scrollIntoView({
            block:
              celular || r.height > window.innerHeight * 0.55
                ? "start"
                : "center",
          });
        }

        medir();
        return;
      }

      if (performance.now() - inicio < ESPERA_DO_ALVO_MS) {
        espera = window.setTimeout(procurar, 120);
      } else {
        // Não apareceu (lista vazia, sem permissão): o cartão explica sozinho.
        largar();
      }
    };

    espera = window.setTimeout(procurar, 80);

    return () => window.clearTimeout(espera);
  }, [passo, pathname, medir]);

  // O destaque acompanha a rolagem e o tamanho da janela.
  useEffect(() => {
    let quadro = 0;
    let parado = 0;
    const agendar = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(medir);
      if (rolandoRef.current) return;
      setSeguindo(true);
      window.clearTimeout(parado);
      parado = window.setTimeout(() => setSeguindo(false), 160);
    };

    window.addEventListener("resize", agendar);
    window.addEventListener("scroll", agendar, true);

    return () => {
      cancelAnimationFrame(quadro);
      window.clearTimeout(parado);
      window.removeEventListener("resize", agendar);
      window.removeEventListener("scroll", agendar, true);
    };
  }, [medir]);

  // Cada passo novo: mede o cartão já com o texto novo e leva o foco ao título.
  // biome-ignore lint/correctness/useExhaustiveDependencies: roda a cada passo ou roteiro.
  useLayoutEffect(() => {
    medir();
    tituloRef.current?.focus({ preventScroll: true });
  }, [roteiro, indice, medir]);

  // Teclado: setas, Esc e o Tab preso dentro do cartão.
  useEffect(() => {
    const aoTeclar = (event: KeyboardEvent) => {
      const campo = (event.target as HTMLElement | null)?.closest(
        "input, textarea, select",
      );

      if (event.key === "Escape") {
        event.preventDefault();
        fechar();
      } else if (event.key === "ArrowRight" && roteiro && !campo) {
        event.preventDefault();
        proximo();
      } else if (event.key === "ArrowLeft" && roteiro && !campo) {
        event.preventDefault();
        anterior();
      } else if (event.key === "Tab" && cartaoRef.current) {
        const focaveis = Array.from(
          cartaoRef.current.querySelectorAll<HTMLElement>(
            "button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])",
          ),
        );
        if (focaveis.length === 0) return;
        const primeiro = focaveis[0];
        const fim = focaveis[focaveis.length - 1];
        const dentro = cartaoRef.current.contains(document.activeElement);

        if (
          event.shiftKey &&
          (document.activeElement === primeiro || !dentro)
        ) {
          event.preventDefault();
          fim.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === fim || !dentro)
        ) {
          event.preventDefault();
          primeiro.focus();
        }
      }
    };

    document.addEventListener("keydown", aoTeclar, true);

    return () => document.removeEventListener("keydown", aoTeclar, true);
  }, [roteiro, proximo, anterior, fechar]);

  const titulo = passo?.titulo ?? "O que você quer ver?";

  return createPortal(
    <div className={cn(s.raiz, seguindo && s.seguindo)}>
      <div
        aria-hidden="true"
        className={s.bloqueio}
        style={{ clipPath: recorteDoBloqueio(destaque) }}
      />
      <div
        aria-hidden="true"
        className={cn(
          s.foco,
          !destaque && s.semAlvo,
          passo?.pulsar && s.pulsar,
        )}
        style={
          destaque
            ? {
                transform: `translate(${destaque.left}px, ${destaque.top}px)`,
                width: destaque.width,
                height: destaque.height,
              }
            : {
                transform: `translate(${window.innerWidth / 2}px, ${window.innerHeight / 2}px)`,
                width: 0,
                height: 0,
              }
        }
      />
      <section
        aria-labelledby="tutorial-titulo"
        aria-modal="true"
        className={cn(
          s.cartao,
          "rounded-2xl bg-white p-5 text-content-primary shadow-2xl ring-1 ring-black/5",
        )}
        ref={cartaoRef}
        role="dialog"
        style={{ transform: `translate(${posicao.left}px, ${posicao.top}px)` }}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
            {roteiro
              ? `${roteiro.nome} · ${indice + 1} de ${total}`
              : "Tutorial"}
          </p>
          <button
            aria-label="Fechar o tutorial"
            className="inline-flex size-8 items-center justify-center rounded-md text-content-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand-600"
            onClick={fechar}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        {roteiro && (
          <div aria-hidden="true" className="mt-3 flex gap-1">
            {roteiro.passos.map((item, i) => (
              <span
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors duration-300",
                  i <= indice ? "bg-brand-600" : "bg-slate-200",
                )}
                key={item.titulo}
              />
            ))}
          </div>
        )}

        <div
          className={s.conteudo}
          key={`${roteiro?.chave ?? "inicio"}-${indice}`}
        >
          <h2
            className="mt-3 text-lg font-bold leading-snug text-brand-700 outline-none"
            id="tutorial-titulo"
            ref={tituloRef}
            tabIndex={-1}
          >
            {palavras(titulo)}
          </h2>

          {passo?.demo && <TutorialDemo demo={passo.demo} />}

          <div className="mt-2 space-y-2 text-sm leading-6 text-content-secondary">
            {passo ? (
              passo.texto
            ) : (
              <p>
                Escolha um roteiro. As setas do teclado andam entre os passos e
                Esc sai.
              </p>
            )}
          </div>

          {!roteiro && (
            <div className="mt-4 grid gap-2">
              {roteiros.map((item) => (
                <button
                  className="rounded-xl border border-border-default px-4 py-3 text-left transition-colors hover:border-brand-600 hover:bg-brand-050/40 focus-visible:outline-2 focus-visible:outline-brand-600"
                  key={item.chave}
                  onClick={() => escolher(item)}
                  type="button"
                >
                  <span className="block font-semibold text-brand-700">
                    {item.nome}
                  </span>
                  <span className="block text-xs text-content-muted">
                    {item.detalhe} · {item.passos.length} passos
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {roteiro && (
          <div className="mt-5 flex items-center justify-between gap-2">
            {ultimo && roteiros.length > 1 ? (
              <Button
                fullWidth={false}
                onClick={() => escolher(null)}
                size="sm"
                variant="ghost"
              >
                Ver outro roteiro
              </Button>
            ) : (
              <Button
                disabled={indice === 0}
                fullWidth={false}
                onClick={anterior}
                size="sm"
                variant="ghost"
              >
                Voltar
              </Button>
            )}
            <Button fullWidth={false} onClick={proximo} size="sm">
              {ultimo ? "Concluir" : "Próximo"}
            </Button>
          </div>
        )}
      </section>
    </div>,
    document.body,
  );
}

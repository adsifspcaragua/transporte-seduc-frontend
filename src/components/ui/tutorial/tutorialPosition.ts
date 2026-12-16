export type Caixa = {
  top: number;
  left: number;
  width: number;
  height: number;
};
export type Tela = { width: number; height: number };

const MARGEM = 16; // do cartão até a borda da janela
const VAO = 12; // do destaque até o cartão
export const FOLGA = 8; // do controle até a borda do destaque

const limitar = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(n, Math.max(min, max)));

/**
 * Recorta o destaque à parte visível da tela: um painel mais alto que a janela
 * acenderia a página inteira e não deixaria lugar para o cartão.
 */
export function destaqueVisivel(alvo: Caixa, tela: Tela): Caixa {
  const top = Math.max(alvo.top - FOLGA, 4);
  const left = Math.max(alvo.left - FOLGA, 4);
  const bottom = Math.min(alvo.top + alvo.height + FOLGA, tela.height - 4);
  const right = Math.min(alvo.left + alvo.width + FOLGA, tela.width - 4);

  return {
    top,
    left,
    width: Math.max(right - left, 0),
    height: Math.max(bottom - top, 0),
  };
}

/**
 * Onde o cartão fica: embaixo do destaque, senão em cima, senão ao lado. No
 * celular ele encosta no rodapé, ou no alto quando o destaque está embaixo.
 * Sem lugar livre, cobre o canto de baixo, por cima do destaque, que o texto
 * do cartão já explica.
 */
export function posicionarCartao(
  destaque: Caixa | null,
  cartao: { width: number; height: number },
  tela: Tela,
): { top: number; left: number } {
  const centro = {
    top: Math.max((tela.height - cartao.height) / 2, MARGEM),
    left: Math.max((tela.width - cartao.width) / 2, MARGEM),
  };
  const rodape = {
    top: Math.max(tela.height - cartao.height - MARGEM, MARGEM),
    left: limitar((tela.width - cartao.width) / 2, MARGEM, tela.width),
  };

  if (!destaque) return centro;
  if (tela.width < 640) {
    const cabeEmbaixo = destaque.top + destaque.height + VAO <= rodape.top;
    const cabeEmCima = destaque.top - VAO >= MARGEM + cartao.height;

    return !cabeEmbaixo && cabeEmCima ? { ...rodape, top: MARGEM } : rodape;
  }

  const alinhadoNaHorizontal = limitar(
    destaque.left,
    MARGEM,
    tela.width - cartao.width - MARGEM,
  );
  const alinhadoNaVertical = limitar(
    destaque.top,
    MARGEM,
    tela.height - cartao.height - MARGEM,
  );
  const baixo = destaque.top + destaque.height + VAO;
  const cima = destaque.top - VAO - cartao.height;
  const direita = destaque.left + destaque.width + VAO;
  const esquerda = destaque.left - VAO - cartao.width;

  if (baixo + cartao.height <= tela.height - MARGEM) {
    return { top: baixo, left: alinhadoNaHorizontal };
  }
  if (cima >= MARGEM) return { top: cima, left: alinhadoNaHorizontal };
  if (direita + cartao.width <= tela.width - MARGEM) {
    return { top: alinhadoNaVertical, left: direita };
  }
  if (esquerda >= MARGEM) return { top: alinhadoNaVertical, left: esquerda };

  return {
    top: rodape.top,
    left: Math.max(tela.width - cartao.width - MARGEM, MARGEM),
  };
}

/**
 * Recorte do bloqueio: cobre a tela toda menos o destaque, que continua
 * clicável (dá para apertar o botão explicado no meio do tutorial).
 */
export function recorteDoBloqueio(destaque: Caixa | null) {
  if (!destaque) return undefined;

  const x1 = destaque.left;
  const y1 = destaque.top;
  const x2 = destaque.left + destaque.width;
  const y2 = destaque.top + destaque.height;

  return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x1}px ${y1}px, ${x1}px ${y2}px, ${x2}px ${y2}px, ${x2}px ${y1}px, ${x1}px ${y1}px)`;
}

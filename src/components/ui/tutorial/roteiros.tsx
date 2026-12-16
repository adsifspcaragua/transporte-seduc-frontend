import type { RoteiroTutorial } from "./Tutorial";

const Sigla = ({ cor, children }: { cor: string; children: string }) => (
  <span
    className={`inline-flex size-5 items-center justify-center rounded text-[0.65rem] font-bold text-white ${cor}`}
  >
    {children}
  </span>
);

/** Roteiros da responsável pelo transporte (portal administrativo). */
export const ROTEIROS_GESTAO: RoteiroTutorial[] = [
  {
    chave: "presencas",
    nome: "Presenças e diário",
    detalhe: "Como a presença chega e onde acompanhar",
    passos: [
      {
        titulo: "Como a presença funciona",
        demo: "fluxo",
        texto: (
          <p>
            Na van, o estudante lê o QR code com o celular autorizado. O sistema
            confere o horário da viagem e se ele está no ponto de embarque. Tudo
            isso cai no <strong>diário de classe</strong>.
          </p>
        ),
      },
      {
        rota: "/embarques",
        alvo: "embarques-nav",
        permissoes: ["presencas.view"],
        titulo: "Embarques e presenças",
        texto: (
          <p>
            As quatro partes do dia a dia ficam aqui: a visão geral, o diário,
            as ocorrências e os celulares autorizados.
          </p>
        ),
      },
      {
        rota: "/embarques",
        alvo: "indicadores",
        permissoes: ["presencas.view"],
        titulo: "Visão geral",
        texto: (
          <p>
            Presenças por linha e por dia, as leituras recusadas e o motivo, e a
            qualidade do GPS. Serve para ver se algo está travando os embarques.
          </p>
        ),
      },
      {
        rota: "/embarques/presencas",
        alvo: "diario-filtros",
        permissoes: ["presencas.view"],
        titulo: "Escolha a linha e o mês",
        texto: (
          <p>
            O diário abre no mês atual. As setas voltam para os meses
            anteriores.
          </p>
        ),
      },
      {
        rota: "/embarques/presencas",
        alvo: "diario-grade",
        permissoes: ["presencas.view"],
        demo: "grade",
        titulo: "O diário de classe",
        texto: (
          <>
            <p>
              Cada linha é um estudante e cada coluna, um dia do mês.{" "}
              <Sigla cor="bg-emerald-500">P</Sigla> presente,{" "}
              <Sigla cor="bg-danger-600">F</Sigla> falta e{" "}
              <Sigla cor="bg-sky-500">J</Sigla> falta justificada.
            </p>
            <p>
              O pontinho cinza é dia em que o estudante não usa o ônibus: ali
              nunca conta falta. No fim da linha ficam os totais dele.
            </p>
          </>
        ),
      },
      {
        rota: "/embarques/presencas",
        alvo: "diario-legenda",
        permissoes: ["presencas.view"],
        titulo: "Feriado não vira falta",
        texto: (
          <p>
            A coluna amarela é feriado ou dia sem operação, e ninguém leva
            falta. Dia em que a linha não teve viagem também não conta.
          </p>
        ),
      },
      {
        rota: "/embarques/presencas",
        alvo: "painel-presencas",
        permissoes: ["presencas.view"],
        titulo: "Presença manual",
        texto: (
          <p>
            Se o celular do estudante falhar, lance a presença em{" "}
            <strong>Presença manual</strong>, com a justificativa. Ela vale no
            diário como as outras. A lista abaixo mostra cada embarque
            registrado.
          </p>
        ),
      },
      {
        rota: "/embarques/ocorrencias",
        alvo: "painel-tentativas",
        permissoes: ["presencas.view"],
        titulo: "Leituras recusadas e revisões",
        texto: (
          <p>
            Quando a leitura é recusada (fora do horário, longe do ponto), o
            estudante pode pedir revisão. Você aprova ou recusa aqui, com um
            parecer. Aprovada, ela vira presença.
          </p>
        ),
      },
      {
        rota: "/embarques/dispositivos",
        alvo: "painel-solicitacoes",
        permissoes: ["dispositivos.view"],
        demo: "celular",
        titulo: "Celulares autorizados",
        texto: (
          <p>
            Cada estudante registra presença de um celular só. Ele pede a
            autorização no portal e você aprova aqui. Trocou de celular? Revogue
            o antigo e aprove o novo.
          </p>
        ),
      },
      {
        rota: "/transportes/calendario",
        alvo: "painel-dias",
        permissoes: ["viagens.view"],
        titulo: "Cadastre os feriados",
        texto: (
          <p>
            Em <strong>Dias sem operação</strong>, cadastre feriados, recessos e
            paradas. O diário pinta o dia de amarelo e ninguém leva falta.
          </p>
        ),
      },
      {
        titulo: "Pronto",
        texto: (
          <p>
            Se esquecer de algo, o tutorial fica sempre no botão{" "}
            <strong>Tutorial</strong>, no alto da tela.
          </p>
        ),
      },
    ],
  },
  {
    chave: "recadastro",
    nome: "Recadastro e lista de espera",
    detalhe: "Prazo do cronograma, fila pública e linhas",
    passos: [
      {
        rota: "/recadastramento/periodos",
        alvo: "recadastro-periodos",
        permissoes: ["periodos.view"],
        titulo: "Períodos de recadastro",
        texto: (
          <p>
            Crie o período do semestre e abra quando for a hora. Só um fica
            aberto por vez. Ao fechar, quem não concluiu o recadastro fica
            inativo até enviar atrasado e você aprovar.
          </p>
        ),
      },
      {
        rota: "/recadastramento/periodos",
        alvo: "recadastro-periodos",
        permissoes: ["periodos.view"],
        demo: "prazo",
        titulo: "Prazo extra do cronograma",
        texto: (
          <p>
            No período, escolha em <strong>Cronograma de aulas até</strong> a
            data final para o estudante que ainda não tem o cronograma enviá-lo.
            Vale só para esse documento e só para quem não enviou. Em branco,
            ele vai até o fim do recadastro.
          </p>
        ),
      },
      {
        rota: "/recadastramento/solicitacoes",
        alvo: "recadastro-solicitacoes",
        permissoes: ["solicitacoes.view"],
        titulo: "Quem ainda deve o cronograma",
        texto: (
          <p>
            Na lista, <strong>Cronograma pendente</strong> mostra até quando o
            estudante pode enviar. Quando ele envia, o arquivo aparece na
            solicitação.
          </p>
        ),
      },
      {
        alvo: "menu-classificacao",
        permissoes: ["inscricoes.view"],
        demo: "fila",
        titulo: "Lista de espera pública",
        texto: (
          <p>
            A fila da lista de espera é pública, pela ordem de inscrição. É a
            mesma tela que os estudantes abrem pelo botão da tela inicial.
          </p>
        ),
      },
      {
        alvo: "menu-estudantes",
        permissoes: ["estudantes.view"],
        titulo: "Linha lotada",
        texto: (
          <p>
            Ao editar um estudante, você pode colocá-lo numa linha lotada. O
            sistema só avisa quantos já estão nela.
          </p>
        ),
      },
      {
        titulo: "Pronto",
        texto: (
          <p>
            O tutorial fica sempre no botão <strong>Tutorial</strong>, no alto
            da tela.
          </p>
        ),
      },
    ],
  },
];

/** Roteiro do estudante (Portal do Estudante), centrado na presença. */
export const ROTEIROS_ESTUDANTE: RoteiroTutorial[] = [
  {
    chave: "presenca",
    nome: "Sua presença no ônibus",
    detalhe: "Do celular autorizado ao calendário",
    passos: [
      {
        titulo: "Sua presença no ônibus",
        demo: "qr",
        texto: (
          <p>
            Em cada viagem, você confirma que embarcou lendo o QR code colado na
            van. São três passos: autorizar o celular, ler o QR e acompanhar a
            frequência.
          </p>
        ),
      },
      {
        rota: "/portal-estudante/dispositivo",
        alvo: "portal-conteudo",
        demo: "celular",
        titulo: "1. Autorize este celular",
        texto: (
          <p>
            Peça aqui a autorização do celular que você vai usar. A responsável
            aprova e só ele registra a sua presença. Trocou de celular? Peça de
            novo.
          </p>
        ),
      },
      {
        rota: "/portal-estudante/dispositivo",
        alvo: "registrar-presenca",
        pulsar: true,
        titulo: "2. Na van, toque em Registrar presença",
        texto: (
          <p>
            A câmera abre por aqui: aponte para o QR code do veículo. Se
            preferir, use a câmera do celular, que o link abre direto no portal.
          </p>
        ),
      },
      {
        demo: "gps",
        titulo: "O sistema confere onde e quando",
        texto: (
          <p>
            Deixe a localização ligada: a presença vale no ponto de embarque da
            sua linha e no horário da viagem. Sem internet, ela fica guardada no
            celular e é enviada quando a conexão voltar.
          </p>
        ),
      },
      {
        rota: "/portal-estudante/transporte",
        alvo: "portal-conteudo",
        titulo: "Suas viagens",
        texto: (
          <p>
            Veja as viagens dos próximos dias e se a presença de cada uma já foi
            registrada.
          </p>
        ),
      },
      {
        rota: "/portal-estudante/frequencia",
        alvo: "diario-calendario",
        demo: "calendario",
        titulo: "3. Acompanhe o seu mês",
        texto: (
          <p>
            Verde é presença, vermelho é falta e amarelo é feriado. As setas
            mostram os meses anteriores.
          </p>
        ),
      },
      {
        rota: "/portal-estudante/frequencia",
        alvo: "diario-dias",
        demo: "dias",
        titulo: "A falta só conta nos seus dias",
        texto: (
          <p>
            Na inscrição ou no recadastro você escolheu os dias em que usa o
            ônibus. Nos outros dias nunca conta falta. Mudou de horário?
            Atualize no próximo recadastro.
          </p>
        ),
      },
      {
        rota: "/portal-estudante/frequencia",
        alvo: "frequencia-abas",
        titulo: "Deu problema na leitura?",
        texto: (
          <p>
            Em <strong>Tentativas e revisões</strong> aparecem as leituras
            recusadas. Peça revisão explicando o que houve: a responsável
            analisa e, se aprovar, vira presença.
          </p>
        ),
      },
      {
        titulo: "Pronto",
        texto: (
          <p>
            O tutorial fica sempre no botão <strong>Tutorial</strong>, no alto
            da tela.
          </p>
        ),
      },
    ],
  },
];

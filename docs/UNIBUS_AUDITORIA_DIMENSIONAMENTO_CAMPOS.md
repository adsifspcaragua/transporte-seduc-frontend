# UNIBUS — Auditoria de dimensionamento de campos

14 de dezembro de 2026

## Medição

A auditoria usou Chrome local com sessão administrativa e respostas de API simuladas. O ensaio mede a largura e a altura renderizadas com `getBoundingClientRect()` e registra a largura CSS com `getComputedStyle()`. O fixture inclui registros com nomes longos, opções relacionais, permissões administrativas e respostas paginadas. Os testes Laravel usam o banco de testes para conferir as consultas e os envelopes HTTP.

O comparativo usa a largura de tela de 1366 px. A verificação final do modal **Gerar viagens** foi feita a 1440 px. As datas, os horários e os selects de opções curtas têm limites próprios, enquanto os campos amplos variam com a linha.

| Controle | Inicial | Após a correção |
| --- | ---: | ---: |
| Pesquisa de linhas, caixa de texto interna | 1018 px | 340 px |
| Datas dos filtros do calendário e de embarques | 502 px | 160 px |
| Datas no modal **Gerar viagens** | 260 px | 160 px |
| Sentido no calendário | 502 px | 112 px |
| Situação no calendário e em dispositivos | 502 px | 176 px |
| Tipo nos dispositivos | 502 px | 144 px |
| Método nas presenças | 502 px | 176 px |
| Código do motivo nas ocorrências | 502 px | 224 px |
| Pesquisa geral de estudantes, caixa interna | 291 px | 292 px |
| Situação no filtro de estudantes | 161 px | 144 px |
| Curso no filtro de estudantes | 335 px | 448 px |
| Seletor de estudante em presenças | Dois controles de 502 px | Um seletor de 326 px |
| Pesquisa de instituição | Campo numérico e botão de consulta | Caixa de texto de 404 px |

As medidas finais incluem a placa com 144 px, os campos de coordenadas com 224 px, o raio com 176 px e o ano com 112 px. O seletor de semestre mede 160 px nos filtros e 176 px na edição de estudantes. A data de nascimento e a conclusão prevista mantêm 160 px no modal a 375 px. O popover do calendário mede 288 px e mantém espaço para a grade de dias. O campo de pesquisa tem 40 px incluindo a borda externa, com 36 px na caixa de texto interna.

## Revisão por rota

| Rota | Resultado da auditoria |
| --- | --- |
| `/` | O Dashboard apresenta indicadores e links. A tela principal observada não tem campos editáveis. |
| `/transportes` | A pesquisa de linhas ganhou largura máxima própria. A revisão dos consumidores também abrangeu a pesquisa de estudantes da linha, o formulário de linha e o filtro de período na página da linha. |
| `/transportes/calendario` | Datas, sentido e situação foram compactados. Linha e veículo passaram a abrir a busca dentro do seletor. A composição compartilhada também se aplica a gerar viagens, ajustar viagens, cadastrar horários e registrar dias sem operação. |
| `/transportes/recursos` | Identificação e nome recebem mais espaço. Placa, coordenadas e raio têm limites próprios. A revisão incluiu cadastro, edição e os campos amplos de leitura e cópia do QR. |
| `/embarques` | Os indicadores usam datas compactas e linha pesquisável. Filtrar e limpar ficam ao lado dos campos quando há espaço. |
| `/embarques/presencas` | Estudante, linha e viagem usam um controle por entidade. As datas e o método têm largura própria. O modal de presença manual mantém a justificativa ampla. |
| `/embarques/dispositivos` | A busca do estudante foi integrada ao seletor. Tipo e situação foram compactados. Os campos longos de parecer e motivo seguem no espaço integral do modal. |
| `/embarques/ocorrencias` | Datas, resultado, revisão e código do motivo receberam larguras distintas. Revisão e justificativas continuam com espaço para texto longo. |
| `/administracao` | A lista de instituições passou a buscar por nome no servidor. Detalhes e edição abrem a partir do resultado. Vínculos de instituição exibem nomes quando o perfil pode consultar linhas. O filtro de auditoria aceita nome do responsável. |
| `/recadastramento` | Ano, semestre, datas, situação e período têm limites individuais. Observações e busca por estudante ou CPF recebem o espaço disponível. Também foi ajustado o seletor de homologação. |
| `/solicitacoes` | Pesquisa geral, instituição e curso recebem mais espaço que linha e semestre. A revisão incluiu os detalhes e as confirmações de análise, com os campos de justificativa amplos. |
| `/estudantes` | O texto da busca geral é aplicado antes da paginação do servidor. Os demais filtros mantêm o comportamento atual. CPF, RG, CEP, número, telefone, situação e semestre foram dimensionados na edição. Nome, e-mail, curso e observação recebem mais espaço. |

Foram examinados os outros consumidores de `DateInput` e `TimeInput`. Os ajustes alcançam cadastro público, edição de perfil e usuários, além das telas administrativas. Identificadores de trilha de auditoria continuam disponíveis como informação do registro. Os campos de relação exibem nomes e usam as chaves nas requisições.

## Componentes, buscas e contratos

- `DateInput` usa largura máxima de 160 px e preserva máscara, envio ISO e calendário. `TimeInput` usa largura máxima de 128 px. Os rótulos de saída e retorno foram abreviados para caber ao lado do relógio.
- `Select` ganhou busca opcional no próprio menu, com navegação por teclado, foco restaurado após paginar e seleção opcional removível. O popover do modal recalcula a altura quando os resultados chegam. Os selects convencionais continuam sendo usados para listas curtas.
- `TransporteFields` distribui os campos e ações em linhas que quebram conforme o conteúdo. A largura é ajustada com `containerClassName` e classes Tailwind existentes. Os textos longos podem ocupar a linha inteira, e os campos compactos mantêm seus limites.
- Estudantes e viagens têm busca relacional debounced em 300 ms com paginação no servidor. Linha, veículo, ponto e responsável usam a busca local nas coleções completas autorizadas. Na auditoria, o perfil sem `users.view` pode filtrar os registros pelo nome do responsável diretamente no servidor.
- `GET /instituicao` aceita `search` para a listagem administrativa paginada, com ordenação por nome e identificador. Chamadas sem esse parâmetro continuam usando o envelope legado. `GET /viagens` aceita `search` para o nome da linha, a identificação do veículo ou a placa. `GET /estudantes` aceita `q` na busca geral e mantém `search` para busca relacional por nome.

## Validação

O ensaio `tests/browser/form-sizing.cjs` passou nas 12 rotas em 1920, 1440, 1280, 1024, 768, 430 e 375 px, além da largura de referência de 1366 px. As 96 combinações foram validadas no build compilado servido em localhost. Ele verifica que os campos visíveis cabem na tela e que o documento não ganha rolagem horizontal. O Chrome também verificou data no modal, tamanho do calendário, formulários de cadastro de veículo e ponto, presença manual a 375 px, busca e limpeza de relação, passagem de página, edição de instituição e estudante, confirmação de rejeição de solicitação e filtro de auditoria com um perfil sem acesso ao diretório de usuários.

Para reproduzir o ensaio, defina `UNIBUS_TEST_BASE_URL` com o endereço do frontend local e execute `node tests/browser/form-sizing.cjs`. Quando o Playwright estiver instalado fora do projeto, aponte `UNIBUS_PLAYWRIGHT_MODULE` para o módulo existente.

| Verificação | Resultado |
| --- | --- |
| TypeScript e Biome dos arquivos alterados | Aprovados. |
| `node --test tests/*.test.cjs` | 102 testes aprovados. |
| PHPUnit de instituições, transporte e busca de estudantes | 20 testes e 134 asserções aprovados. |
| Build de produção do Next.js | Compilado com Webpack e com a Montserrat do cache local. |
| `tests/browser/form-sizing.cjs` | Aprovado no Chrome, com dados simulados. |
| `tests/browser/transportes-guided.cjs` | O roteiro anterior para no botão **Configurar transporte**. A página atual usa o link **Abrir linha**, mudança já presente na revisão inicial do repositório. |


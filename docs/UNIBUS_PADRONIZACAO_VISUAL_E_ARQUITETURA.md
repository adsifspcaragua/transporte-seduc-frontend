# UNIBUS — Padronização visual e arquitetura

## Auditoria e implementação

| Inconsistência encontrada | Mudança |
| --- | --- |
| A quantidade por página usava o seletor nativo. A paginação criava divisórias desencontradas quando os segmentos quebravam linha. | O seletor global controla a quantidade. A navegação usa um contorno único, divisórias de 1 px e foco interno. Em espaços estreitos, exibe página atual, anterior e próxima. |
| Estudantes da linha, pesquisas nos seletores de referência e instituições sem metadados usavam controles de página próprios. | Todos reutilizam a paginação ou seus segmentos. O fallback de instituições mantém a navegação anterior/próxima quando a resposta não informa o total. |
| Usuários e as páginas de linha montavam os próprios títulos. Cabeçalhos de seção, cards e filtros variavam de uma tela para outra. | `PageHeader` concentra título, descrição, ícone e ações. `SectionHeader` usa a mesma composição com nível de seção. `FilterBar` delimita filtros, e `DataTable` agora também apresenta os resultados e o estado vazio do Recadastramento. |
| A variante padrão de botão aplicava preenchimento azul-claro. A atualização do Recadastramento aparecia como ação primária. | Ações principais usam o azul institucional escuro. Atualizar, Cancelar e filtros auxiliares usam a variante secundária neutra. Ações de consulta e edição em linhas usam `ghost`, e ações destrutivas preservam `danger`. |
| Ocorrências carregava a consulta de presenças registradas e repetia a presença manual. | Ocorrências consulta tentativas e revisões. A página Presenças mantém filtros, atualização, registro manual e paginação. |
| Configurações aparecia no menu do usuário como um botão sem ação. | O item abre a seção Segurança do perfil em `/perfil?secao=seguranca`, com navegação pelo histórico do navegador. |

Os botões globais usam 40 px como altura de referência. As ações compactas de tabela usam 36 px. A paginação oferece 10, 15, 20 e 30. Alterar a quantidade volta à primeira página e preserva os filtros e a ordenação da listagem.

### Paginação de listagens

- O `Select` global recebe `disabled` somente quando há uma única opção ou a listagem não fornece uma ação de troca de quantidade. O estado `disabled` da navegação se aplica aos segmentos. Listagens com uma página mantêm o seletor quando há opções de tamanho e ocultam os segmentos. Listagens vazias ocultam o rodapé.
- O agrupamento reserva 1 px para o contorno e as divisórias. O azul institucional do botão ativo ocupa também esse espaço ao redor do segmento. O foco fica dentro de cada botão e o arredondamento fica no contorno externo. As setas são desabilitadas nos limites da listagem e a página atual é identificada com `aria-current="page"`.
- Estudantes, estudantes da linha, Administração, Auditoria, Embarques e Portal do Estudante usam o controle compartilhado com os metadados de suas consultas. As buscas relacionais usam o mesmo agrupamento de segmentos. Solicitações de inscrição alteram o tamanho sobre os resultados já carregados e filtrados.
- A API de solicitações de recadastro devolve páginas fixas de 10, ordenadas por ID decrescente. Para exibir 15, 20 ou 30 resultados, o serviço do frontend lê apenas os blocos que cobrem a página solicitada, encaminha busca, status e período a cada chamada e conserva a ordem recebida. O total vem da API e a faixa exibida corresponde aos registros da página composta. A rota também mantém o seletor disponível durante a atualização de dados que já estão na tela.
- No Chrome local, `tests/browser/form-sizing.cjs` simula o limite fixo da API e confere as quatro opções, a ordem dos registros, a troca de página, o retorno à primeira página, a preservação dos filtros e os estados com uma página, várias páginas e nenhum resultado. O roteiro mede o contorno, as divisórias, o foco e a estabilidade das dimensões, com capturas de recadastro a 375 e 1440 px. Também verifica a troca de quantidade em Instituições, Solicitações e Auditoria.

## Organização das rotas

| Entrada | Destino padrão | Subpáginas |
| --- | --- | --- |
| `/administracao` | Cargos | `/administracao/cargos`, `/administracao/instituicoes`, `/administracao/auditoria` |
| `/transportes/recursos` | Diretório de recursos compartilhados | `/transportes/recursos/veiculos`, `/transportes/recursos/pontos-de-embarque` |
| `/recadastramento` | Períodos | `/recadastramento/periodos`, `/recadastramento/solicitacoes` |

Os breadcrumbs foram removidos do sistema. Recadastramento e Administração usam o cabeçalho compartilhado e o mesmo `ModuleNavigation` de Gestão do transporte. O link ativo segue a URL e usa `aria-current="page"`. As rotas de entrada abrem a primeira aba permitida na ordem da tabela e substituem a URL intermediária no histórico. A autorização da rota e a visibilidade das abas usam as mesmas permissões.

Cada tela de Administração e Recursos usa o painel existente para consultar e operar seu recurso. Em Recadastramento, a análise consulta os períodos quando o perfil pode usá-los no filtro. A gestão de períodos mantém os prazos, a abertura e o fechamento, além do acompanhamento de ausentes. Os atalhos do Dashboard levam à análise ou aos períodos conforme a permissão do perfil.

Em Períodos, Atualizar e Novo período ficam à direita do título, com as abas abaixo e a listagem em seguida. Novo período e Editar prazo usam o mesmo formulário no modal global. O formulário valida ano e datas, exibe conflitos devolvidos pela API e preserva os campos em caso de erro. Após salvar, o modal fecha, o resultado é anunciado e a consulta da lista é atualizada com a ordenação e o modo de exibição atuais.

O formulário de períodos coloca Ano, Semestre, Data de início e Data de fim na mesma linha quando há espaço. Os pares quebram juntos em larguras intermediárias. Observações ocupa a largura disponível com 80 px de altura inicial. O `NumberInput` é o controle global com − e + e serve como campo de ano inteiro no cadastro e na edição de períodos e no seletor de ano do calendário. Cada uso conserva os limites da sua funcionalidade.

O `DateInput` desativa o preenchimento automático, apresenta a data em formato brasileiro e conserva o valor ISO para envio. O calendário usa a camada superior nativa do navegador, fica ancorado no controle e escolhe o lado com espaço disponível. Em modais, o cálculo reserva a área do rodapé para as ações.

O Calendário reúne viagens, horários e dias sem operação porque eles compõem a mesma programação. Dispositivos autorizados reúne solicitações de vínculo e credenciais porque a aprovação pertence ao fluxo de gestão do dispositivo. As abas da linha continuam agrupadas pelo cadastro da linha.

## Auditoria dos cabeçalhos principais

O `PageHeader` exige título e descrição via TypeScript. Ícone e ações são opcionais. O título usa 24 px e peso 700. O subtítulo usa 14 px e altura de linha de 24 px. O cabeçalho permite que as ações quebrem linha em telas estreitas. Títulos de áreas internas usam o `SectionHeader` conforme a hierarquia da página.

| Rotas revisadas | Resultado |
| --- | --- |
| Dashboard, Estudantes, Solicitações e Usuários | Descrições incluídas nas listagens e no estado de erro do Dashboard. O carregamento, o erro e a página carregada do Dashboard usam o mesmo texto. |
| Recadastramento e Administração | Uma descrição de módulo em cada layout. Recadastramento usa as ações do `PageHeader`. Os painéis de Administração mantêm as ações de cada recurso. |
| Gestão do transporte, Embarques e Meu perfil | Os cabeçalhos já descritos foram revisados. O diretório de Recursos, Veículos e Pontos de embarque receberam descrições específicas. |
| Portal do Estudante e leitura de QR | O cabeçalho compartilhado recebeu descrição. A seção Meu dispositivo ganhou uma descrição própria para a autorização do navegador. |
| Login, acesso do estudante e recuperação de senha | O login administrativo, o login do estudante e as consultas de inscrição e recadastro já apresentavam descrições. Recuperação e redefinição de senha passaram a exibir a descrição no cabeçalho inclusive nos estados de erro e confirmação. |
| Inscrição e recadastro do estudante | As etapas usam o cabeçalho global com descrições próprias em desktop e mobile. Os estados de envio já apresentam texto de orientação. |
| Endereços legados | `/linhas` redireciona para Gestão do transporte. `/reset-password` usa o mesmo componente de `/redefinir-senha`. |

## Verificação da implementação anterior

- `node --test tests/*.test.cjs` cobriu a paginação, a autorização das novas URLs e os fluxos existentes. 104 testes passaram.
- `npm.cmd run build` gerou o build de produção com a API configurada para loopback. As sete novas rotas foram geradas.
- O Biome passou na verificação de regras dos componentes compartilhados e módulos refatorados. A execução global de `npm.cmd run lint` apontou problemas de formatação e lint também em arquivos fora desta auditoria.
- A revisão visual usou Chrome e Playwright com respostas de API simuladas em localhost. Foram medidas 12 rotas antes e 24 destinos após a refatoração, nos mesmos viewports de 375, 430, 768, 1024, 1280, 1366, 1440 e 1920 px. As capturas para inspeção foram feitas a 375 e 1366 px.
- O roteiro do navegador verificou abertura direta das rotas, tipografia dos títulos, ausência de rolagem horizontal, bordas da paginação, troca de página e limite no servidor, filtros de presença e auditoria, abertura dos formulários existentes e acesso à seção Segurança pelo menu Configurações. Também confirmou que Ocorrências consulta tentativas sem consultar a listagem de presenças. O ensaio usou registros simulados e cobriu os formulários até a abertura ou o preenchimento.

## Verificação da navegação e dos subtítulos

- Os 104 testes de `node --test tests/*.test.cjs` e a checagem de tipos com `tsc --noEmit --incremental false` passaram. O Biome verificou as regras de lint dos arquivos envolvidos.
- O roteiro `tests/browser/form-sizing.cjs` verifica URLs diretas, redirecionamentos, aba ativa, ausência de breadcrumbs, Voltar do navegador e perfis com acesso parcial ou bloqueado. Também confere um único título principal com subtítulo nas rotas administrativas, responsividade em oito larguras de 375 a 1920 px e abertura dos formulários. Para períodos, verifica cancelamento, datas inválidas, conflito de ano e semestre, preservação dos campos, criação e atualização da lista com respostas de API simuladas.
- A inspeção visual dos dois módulos usou capturas de 375 e 1366 px. As rotas do Portal do Estudante e a leitura de QR foram abertas com sessão simulada. Os cabeçalhos públicos foram conferidos em 375 e 1366 px com sessão de visitante.
- A integração com a API de períodos foi conferida separadamente em SQLite em memória. O cadastro retorna 201, persiste o período fechado e aparece na consulta. A API rejeita intervalo invertido e ano e semestre duplicados. A suíte de Recadastramento do backend passou com 40 testes.
- O roteiro visual verifica os quatro campos em linha a 1440 px, a quebra em dois pares a 430 px e o empilhamento das datas a 375 px. Também cobre os limites do ano, a digitação, a seleção de datas e a posição do calendário em relação ao rodapé. Em um perfil isolado do Chrome, um endereço de teste gerou uma sugestão no formulário de controle. O contador de sugestões ficou igual após abrir os dois campos de data do Recadastramento.

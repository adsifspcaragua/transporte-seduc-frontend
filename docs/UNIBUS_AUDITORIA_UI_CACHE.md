# UNIBUS — auditoria de UI, cache e Skeleton

Execução local iniciada em 09/12/2026. Nenhuma alteração no backend, endpoints, permissões, contratos HTTP ou dependências. Sem Docker, commits ou acesso à produção. A alteração prévia em `package-lock.json` foi preservada.

## Causas encontradas e correções

| Problema confirmado no código | Correção |
| --- | --- |
| Dashboard guardava resposta apenas em `useState` e refazia a leitura a cada montagem | Consulta no cache compartilhado em escopo de módulo |
| Recadastramento agregava períodos e solicitações por filtro em uma só chave | Consultas independentes; pesquisa/página alteram somente resultados; períodos permanecem montados |
| Solicitações dependiam de inscrições e opções de filtro em um único `Promise.all` | Cache e erro independentes para listagem e opções; opções possuem tentativa novamente |
| Estudantes e Solicitações retornavam Skeleton de página inteira ao carregar resultados | Cabeçalhos e filtros permanecem; Skeleton apenas da listagem |
| Visão do transporte aguardava todas as leituras, inclusive viagens paginadas | Leituras independentes, cache de linhas compartilhado com as demais telas e Skeleton por informação operacional |
| Qualquer escrita invalidava tudo, inclusive leituras não relacionadas em andamento | Tags por consulta e parâmetros; dependências relacionais explícitas; invalidação conserva dados e rejeita respostas anteriores somente nas entradas afetadas |
| Retry CSRF poderia atravessar troca de sessão | Conferência da versão de sessão antes e depois da renovação; respostas antigas não invalidam nem encerram a sessão atual |
| Modais/seleções locais podiam sobreviver a mudanças de conta/autorização | Conteúdo administrativo remontado somente quando muda a versão da sessão |

## Arquitetura mantida

`createCachedQuery` continua sendo a única infraestrutura de cache. O TTL de frescor permanece em 60 segundos. Chaves estáveis incluem os argumentos de cada consulta; listas vazias também são resultados válidos. `useCachedQuery` separa ausência de dados (`isLoading`) de atualização (`isFetching`) e admite consulta desabilitada por permissão com `null`.

O cache continua em memória. Não foi acrescentada persistência de dados pessoais no navegador. Logout e mudanças de conta ou autorização limpam as entradas. Respostas antigas são descartadas por identidade da entrada, revisão e promessa pendente. A atualização com dados disponíveis preserva o conteúdo, inclusive em caso de falha.

`sharePendingRequest` continua compartilhando somente leituras em andamento; ele não é usado como substituto do cache de respostas concluídas. Os agregadores de inscrições e recadastro sem consumidores foram removidos após a separação das consultas.

`query-invalidation.ts` relaciona famílias de escrita às consultas afetadas. As listas de transporte declaram também dependências de nomes e dados embutidos de linhas, estudantes, veículos, pontos e responsáveis. Por exemplo, renomear uma linha revalida viagens que exibem seu nome, mas não revalida cargos. Endpoints não reconhecidos mantêm invalidação conservadora. Escritas públicas também respeitam a versão da sessão.

Não há `template.tsx` nem `loading.tsx` por rota administrativa recriando o conteúdo. O layout administrativo compartilhado é preservado durante navegação; a troca de sua chave se limita a mudanças de sessão/autorização. O loading global de inicialização/autenticação foi mantido.

## Componentes e rotas

- Criados `PageHeader` e `QueryFeedback`, reutilizados pelas telas correspondentes.
- `DataTable`: superfície com borda e sombra discreta, Skeleton padrão baseado nas colunas, estado acessível de atualização e preservação de registros ao mostrar erro de revalidação.
- `AppShell`: limpeza do estado local administrativo por versão da sessão.
- Skeletons de Dashboard, períodos, solicitações, indicadores e resumo operacional alinhados às regiões carregadas.
- Inputs, selects, pesquisa, botões, modais, badges, ações com tooltip e paginação existentes foram reaproveitados. Os campos administrativos já tinham altura-base de 40px; não foi criado outro padrão.
- Tokens azuis e Montserrat preservados. Removidos degradê e decoração da área principal do Dashboard; retirados espaçamento extra e `main` aninhado dessa tela.

| Rota | Resultado implementado |
| --- | --- |
| `/` | Cache de resumo, cabeçalho comum, cards mais simples e atalhos operacionais preservados |
| `/estudantes` | Cabeçalho comum, listagem com carga independente, filtros preservados e erro recuperável das opções |
| `/solicitacoes` | Mesmo padrão de cabeçalho/filtros/listagem; inscrições independentes das opções; operações e histórico preservados |
| `/recadastramento` | Períodos independentes de solicitações; filtros/paginação mantêm formulário e cards; Skeleton por região |
| `/transportes` | Linhas/recursos/viagens independentes; dados já disponíveis continuam visíveis; cache de linhas reutilizado |
| `/embarques` | Cabeçalho comum, Skeleton de indicadores estruturado e atualização discreta; removidos cards que repetiam destinos já presentes na navegação |
| `/administracao` | Cabeçalho comum; cargos, instituições e auditoria continuam com consultas próprias; recebem melhorias de tabela, erro e Skeleton compartilhadas |

## Verificação

Baseline: 83 testes aprovados. Biome global tinha 191 diagnósticos antes das alterações. TypeScript inicialmente encontrava tipos gerados obsoletos referentes a rotas `/frequencias` removidas. O build normal regenerou esses tipos; nenhum arquivo gerado foi editado manualmente.

Resultados finais:

| Verificação | Resultado |
| --- | --- |
| `node --test tests/*.test.cjs` | 99 testes aprovados |
| `npx.cmd tsc --noEmit --incremental false` | Aprovado |
| Biome nos 31 arquivos TypeScript/TSX/testes alterados ou novos | Aprovado |
| `npm.cmd run build` | Aprovado |
| `npm.cmd run lint -- --max-diagnostics=0` | Reprovado: 168 diagnósticos globais remanescentes fora do conjunto alterado; nenhuma reformatação global aplicada |
| `git diff --check` | Aprovado |

Usados os executáveis `.cmd` porque a política local do PowerShell bloqueia os wrappers `.ps1` de npm/npx; a política do sistema não foi alterada.

Os testes cobrem cache válido em uma segunda visita às consultas das sete rotas, primeiro carregamento sem dados, atualização preservando conteúdo, TTL, deduplicação, parâmetros distintos, invalidação seletiva e de relações, falhas parciais, logout/troca de conta, respostas antigas, retry CSRF cruzando sessão e renderização de controles/estados de carregamento. O teste de segunda visita opera as consultas reais com transporte HTTP substituído; não constitui um teste E2E de navegação autenticada.

## Validação visual pendente

A ferramenta de navegação informou `The browser access host is unavailable` e indisponibilidade do pipe nativo. Não foi possível navegar autenticado, observar a rede real, medir overflow nem homologar 1920, 1440, 1280, 1024, 768, 430 e 375px. Também não foi validado visualmente o comportamento de modais, popovers, menus e foco nessas larguras.

O build e os testes de renderização não substituem essa homologação nem comprovam ausência de problemas de hidratação em uma sessão real. A interface deve ser conferida com a API local e uma conta autorizada, incluindo ida/volta em cada rota dentro de 60 segundos, cache expirado, filtros, atualização e erros de rede. Nenhum dado fictício foi introduzido na aplicação para mascarar essa limitação.

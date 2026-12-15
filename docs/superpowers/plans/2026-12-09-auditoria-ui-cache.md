# Auditoria UNIBUS — plano de implementação

**Objetivo:** uniformizar UI e carregamento das sete rotas administrativas, preservando contratos, permissões, operações e alterações locais.

**Arquitetura:** evoluir `createCachedQuery` e `useCachedQuery`; manter cache em memória por sessão, TTL de 60 segundos e chaves por parâmetros. Separar consultas agregadas que bloqueiam conjuntos independentes. Reutilizar inputs, botões, paginação, Skeleton e DataTable existentes.

**Referência:** pedido anexado pelo usuário e `docs/UNIBUS_DOCUMENTACAO_COMPLETA.md`; o código atual determina o comportamento real.

**Restrições:** execução local, sem Docker, backend, commits, novas dependências ou alterações em arquivos gerados. Preservar `package-lock.json` já modificado. Azul e Montserrat existentes; campos administrativos de 40px.

## Etapas

- [x] 1. Registrar baseline e reproduzir falhas com testes: Dashboard sem cache; períodos bloqueados por solicitações; invalidação indiscriminada; estados iniciais e atualização com dados.
- [x] 2. Cache: invalidar dependências afetadas sem cancelar consultas independentes; impedir respostas antigas após sessão/mutação; manter deduplicação e dados durante atualização.
- [x] 3. Integrar Dashboard; separar períodos/solicitações e opções/listagem; preservar cabeçalhos e filtros durante carregamento dos resultados. Separar leituras da visão operacional do transporte.
- [x] 4. Uniformizar cabeçalhos, superfícies de listagem, indicadores, Skeletons, estados de erro e atualização; eliminar decoração e espaçamento extra do Dashboard. Inspecionar o código das sete rotas e controles compartilhados.
- [x] 5. Executar testes completos, Biome, TypeScript e build. Registrar limites de validação sem simular dados reais.
- [ ] Homologação visual autenticada nas larguras 1920, 1440, 1280, 1024, 768, 430 e 375: host do navegador e pipe de aplicativos indisponíveis nesta sessão.

## Evidências e andamento

- Baseline: 83 testes Node passam. PowerShell bloqueia os wrappers `.ps1` de npm/npx; usar `.cmd`, sem alterar a política do sistema.
- Causas confirmadas: Dashboard usa estado local/effect; recadastro agrega períodos/lista em `Promise.all` e retorna Skeleton de página em qualquer chave sem cache; interceptor invalida todas as consultas em qualquer escrita. Transporte e Solicitações também agregam consultas independentes.
- Decisão: trabalhar no checkout fornecido, preservando alterações locais e sem commits, conforme pedido. Execução contínua nesta sessão.
- Revisão independente: corrigidos retry CSRF após troca de conta, erro silencioso de opções, resumo operacional bloqueado por recurso lento e cache duplicado de linhas. Segunda revisão acrescentou dependências de relações embutidas nas tags.
- Validação final registrada em `docs/UNIBUS_AUDITORIA_UI_CACHE.md`.

## Foco de revisão

Falhas parciais, resposta em voo de sessão antiga, invalidação durante leitura, pesquisa sem cache e retorno à rota depois de TTL. Testes devem exercer o comportamento real do cache e HTML dos componentes; homologação autenticada deve ser reportada separadamente.

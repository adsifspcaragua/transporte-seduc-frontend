# UNIBUS — Reorganização dos portais de acesso

## Fluxos e rotas

Antes, `/login` reunia o acesso da equipe e o link “Área do estudante”. Esse link abria o formulário de inscrição em `/area-aluno`. O botão para quem já tinha conta abria o portal protegido, cujo redirecionamento levava o visitante de volta a `/login`.

| Rota | Fluxo atual |
| --- | --- |
| `/login` | Acesso administrativo por CPF e senha. Mantém a visualização da senha, “Lembrar usuário” e a recuperação. O link estudantil abre `/area-estudante`. A equipe entra no Dashboard em `/`. |
| `/area-estudante` | Nova entrada pública. Reúne login por CPF e senha, recuperação e “Iniciar inscrição”, abaixo do divisor “OU”. O link administrativo abre `/login`. |
| `/area-aluno` | Entrada da inscrição por CPF. Mantém a consulta de situação, as validações e a confirmação de acesso por código quando exigida pelo procedimento. |
| `/registro` e `/recadastro` | Rotas preservadas. As etapas de cadastro e recadastro usam os serviços e os endpoints existentes. Os links de retorno do formulário de inscrição apontam para a entrada estudantil. |
| `/portal-estudante` e subrotas | Ambiente protegido. Em uma visita sem sessão, o usuário segue para `/area-estudante`. O retorno pode recuperar uma das subrotas conhecidas do portal. |
| `/presenca/scan` | Link de QR Code preservado. Para o visitante, o token pendente fica na sessão da aba e sai da URL antes do login. Depois da entrada, o portal abre a tela de presença e usa o token com o endpoint existente. |
| `/recuperar-senha`, `/redefinir-senha` e `/reset-password` | Solicitação, redefinição e alias dos links já enviados. O retorno leva ao portal correspondente quando o contexto está disponível. |

## Frontend

Os dois portais reutilizam o formulário, os componentes de interface, a tipografia Montserrat, a identidade azul, o logo da Prefeitura e as imagens institucionais. O campo de identificação dos dois formulários tem o label **CPF** e o placeholder **Digite seu CPF**. O componente compartilhado aplica a máscara e o formulário valida o CPF antes de enviar os dígitos à API. A opção de lembrar usuário guarda apenas o CPF no navegador e aparece no acesso administrativo.

Nos campos com autocomplete, o `CpfInput` usa o placeholder nativo para a guia enquanto o campo vazio está em foco. O Chrome pode substituí-la pela prévia da sugestão, sem uma segunda camada de texto sobre o campo. Ao confirmar, o evento de alteração formata o valor efetivo e sincroniza o estado do formulário. Os labels continuam usando os estados e as transições originais do `Input`.

O fluxo web trata o desafio de MFA com os endpoints existentes de verificação e reenvio. O provedor de autenticação consulta `/api/me` para restaurar uma sessão ao abrir uma tela de login ou rota protegida. As sessões válidas seguem para a área autorizada. Os redirecionamentos estudantis recorrem a destinos internos predefinidos. O QR pendente tem prioridade sobre o retorno a outra página estudantil.

## Backend e autorização

`POST /api/login` aceita `portal=administrativo` ou `portal=estudante`. Os dois contextos exigem CPF. O contrato anterior de `POST /api/login` sem o contexto e a emissão de tokens Bearer continuam aceitando CPF ou e-mail. As rotas de dados exigem as permissões correspondentes também para esses consumidores.

A validação do portal ocorre após a senha e a checagem de conta ativa, antes da criação da sessão ou do desafio MFA. A API informa o portal compatível somente depois de confirmar a senha. Credenciais inválidas recebem a mesma resposta, sem indicar o perfil da conta. O contexto do desafio é revalidado antes de concluir o MFA, inclusive quando o vínculo ou as permissões mudaram desde a primeira etapa.

- O acesso administrativo segue o bypass do papel `admin` e as permissões efetivas das rotas de equipe. Isso abrange `gestor`, `operador`, `motorista` e papéis com permissões administrativas atribuídas. `presencas.registrar` e a permissão de escopo `frequencias.todas` isoladamente não dão entrada administrativa. Cada endpoint continua verificando sua própria permissão.
- O acesso estudantil exige o papel `estudante`, a permissão `presencas.registrar`, conta ativa e vínculo em `estudantes.user_id`. A situação do benefício continua sujeita às regras da inscrição, do provisionamento e das operações do portal.
- Uma conta com autorização administrativa efetiva e papel estudantil usa o portal administrativo. O middleware estudantil aplica o mesmo critério ao acessar os endpoints diretamente.

Os dois portais usam o modelo `User`, a tabela `users`, o guard `web`, o provider `users`, o Sanctum e `role_user`. O login continua regenerando a sessão. A alteração usa as tabelas e os vínculos atuais.

## Recuperação, inscrição e primeiro acesso

Os dois links “Esqueci minha senha” abrem o formulário de e-mail compartilhado. A versão do link de redefinição enviada pelo Password Broker `users` inclui o portal autorizado para a conta, inclusive no convite de primeiro acesso. O retorno é calculado a partir de dois valores permitidos. Links anteriores sem contexto continuam funcionando e oferecem os dois destinos de entrada.

O serviço de provisionamento continua sendo acionado pela equipe. Ele vincula a conta ao cadastro acadêmico e envia o convite para definir a primeira senha. A inscrição e sua aprovação seguem o fluxo próprio. O login apenas autentica contas existentes.

## Validação local

| Verificação | Resultado |
| --- | --- |
| Frontend | 102 testes Node passaram. A cobertura inclui a renderização das duas rotas públicas, CPF, placeholder, senha, links, separação de destinos e contexto de recuperação. |
| Laravel | 461 testes executados com SQLite em memória. 456 passaram. Os dois erros de unicidade e as três divergências em relatórios, horários e indicadores se repetiram no código anterior, com a mesma configuração de teste. |
| Autenticação e sessão | 18 testes de portais e sessão passaram. Incluem papéis, vínculo, credenciais inválidas, conta inativa, contrato legado, permissões, MFA, redefinição, logout e expiração. |
| Ferramentas | TypeScript, Pint e build de produção Next.js com Webpack passaram. O build local usou o arquivo Montserrat já disponível em cache. O Biome passou nos arquivos de autenticação, navegação e testes. Em `RegisterWorkspace.tsx`, passou o lint e a formatação das linhas alteradas segue o padrão do arquivo, que apresenta divergências preexistentes em outras seções. |
| Navegador | Chrome local com a API Laravel e uma base SQLite isolada. As telas foram conferidas em 1920, 1440, 1280, 768, 430 e 375 px para hierarquia, alinhamento, espaçamento, controles, foco e ausência de rolagem horizontal. O teste exercitou login, MFA administrativo, recusa por perfil, inscrição inicial, redefinição, retorno a subrotas, logout e recuperação do QR pendente, mantendo a checagem de dispositivo autorizado. |
| Autocomplete | Chrome com perfil de teste e CPFs sintéticos salvos. Nos dois portais, foram conferidas a abertura e a alternância entre sugestões, a prévia sem sobreposição, a confirmação de CPFs salvos com ou sem pontuação, a digitação manual e o envio de somente dígitos à API. O label voltou ao estado original após desfocar o campo vazio e ficou elevado com o campo preenchido. |

Os cinco cenários reproduzidos na versão anterior são os dois relatórios em `RelatorioFrequenciaTest`, a última presença em `LinhaEstudantesTest`, a alteração de horário em `GestaoTransporteTest` e o agregado do painel em `RegistroPresencaTest`. A homologação usou as rotas atuais em vez do cache de rotas preexistente do ambiente local. A entrega de e-mail em uma caixa postal permanece na investigação específica. Os testes usaram notificação simulada e tokens em base isolada.

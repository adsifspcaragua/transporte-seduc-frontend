# UNIBUS — Gerenciamento de Meu perfil

## Interface

O painel administrativo usa `/perfil`. Estudantes acessam os mesmos fluxos em **Minha conta**, em `/portal-estudante/conta`. O resumo e a navegação por seções seguem a organização da página existente. Os dados de consulta aparecem em uma lista de descrição.

**Editar perfil** abre um modal centralizado com os valores atuais e as seções Dados pessoais, Contato e, para estudantes, Identificação e vínculo. O modal usa o componente global do UNIBUS e segue o padrão da Gestão de Estagiários, com ícone, descrição, seção rolável e rodapé fixo. **Cancelar** descarta o rascunho. Com alterações pendentes, Escape, o botão de fechar e o fundo abrem a confirmação de descarte. O foco retorna à ação que abriu o modal. Erros preservam o rascunho. O retorno da API atualiza o resumo e o cabeçalho após salvar.

## Campos e regras

| Campo | Comportamento |
| --- | --- |
| Nome e nascimento | Editáveis em ambas as áreas. O nome é obrigatório quando enviado. Nascimento deve ser uma data válida a partir de 1900 e anterior ao dia atual. |
| CPF | Alteração com senha atual, dígitos verificadores válidos e consulta de unicidade nas contas, nos estudantes e nas inscrições. O índice único normaliza o CPF das contas, inclusive valores antigos com pontuação. |
| E-mail | Alteração com senha atual, endereço válido, unicidade nos cadastros e código enviado para o novo endereço. |
| Telefone | Celular brasileiro com DDD e senha atual. Estudantes e contas com telefone verificado ou autenticação por SMS também confirmam o novo número por SMS. |
| Endereço e matrícula | Disponíveis para conta vinculada a um estudante. A matrícula segue o formato inteiro positivo da coluna existente e fica associada à conta autenticada. |
| Instituição, curso e semestre | Disponíveis quando existe inscrição vinculada. O perfil oferta instituições compatíveis com a linha atual. Mudanças que envolvem a linha, o vínculo ou a análise documental seguem o recadastro ou o atendimento do transporte. |
| Papéis, permissões e situação de autorização | Gerenciados pelas rotas administrativas. Identificadores internos da conta, vínculos, linha, situação do benefício e dados da análise documental ficam sob controle dos respectivos fluxos. |

A API aplica uma lista explícita de campos e resolve a conta pela autenticação. Nome, CPF, nascimento e outros dados replicados são atualizados na conta, no estudante e na inscrição quando pertinente. Vínculos acadêmicos são gravados na mesma transação. A auditoria registra a ação e os nomes dos campos alterados, com acesso controlado, sem copiar CPF, contatos, senha ou códigos.

Cada código de contato tem seis dígitos e validade de dez minutos, com intervalo de reenvio e limites de envio e de tentativas. O contato anterior continua válido até a confirmação. O salvamento consome juntos os códigos exigidos e invalida credenciais de recuperação vinculadas ao e-mail anterior. Os códigos pendentes de acesso estudantil são invalidados quando muda CPF ou e-mail.

## Foto, senha e sessões

- **Alterar foto** aceita JPG ou PNG de até 1 MB. O navegador mostra a prévia e o servidor valida tipo, tamanho e dimensões de até 4096 × 4096. A foto é armazenada no disco privado local do Laravel e servida pela API autenticada. **Restaurar avatar padrão** remove a associação da foto e volta às iniciais no perfil. A foto salva aparece no resumo e no cabeçalho.
- **Alterar senha** abre um modal independente com senha atual, nova senha e confirmação, controles de visibilidade e os cinco níveis de força existentes. O servidor valida a senha atual, exige uma senha diferente com pelo menos oito caracteres e respeita o limite em bytes do bcrypt. A solicitação que iniciou a alteração mantém a sessão web com identificador renovado. Tokens antigos, credenciais de recuperação e as demais sessões do driver de banco são revogados.
- **Sessões do navegador**, na seção Segurança, lista navegador, IP e última atividade. A sessão atual é identificada e protegida no servidor. A revogação individual pede confirmação e usa uma referência derivada em vez do ID do cookie. O recurso usa o driver de sessão em banco já configurado no UNIBUS.

## Endpoints

| Método e caminho | Uso |
| --- | --- |
| `GET /api/me` | Consulta a conta, disponibilidade dos dados estudantis, verificação de telefone e versão do avatar. |
| `PATCH /api/me` | Valida as mudanças, verifica os códigos necessários e retorna o perfil atualizado. |
| `POST /api/me/contact/{field}` | Envia um código para `email` ou `telefone`, após reautenticação. |
| `GET /api/me/institutions` | Lista as instituições compatíveis com a linha da conta estudantil. |
| `GET/POST/DELETE /api/me/avatar` | Consulta, envia ou restaura o avatar. |
| `PUT /api/me/password` | Altera a senha autenticada e preserva a sessão web iniciadora. |
| `GET /api/me/sessions` | Lista sessões web ativas da conta. |
| `DELETE /api/me/sessions/{reference}` | Revoga outra sessão web da conta. |

## Homologação local

A API habitual, na porta 8000, recebeu a migração do CPF normalizado no MySQL local e passou a carregar as novas rotas após atualização do cache de rotas. No Chrome, o frontend habitual validou a edição do nome, a foto, a troca de senha e a revogação de outro navegador com uma conta descartável. A automação completa rodou no Chrome com uma instância isolada da API Laravel e confirmou também os contatos, CPF, nascimento, matrícula, curso e instituição. Os códigos de e-mail e SMS foram capturados em log no ambiente de teste.

A automação `tests/browser/perfil.mjs` cobre edição com dados preenchidos, erros por campo, cancelamento, foco, atualização do resumo, confirmação de e-mail e SMS, foto, troca de senha e revogação com dois contextos de navegador. O cenário estudantil também verifica rolagem interna e posição do rodapé em 375 px. `tests/Feature/Auth/ProfileTest.php`, no backend, cobre validação, persistência, vínculo acadêmico, autorização, foto, senha e sessões.

- Frontend com TypeScript, Biome nos arquivos alterados, build de produção e 102 testes aprovados.
- Backend com Pint e suíte completa em MySQL de teste, com 470 testes aprovados e 2.171 asserções.

A confirmação de contato usa o serviço de entrega existente. Ambientes com fila assíncrona precisam do worker ativo para enviar os códigos.

Para repetir a homologação, configure uma instância de teste da API com SQLite em arquivo descartável com prefixo `unibus-perfil-test-`, `SESSION_DRIVER=database`, `QUEUE_CONNECTION=sync`, `MAIL_MAILER=log` e `SMS_DRIVER=log`. Aplique as migrações e use `php artisan db:seed --class='TestsSupportProfileBrowserSeeder'` para preparar as contas. Use a mesma origem de host para o Next e a API, com portas distintas e origem do Next autorizada pelo Sanctum e pelo CORS. Com Playwright e Google Chrome instalados, execute `node tests/browser/perfil.mjs` no frontend. Defina `PROFILE_DELIVERY_LOG` para o log da instância de teste e, se necessário, `PROFILE_FRONTEND`, `PROFILE_API` e `PROFILE_PLAYWRIGHT` para seus caminhos locais.

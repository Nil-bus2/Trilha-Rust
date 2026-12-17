# Login e histórico com o Supabase: passo a passo

Este guia liga a Trilha Rust a um projeto do **Supabase**, o serviço que guarda as contas dos alunos, o progresso e o histórico. O site continua no **GitHub Pages**. O Supabase entra só para o login e o banco de dados, e o navegador conversa direto com ele.

```text
 Navegador do aluno ── arquivos do app (HTML, JS, lições) ──▶ GitHub Pages
        │
        └── login + progresso + histórico (HTTPS, JSON) ────▶ Supabase (Auth + PostgreSQL)
```

**Como o app funciona com e sem login:**

| | Visitante (sem login) | Aluno (com login) |
| --- | --- | --- |
| Ler lições e projetos, de todos os níveis | ✅ | ✅ |
| Fazer quizzes, marcar passos, ganhar XP | ❌ (aparece o convite para entrar) | ✅ |
| Caderno de erros, desafio relâmpago, conquistas | ❌ | ✅ |
| Progresso salvo e sincronizado entre aparelhos | ❌ | ✅ |
| Histórico de atividades (tela "Minha conta") | ❌ | ✅ |

Tempo estimado: 20 a 30 minutos. Tudo cabe no plano gratuito do Supabase.

---

## Passo 1: Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e entre (dá para usar a própria conta do GitHub).
2. Clique em **New project**.
3. Preencha:
   - **Name:** `trilha-rust`
   - **Database Password:** clique em *Generate a password* e guarde num gerenciador de senhas. O app **não** usa essa senha; ela serve só para acessar o PostgreSQL diretamente.
   - **Region:** `South America (São Paulo)`, a mais próxima dos alunos brasileiros (menos espera a cada gravação).
4. Clique em **Create new project** e espere 1 a 2 minutos.

## Passo 2: Criar as tabelas e as regras de segurança

1. No menu da esquerda, abra **SQL Editor** › **New query**.
2. Abra o arquivo `supabase/schema.sql` deste projeto, copie **tudo** e cole no editor.
3. Clique em **Run**. Deve aparecer *Success. No rows returned*.

O script cria:

| Tabela | O que guarda | Quem pode ler e gravar |
| --- | --- | --- |
| `perfis` | Nome e foto do aluno (criado sozinho no cadastro) | Só o próprio aluno |
| `progresso` | Uma linha por aluno com o estado completo (XP, lições, projetos, conquistas) em JSON | Só o próprio aluno |
| `historico` | Uma linha por atividade (lição lida, quiz, passo, projeto, conquista...) | O aluno lê e acrescenta as próprias atividades; **ninguém** altera nem apaga |

Ele também cria a função `excluir_minha_conta()`, para o aluno apagar a própria conta e todos os dados (direito previsto na LGPD).

> **Por que é seguro deixar a chave do Supabase no código do site?** A chave publicável só diz *qual* projeto usar. O que protege os dados é o **Row Level Security (RLS)**: cada consulta leva o token de login do aluno, e o PostgreSQL só devolve e só aceita linhas em que `user_id` é o id daquele token. Um aluno não consegue ler nem alterar os dados de outro, mesmo editando o JavaScript no navegador. Essas regras foram testadas antes da entrega: leitura cruzada, gravação em nome de outro aluno, alteração do histórico e acesso de visitantes são todos bloqueados.

## Passo 3: Colocar o endereço e a chave no app

1. Abra **Project Settings** (engrenagem) › **API Keys**.
2. Copie a **Publishable key**, que começa com `sb_publishable_`.
3. Em **Project Settings** › **Data API** (ou na página inicial do projeto), copie a **Project URL**, algo como `https://abcdefghijklmnop.supabase.co`.
4. Edite o arquivo `js/config.js`:

```js
window.TRILHA_CONFIG = {
  supabaseUrl: "https://abcdefghijklmnop.supabase.co",
  supabaseKey: "sb_publishable_xxxxxxxxxxxxxxxx"
};
```

> ⚠️ **Nunca** use a *secret key* (`sb_secret_...`) nem a antiga `service_role`. Elas ignoram o RLS e dariam acesso total ao banco para qualquer pessoa que abrisse o site. Se o seu projeto ainda mostrar só a chave antiga `anon`, ela também funciona, mas o Supabase está substituindo essas chaves pelas publicáveis.

## Passo 4: Informar ao Supabase o endereço do site

Depois de um login com o GitHub, ou ao abrir um link de e-mail, o Supabase devolve o aluno para o site. Por segurança, ele só aceita endereços cadastrados.

1. Abra **Authentication** › **URL Configuration**.
2. Em **Site URL**, coloque o endereço do site no GitHub Pages, **com a barra no fim**:
   `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`
3. Em **Redirect URLs**, clique em **Add URL** e adicione:
   - `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`
   - `http://localhost:8000/` (para testar no seu computador)
4. Clique em **Save**.

## Passo 5: Login com e-mail e senha

1. Abra **Authentication** › **Sign In / Providers** › **Email**.
2. Deixe **Enable Email provider** ligado.
3. **Confirm email:**
   - **Ligado** (recomendado em produção): o aluno precisa clicar no link do e-mail antes do primeiro login. O app já mostra as mensagens certas ("Enviamos um link de confirmação...").
   - **Desligado**: o aluno entra logo depois de se cadastrar. Útil para testar.
4. Em **Minimum password length**, use 8 (o mesmo mínimo que o app pede).

### Atenção: e-mails de verdade exigem um SMTP próprio

O serviço de e-mail que vem com o Supabase serve **só para testes**: ele envia poucos e-mails por hora e **apenas para os membros da sua equipe no Supabase**. Um aluno comum **não receberia** o e-mail de confirmação nem o de "esqueci a senha".

Antes de abrir a trilha para os alunos, faça uma destas opções:

- **Configurar um SMTP próprio** (recomendado). Crie uma conta gratuita num serviço de envio, como Brevo, Resend ou Amazon SES, verifique o seu domínio nele e preencha em **Authentication** › **Emails** › **SMTP Settings** › *Enable custom SMTP* (servidor, porta, usuário, senha e remetente). Depois, ajuste o limite em **Authentication** › **Rate Limits**.
- **Desligar o "Confirm email"** e usar principalmente o login com o GitHub. Nesse caso, o "Esqueci a senha" continua dependendo de e-mail.

Dica: em **Authentication** › **Emails** › **Templates**, você pode traduzir os textos dos e-mails para o português. Com o SMTP padrão, o Supabase não deixa editar os modelos.

## Passo 6: Login com o GitHub

São duas partes: criar um "OAuth App" no GitHub e colar as credenciais no Supabase.

**No Supabase**, primeiro copie o endereço de retorno:

1. **Authentication** › **Sign In / Providers** › **GitHub**.
2. Copie o **Callback URL (for OAuth)**, algo como `https://abcdefghijklmnop.supabase.co/auth/v1/callback`.

**No GitHub:**

1. Abra [github.com/settings/developers](https://github.com/settings/developers) › **OAuth Apps** › **New OAuth App**.
2. Preencha:
   - **Application name:** `Trilha Rust` (aparece na tela de autorização do GitHub)
   - **Homepage URL:** o endereço do site no GitHub Pages
   - **Authorization callback URL:** o *Callback URL* copiado do Supabase
3. Clique em **Register application**.
4. Copie o **Client ID**. Depois clique em **Generate a new client secret** e copie o segredo (ele aparece **uma vez só**).

**De volta ao Supabase**, na mesma tela do GitHub:

1. Ligue **Enable Sign in with GitHub**.
2. Cole o **Client ID** e o **Client Secret**.
3. Clique em **Save**.

> O *Client Secret* fica guardado só no Supabase, nunca no código do site. É o Supabase quem conversa com o GitHub; o site recebe apenas o resultado do login.

## Passo 7: Testar

**No seu computador:**

```bash
cd trilha-rust
python -m http.server 8000
```

Abra `http://localhost:8000/` e confira:

1. Sem entrar, abra uma lição: o conteúdo aparece, e no lugar do quiz aparece o convite "Entre para fazer a trilha".
2. Clique em **Criar conta**, cadastre-se e faça o quiz.
3. Abra **Minha conta** (a sua inicial ou foto, no canto superior direito): o quiz aparece no histórico.
4. No Supabase, abra **Table Editor** › `historico`: a atividade está lá.
5. Abra o site em outro navegador, entre com a mesma conta e veja o mesmo XP.
6. Teste o **Entrar com o GitHub**.

**No GitHub Pages:** publique (veja o README) e repita os testes no endereço real. Se o login com o GitHub voltar para um endereço errado, confira o passo 4.

## Como os dados ficam no banco

**`progresso.dados`** (JSON, uma linha por aluno):

```json
{
  "xp": 340,
  "licoes": { "b01": { "lida": true, "melhor": 0.8, "concluida": true, "tentativas": 2 } },
  "projetos": { "pb01": { "passos": [0, 1, 2], "pagos": [0, 1, 2], "concluido": false } },
  "conquistas": { "primeira_licao": "2026-12-17" },
  "sequencia": { "atual": 3, "melhor": 5, "ultimoDia": "2026-12-17" },
  "atualizadoEm": "2026-12-17T13:05:12.000Z"
}
```

**`historico`** (uma linha por atividade):

| tipo | referencia | xp | detalhes |
| --- | --- | --- | --- |
| `licao_lida` | `b02` | 10 | `{}` |
| `quiz` | `b02` | 135 | `{"certas": 5, "total": 6, "pct": 83}` |
| `passo` | `pb01` | 5 | `{"passo": 3, "total": 6}` |
| `projeto_concluido` | `pb01` | 50 | `{"passos": 6}` |
| `conquista` | `proj1` | 0 | `{}` |

Consultas úteis no **SQL Editor** (com o seu acesso de administrador, que não passa pelo RLS):

```sql
-- Alunos mais ativos nos últimos 7 dias
select p.nome, sum(h.xp) as xp_7_dias, count(*) as atividades
from historico h join perfis p on p.id = h.user_id
where h.criado_em > now() - interval '7 days'
group by p.nome order by xp_7_dias desc limit 10;

-- Lições com mais dificuldade (menor média de acerto no quiz)
select referencia as licao, round(avg((detalhes->>'pct')::int)) as media_pct, count(*) as tentativas
from historico where tipo = 'quiz'
group by referencia having count(*) >= 5 order by media_pct limit 10;
```

## Como a sincronização funciona

- Cada ação do aluno grava **primeiro no aparelho** (funciona offline) e, 1,5 segundo depois, sincroniza: baixa o progresso da conta, **junta** com o local e envia o resultado.
- Juntar significa ficar com o mais avançado de cada informação: o maior XP, as lições concluídas em qualquer aparelho, todos os passos e todas as conquistas. Assim, estudar no celular e no computador nunca apaga nada.
- Ao voltar para o app (outra aba, celular desbloqueado), ele busca novidades de outros aparelhos.
- As atividades do histórico entram numa fila local e vão para o servidor assim que houver internet. Nada se perde offline.
- Quem já usava a versão sem login: no primeiro login, o progresso salvo naquele aparelho é levado para a conta automaticamente.

## Problemas comuns

| Sintoma | Causa provável e solução |
| --- | --- |
| A tela de entrar diz "Login ainda não configurado" | `js/config.js` vazio ou com erro de digitação (passo 3) |
| "E-mail ou senha incorretos" logo após o cadastro | Confirmação de e-mail ligada: o aluno precisa clicar no link do e-mail primeiro |
| O aluno não recebe o e-mail | Falta configurar o SMTP próprio (passo 5) ou o e-mail caiu no spam |
| O GitHub volta para `localhost` ou para uma página 404 | *Site URL* ou *Redirect URLs* errados (passo 4), ou falta a barra no fim do endereço |
| "redirect_uri is not associated with this application" no GitHub | O *Authorization callback URL* do OAuth App não é o do Supabase (passo 6) |
| O link do e-mail diz que expirou | Ele precisa ser aberto **no mesmo navegador** em que o aluno pediu (o login usa PKCE, que guarda um segredo naquele navegador) |
| "permission denied for table progresso" | O `schema.sql` não foi executado, ou foi executado só em parte (passo 2) |
| Projeto do Supabase pausado | No plano gratuito, projetos sem uso por 7 dias são pausados. Reative pelo painel |

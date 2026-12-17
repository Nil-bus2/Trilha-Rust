# Trilha Rust

Curso gamificado de Rust em português do Brasil, em formato PWA (aplicativo web instalável e que funciona offline). São **41 lições** em **4 níveis** (Básico, Médio, Avançado e Expert), seguindo a ordem dos capítulos do livro [The Rust Programming Language, edição experimental da Brown University](https://rust-book.cs.brown.edu/), com **247 perguntas** de quiz e **44 projetos guiados**: 10 por nível para fixar o conteúdo e 4 **projetos finais** profissionais (API com OAuth 2.0, e-commerce, pipeline de ETL e app em WebAssembly).

Não há etapa de build: são arquivos estáticos (HTML, CSS, JavaScript e Markdown) prontos para o GitHub Pages. O **login e o histórico** dos alunos ficam no **Supabase** (veja [SUPABASE.md](SUPABASE.md)): sem login, todo o conteúdo pode ser lido, mas só quem entra faz a trilha.

## Recursos

- **Lições detalhadas** com analogias, tabelas, diagramas de memória (pilha e heap), código com destaque de sintaxe, botão **Copiar** e botão **▶ Rodar** (abre o exemplo no Rust Playground).
- **Selos** nos exemplos: ❌ Não compila, 💥 Entra em pânico. Todo exemplo foi conferido com o compilador Rust 1.97 (edição 2024).
- **Quizzes** no estilo do livro da Brown: "este programa compila?", "o que imprime?", múltipla escolha e completar a lacuna, sempre com explicação.
- **Gamificação**: XP, 9 ranks (de "Ovo de Ferris" a "Lenda do Borrow Checker"), bônus de combo, sequência de dias (🔥), meta diária, 22 conquistas (4 delas de projetos), estrelas por quiz e confete.
- **Projetos guiados**: 10 por nível, cada um com o resultado esperado, o que você vai praticar, passos explicados, o código completo (compilado e testado) e desafios extras. Cada passo tem o botão "Concluí o passo" (+5 XP) e o projeto inteiro vale +50 XP.
- **Projetos finais**: liberados com 70% do Expert. São aplicações completas com várias crates (axum, SQLx, rusqlite, rayon, clap, wasm-bindgen), testes automatizados e o código de cada arquivo. O código dos quatro foi compilado e testado com `cargo test` e `cargo clippy` (sem avisos); no projeto de WebAssembly, a lógica foi testada em Rust nativo, e o `.wasm` é gerado com `wasm-pack` na máquina do aluno.
- **Caderno de erros**: toda pergunta errada vai para uma revisão própria.
- **Desafio relâmpago**: 10 perguntas sorteadas das lições já lidas.
- **Login** com e-mail e senha ou com o GitHub (Supabase Auth, fluxo PKCE), com cadastro, confirmação de e-mail, "esqueci a senha" e exclusão da conta.
- **Modo visitante**: sem login, todas as lições e projetos de todos os níveis podem ser lidos; quizzes, passos, XP, caderno de erros, relâmpago e conquistas pedem login.
- **Progresso na nuvem**: salvo na conta e sincronizado entre aparelhos (celular e computador juntam o progresso sem perder nada). Quem já tinha progresso no aparelho antes do login leva tudo para a conta no primeiro acesso.
- **Histórico do aluno** em "Minha conta": cada lição lida, quiz (com acertos), passo, projeto e conquista, agrupados por dia, com gráfico de XP dos últimos 14 dias. Funciona offline: as atividades ficam numa fila e são enviadas quando a internet volta.
- **Níveis desbloqueáveis**: os quizzes e passos de um nível são liberados com 70% do anterior (ou com o **modo livre** em Ajustes). A leitura é sempre livre.
- **Offline**: service worker guarda o app e as lições; botão para baixar todas de uma vez.
- **Cópia de segurança**: exportar/importar o progresso em arquivo JSON (o importar junta com o da conta).
- Tema claro, escuro ou automático.

## Estrutura dos arquivos

```text
trilha-rust/
├── index.html              ← a página única do app (casca: topo, área de conteúdo, menu inferior)
├── manifest.webmanifest    ← "carteira de identidade" do PWA: nome, ícones, cores, modo tela cheia
├── sw.js                   ← service worker: guarda arquivos para funcionar offline
├── SUPABASE.md             ← passo a passo para ligar o login e o histórico
├── .nojekyll               ← avisa o GitHub Pages para publicar os arquivos como estão
├── css/
│   └── style.css           ← toda a aparência (cores em variáveis, tema claro/escuro)
├── js/
│   ├── config.js           ← endereço e chave publicável do seu projeto Supabase (PREENCHA)
│   ├── conta.js            ← login, sincronização do progresso e fila do histórico
│   ├── vendor/supabase.js  ← biblioteca oficial supabase-js (v2.120.1), copiada para funcionar offline
│   ├── curso.js            ← o SUMÁRIO: níveis, lições, arquivos e links do livro
│   ├── markdown.js         ← transforma as lições .md em HTML e lê os quizzes
│   ├── conteudo.js         ← GERADO: todas as lições e projetos num pacote (para abrir via file://)
│   └── app.js              ← o cérebro: telas, quiz, XP, ranks, conquistas, login, histórico
├── icons/                  ← ícones do app (192, 512, maskable e Apple)
├── supabase/
│   └── schema.sql          ← tabelas, regras de segurança (RLS) e gatilhos: rode no SQL Editor do Supabase
├── licoes/
│   ├── basico/   (8 lições  + projetos/pb01–pb10)
│   ├── medio/    (13 lições + projetos/pm01–pm10)
│   ├── avancado/ (10 lições + projetos/pa01–pa10)
│   ├── expert/   (10 lições + projetos/pe01–pe10)
│   └── finais/   (projetos/pf01–pf04)
└── ferramentas/
    ├── empacotar.js        ← gera o js/conteudo.js a partir dos .md
    ├── validar.js          ← confere o formato das lições, quizzes e projetos (e se o pacote está em dia)
    ├── compilar.py         ← compila cada exemplo Rust (também os projetos, rodando seus testes) e confere selos e respostas
    └── testes/
        ├── testar_banco.mjs    ← testa o schema.sql e o RLS num PostgreSQL local (PGlite)
        ├── testar_conta.py     ← testa login, visitante, sincronização e histórico no navegador (Playwright)
        └── mock-supabase.js    ← Supabase simulado usado pelo teste acima
```

### Por que cada escolha

- **JavaScript puro, sem framework**: nada para instalar ou compilar; o GitHub Pages serve os arquivos direto.
- **Lições em Markdown**: fáceis de ler e editar em qualquer editor, separadas do código do app.
- **Roteamento com `#/`** (ex.: `#/licao/m01`): funciona no GitHub Pages sem configuração de servidor, inclusive em subpastas.
- **Caminhos relativos** (`./sw.js`, `licoes/...`): o app funciona tanto em `usuario.github.io` quanto em `usuario.github.io/nome-do-repositorio/`.
- **Supabase para login e dados**: o GitHub Pages só serve arquivos; o Supabase oferece login (e-mail e GitHub) e PostgreSQL com acesso direto do navegador. A segurança fica no banco (Row Level Security), por isso a chave publicável pode ficar no código.
- **`conta.js` separado**: o resto do app não conhece o Supabase, só o objeto `Conta`. Trocar de provedor no futuro mexe em um arquivo.
- **Primeiro no aparelho, depois na nuvem**: cada ação grava localmente na hora (funciona offline) e sincroniza logo depois. Nada trava esperando a rede.

## Publicando no GitHub Pages (passo a passo)

1. Crie um repositório novo no GitHub, por exemplo `trilha-rust` (público, para usar o Pages gratuito).
2. Envie os arquivos. Pelo terminal, dentro da pasta descompactada:

   ```bash
   git init
   git add .
   git commit -m "Trilha Rust: primeira versão"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/trilha-rust.git
   git push -u origin main
   ```

   Sem terminal: na página do repositório, clique em **Add file → Upload files** e arraste o **conteúdo** da pasta (não a pasta em si).
3. No repositório: **Settings → Pages**. Em *Build and deployment*, escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e clique em **Save**.
4. Aguarde 1 ou 2 minutos. O endereço aparece no topo da página de Pages: `https://SEU_USUARIO.github.io/trilha-rust/`.
5. Siga o [SUPABASE.md](SUPABASE.md) para ligar o login (criar o projeto, rodar o `schema.sql`, preencher `js/config.js`, cadastrar o endereço do site e o login do GitHub). Sem isso, o site funciona só no modo visitante.
6. No celular, abra o endereço e use **Instalar app** (Android/Chrome) ou **Compartilhar → Adicionar à Tela de Início** (iPhone/Safari).

## Testando no seu computador

Dá para abrir o `index.html` com dois cliques para **ler** o conteúdo: nesse modo (`file:///...`) o navegador proíbe o JavaScript de ler os arquivos `.md`, então o app lê as lições do pacote `js/conteudo.js`. O login, o modo offline e a instalação como app precisam de um endereço `http://`. Para testar tudo como no GitHub Pages, use um servidor local (e cadastre `http://localhost:8000/` nas *Redirect URLs* do Supabase):

```bash
python -m http.server 8000
# abra http://localhost:8000
```

## Atualizando o app depois de publicado

Sempre que mudar arquivos, abra `sw.js` e **aumente a versão**:

```js
const VERSAO = "trilha-rust-v5";   // era v4
```

Isso faz os aparelhos dos alunos baixarem os arquivos novos. O app avisa "Nova versão disponível".

## Como escrever ou editar uma lição

1. Crie o arquivo em `licoes/<nivel>/`, por exemplo `licoes/medio/m14-nova.md`.
2. Registre a lição em `js/curso.js`, dentro do nível certo:

   ```js
   { id: "m14", titulo: "Minha nova lição", arquivo: "medio/m14-nova.md", livro: "ch08-00-common-collections.html" },
   ```

3. Escreva o conteúdo em Markdown. Recursos extras:

   | Escrita | Resultado |
   | --- | --- |
   | ` ```rust ` | Código Rust com destaque, Copiar e ▶ Rodar (se tiver `fn main`) |
   | ` ```rust,erro ` | Selo ❌ Não compila |
   | ` ```rust,panic ` | Selo 💥 Entra em pânico |
   | ` ```rust,sem-play ` | Sem o botão ▶ Rodar |
   | ` ```rust,externo ` / `,nocheck` | O verificador não tenta compilar (usa crates externas / é um trecho) |
   | `> [!DICA]` (também `ATENCAO`, `ANALOGIA`, `PORQUE`, `RESUMO`, `DESAFIO`, `CURIOSIDADE`) | Caixa de destaque colorida |
   | Linhas começando com `<` | HTML direto (usado nos diagramas de memória com as classes `mem`, `frame`, `slot`, `caixa-heap`) |

4. No fim, escreva o quiz depois da linha `=== QUIZ ===`:

   ````text
   === QUIZ ===

   @@ Este programa compila?
   ```rust
   fn main() { let x = 5; x = 6; }
   ```
   - [ ] Sim
   - [x] Não: x é imutável
   > Explicação mostrada depois da resposta.

   @@ Complete a palavra que torna uma variável mutável:
   = mut
   > Respostas aceitas ficam depois do "=", separadas por "|".
   ````

5. Confira com as ferramentas (precisa de Node e, para compilar, do Rust instalado):

   ```bash
   node ferramentas/empacotar.js .   # atualiza o js/conteudo.js (sempre que mudar um .md)
   node ferramentas/validar.js .
   python ferramentas/compilar.py .
   ```

## Como escrever ou editar um projeto

1. Crie `licoes/<nivel>/projetos/<id>.md` e registre em `js/curso.js`, no array `projetos` do nível (os projetos finais ficam em `self.FINAIS`, no fim do mesmo arquivo):

   ```js
   { id: "pm11", titulo: "Meu projeto", arquivo: "medio/projetos/pm11.md", usa: "m03–m05" },
   ```

2. Siga esta estrutura (o `validar.js` exige pelo menos 4 passos e o código completo):

   ````text
   Introdução: o que vamos construir e por quê.

   **O resultado final:**

   ```text
   (saída real do programa)
   ```

   **Você vai praticar:** lista dos conceitos.

   ## Passo 1: Título do passo
   Explicação, trechos de código e caixas [!DICA], [!PORQUE]...

   ## Passo 2: ...

   ## Código completo
   ```rust
   (programa inteiro, que compila; um mod tests com #[cfg(test)] é executado pelo compilar.py)
   ```

   ## Desafios extras
   - ...
   ````

3. Cada título `## Passo N` ganha automaticamente o botão "Concluí o passo N" no app. Use `,nocheck` nos trechos parciais dos passos e `,externo` em projetos com crates (Tokio, rand).

## Créditos

A estrutura e a ordem dos assuntos seguem o livro *The Rust Programming Language* (Steve Klabnik, Carol Nichols e Chris Krycho, com a comunidade Rust) na edição experimental da Brown University (Will Crichton, Gavin Gray e Shriram Krishnamurthi). Os textos, exemplos e quizzes deste app foram escritos em português especialmente para ele. Cada lição traz o link para o capítulo original, em inglês.

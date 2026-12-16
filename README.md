# Trilha Rust

Curso gamificado de Rust em português do Brasil, em formato PWA (aplicativo web instalável e que funciona offline). São **41 lições** em **4 níveis** (Básico, Médio, Avançado e Expert), seguindo a ordem dos capítulos do livro [The Rust Programming Language, edição experimental da Brown University](https://rust-book.cs.brown.edu/), com **247 perguntas** de quiz.

Não há etapa de build: são arquivos estáticos (HTML, CSS, JavaScript e Markdown) prontos para o GitHub Pages.

## Recursos

- **Lições detalhadas** com analogias, tabelas, diagramas de memória (pilha e heap), código com destaque de sintaxe, botão **Copiar** e botão **▶ Rodar** (abre o exemplo no Rust Playground).
- **Selos** nos exemplos: ❌ Não compila, 💥 Entra em pânico. Todo exemplo foi conferido com o compilador Rust 1.97 (edição 2024).
- **Quizzes** no estilo do livro da Brown: "este programa compila?", "o que imprime?", múltipla escolha e completar a lacuna, sempre com explicação.
- **Gamificação**: XP, 9 ranks (de "Ovo de Ferris" a "Lenda do Borrow Checker"), bônus de combo, sequência de dias (🔥), meta diária, 18 conquistas, estrelas por quiz e confete.
- **Caderno de erros**: toda pergunta errada vai para uma revisão própria.
- **Desafio relâmpago**: 10 perguntas sorteadas das lições já lidas.
- **Níveis desbloqueáveis** (70% do nível anterior) ou **modo livre** em Ajustes.
- **Offline**: service worker guarda o app e as lições; botão para baixar todas de uma vez.
- **Progresso** salvo no navegador, com exportar/importar em arquivo JSON.
- Tema claro, escuro ou automático.

## Estrutura dos arquivos

```text
trilha-rust/
├── index.html              ← a página única do app (casca: topo, área de conteúdo, menu inferior)
├── manifest.webmanifest    ← "carteira de identidade" do PWA: nome, ícones, cores, modo tela cheia
├── sw.js                   ← service worker: guarda arquivos para funcionar offline
├── .nojekyll               ← avisa o GitHub Pages para publicar os arquivos como estão
├── css/
│   └── style.css           ← toda a aparência (cores em variáveis, tema claro/escuro)
├── js/
│   ├── curso.js            ← o SUMÁRIO: níveis, lições, arquivos e links do livro
│   ├── markdown.js         ← transforma as lições .md em HTML e lê os quizzes
│   └── app.js              ← o cérebro: telas, quiz, XP, ranks, conquistas, progresso
├── icons/                  ← ícones do app (192, 512, maskable e Apple)
├── licoes/
│   ├── basico/   (8 lições)
│   ├── medio/    (13 lições)
│   ├── avancado/ (10 lições)
│   └── expert/   (10 lições)
└── ferramentas/
    ├── validar.js          ← confere o formato de todas as lições e quizzes
    └── compilar.py         ← compila cada exemplo Rust e confere os selos e as respostas
```

### Por que cada escolha

- **JavaScript puro, sem framework**: nada para instalar ou compilar; o GitHub Pages serve os arquivos direto.
- **Lições em Markdown**: fáceis de ler e editar em qualquer editor, separadas do código do app.
- **Roteamento com `#/`** (ex.: `#/licao/m01`): funciona no GitHub Pages sem configuração de servidor, inclusive em subpastas.
- **Caminhos relativos** (`./sw.js`, `licoes/...`): o app funciona tanto em `usuario.github.io` quanto em `usuario.github.io/nome-do-repositorio/`.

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
5. No celular, abra o endereço e use **Instalar app** (Android/Chrome) ou **Compartilhar → Adicionar à Tela de Início** (iPhone/Safari).

## Testando no seu computador

O service worker não funciona abrindo o `index.html` com dois cliques (`file://`). Use um servidor local:

```bash
python -m http.server 8000
# abra http://localhost:8000
```

## Atualizando o app depois de publicado

Sempre que mudar arquivos, abra `sw.js` e **aumente a versão**:

```js
const VERSAO = "trilha-rust-v2";   // era v1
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
   node ferramentas/validar.js .
   python ferramentas/compilar.py .
   ```

## Créditos

A estrutura e a ordem dos assuntos seguem o livro *The Rust Programming Language* (Steve Klabnik, Carol Nichols e Chris Krycho, com a comunidade Rust) na edição experimental da Brown University (Will Crichton, Gavin Gray e Shriram Krishnamurthi). Os textos, exemplos e quizzes deste app foram escritos em português especialmente para ele. Cada lição traz o link para o capítulo original, em inglês.

Até agora o Cargo foi usado para `new`, `build`, `run` e `test`. Ele faz bem mais: perfis de compilação, documentação, publicação de bibliotecas, projetos com várias crates e instalação de ferramentas. Esta lição é o "manual do chefe de cozinha".

## Perfis de compilação

Um **perfil** é um conjunto de opções de compilação. Os dois principais:

| Perfil | Ativado por | Otimização padrão | Para quê |
| --- | --- | --- | --- |
| `dev` | `cargo build`, `cargo run` | `opt-level = 0` | Compilar rápido enquanto desenvolve; inclui verificação de estouro de inteiros |
| `release` | `cargo build --release` | `opt-level = 3` | Programa final, o mais rápido possível |

Você pode personalizar no `Cargo.toml`:

```toml
[profile.dev]
opt-level = 1        # um pouco de otimização mesmo em desenvolvimento

[profile.release]
lto = true           # otimização entre crates: binário menor e mais rápido
codegen-units = 1    # compila mais devagar, otimiza melhor
panic = "abort"      # em pânico, encerra sem desfazer a pilha (binário menor)
```

## Documentação que vira site

Comentários `///` documentam o item seguinte e aceitam Markdown:

````rust,lib
/// Soma um ao número informado.
///
/// # Exemplos
///
/// ```
/// let resultado = minha_crate::mais_um(5);
/// assert_eq!(resultado, 6);
/// ```
///
/// # Pânico
///
/// Esta função nunca entra em pânico.
pub fn mais_um(x: i32) -> i32 {
    x + 1
}
````

Seções comuns: `# Exemplos`, `# Pânico` (quando entra em pânico), `# Erros` (que erros devolve), `# Segurança` (para funções `unsafe`).

Para documentar o **módulo ou crate inteiro**, use `//!` no início do arquivo:

```rust,lib
//! # Minha Crate
//!
//! Ferramentas para cálculos divertidos.
```

| Comando | Faz |
| --- | --- |
| `cargo doc --open` | Gera a documentação (sua e das dependências) e abre no navegador |
| `cargo test` | Também roda os exemplos da documentação |

## Organizando a API pública com `pub use`

A estrutura interna de módulos pode ser profunda, mas quem usa sua crate não precisa saber disso:

```rust,lib
pub mod tipos {
    pub mod cores {
        #[derive(Debug)]
        pub enum CorPrimaria { Vermelho, Amarelo, Azul }
    }
}

// Reexporta no topo da crate: o usuário escreve minha_crate::CorPrimaria
pub use tipos::cores::CorPrimaria;
```

## Publicando no crates.io

1. Crie uma conta em [crates.io](https://crates.io) (entrando com o GitHub) e gere um token em *Account Settings*.
2. `cargo login` e cole o token (ele fica salvo em `~/.cargo/credentials.toml`; trate-o como senha).
3. Preencha os metadados obrigatórios no `Cargo.toml`:

```toml
[package]
name = "adivinha_rs"            # precisa ser único no crates.io
version = "0.1.0"
edition = "2024"
description = "Um jogo de adivinhação divertido."
license = "MIT OR Apache-2.0"   # identificador SPDX
```

4. `cargo publish`.

> [!ATENCAO]
> Uma publicação é **permanente**: o código de uma versão nunca pode ser apagado nem alterado, para não quebrar quem depende dela. Para corrigir, publique uma nova versão. Para desencorajar o uso de uma versão com problema, use `cargo yank --vers 0.1.0` (projetos existentes continuam funcionando; novos não a escolhem).

### Versões semânticas

O Cargo usa **SemVer**: `MAIOR.MENOR.CORREÇÃO`.

| Mudança | Exemplo | Quando |
| --- | --- | --- |
| CORREÇÃO | 1.4.2 → 1.4.3 | Correções sem mudar a API |
| MENOR | 1.4.3 → 1.5.0 | Recursos novos, compatíveis |
| MAIOR | 1.5.0 → 2.0.0 | Mudanças incompatíveis |

No `Cargo.toml`, `rand = "0.10"` significa "qualquer versão compatível com 0.10", e o `Cargo.lock` fixa a exata. `cargo update` atualiza para a mais nova compatível.

## Workspaces: várias crates num projeto

Projetos grandes são divididos em várias crates que compartilham um único `Cargo.lock` e uma única pasta `target/`:

```text
loja/
├── Cargo.toml          ← o workspace
├── Cargo.lock
├── app/                ← crate binária
│   ├── Cargo.toml
│   └── src/main.rs
└── calculos/           ← crate biblioteca
    ├── Cargo.toml
    └── src/lib.rs
```

```toml
# loja/Cargo.toml
[workspace]
resolver = "3"
members = ["app", "calculos"]
```

```toml
# loja/app/Cargo.toml
[dependencies]
calculos = { path = "../calculos" }   # dependência local, por caminho
```

| Comando | Faz |
| --- | --- |
| `cargo build` (na raiz) | Compila todas as crates |
| `cargo run -p app` | Roda a crate `app` |
| `cargo test -p calculos` | Testa só `calculos` |

## Instalando ferramentas: `cargo install`

Crates binárias publicadas podem ser instaladas como programas:

```bash
cargo install ripgrep      # instala o comando "rg", um grep muito rápido
```

Os executáveis vão para `~/.cargo/bin`, que precisa estar no `PATH` (o `rustup` já configura isso).

## Comandos extras

Qualquer executável chamado `cargo-algo` no `PATH` vira o subcomando `cargo algo`. Ferramentas oficiais muito úteis:

| Comando | Para quê |
| --- | --- |
| `cargo fmt` | Formata o código no estilo padrão da comunidade |
| `cargo clippy` | Centenas de verificações extras ("lints") que sugerem código mais idiomático |
| `cargo fix` | Aplica automaticamente correções sugeridas pelo compilador |
| `cargo tree` | Mostra a árvore de dependências |
| `cargo add` / `cargo remove` | Adiciona / remove dependências |

> [!DICA]
> Rode `cargo fmt` e `cargo clippy` antes de cada commit. O Clippy é um dos melhores professores de Rust: ele explica **por que** sugere cada mudança, com link para a documentação.

> [!RESUMO]
> - Perfis `dev` e `release`, personalizáveis em `[profile.*]`.
> - `///` documenta itens, `//!` documenta módulos; exemplos viram testes.
> - `pub use` organiza a API pública.
> - `cargo publish` é permanente; use SemVer e `cargo yank` se preciso.
> - Workspaces agrupam crates com um `Cargo.lock` e um `target/` em comum.
> - `cargo install`, `fmt`, `clippy`, `tree` completam o kit.

=== QUIZ ===

@@ Qual perfil é usado por `cargo build --release`?
- [ ] `dev`
- [x] `release`
- [ ] `test`
- [ ] `bench`
> `--release` ativa o perfil `release`, com `opt-level = 3` por padrão.

@@ O que `cargo yank --vers 1.0.1` faz?
- [ ] Apaga o código da versão 1.0.1 do crates.io
- [x] Impede que novos projetos passem a depender da 1.0.1, sem quebrar os que já a usam
- [ ] Publica a versão 1.0.1
- [ ] Atualiza a dependência para 1.0.1
> Publicações são permanentes; o `yank` apenas desencoraja o uso daquela versão.

@@ Qual tipo de comentário documenta o módulo ou a crate inteira, no topo do arquivo?
= //!
> `//!` documenta o item que **contém** o comentário; `///` documenta o item **seguinte**.

@@ Pela versão semântica, uma mudança que quebra a compatibilidade da API em `2.3.1` deve gerar qual versão?
- [ ] `2.3.2`
- [ ] `2.4.0`
- [x] `3.0.0`
- [ ] `2.3.1-novo`
> Mudanças incompatíveis aumentam o número MAIOR.

@@ Num workspace, o que as crates compartilham?
- [ ] Apenas o código-fonte
- [x] Um único `Cargo.lock` e uma única pasta `target/`
- [ ] Um único arquivo `main.rs`
- [ ] Nada
> Isso garante versões consistentes de dependências e evita recompilar a mesma dependência várias vezes.

@@ Qual ferramenta sugere melhorias de estilo e de idiomas no código Rust?
- [ ] `cargo fmt`
- [x] `cargo clippy`
- [ ] `cargo tree`
- [ ] `cargo doc`
> O `cargo fmt` só formata (espaços, quebras de linha); o Clippy analisa o código e sugere mudanças.

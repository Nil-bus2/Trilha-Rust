Rust é uma linguagem de programação criada para ser **rápida como C** e **segura como as linguagens modernas**, ao mesmo tempo. Nesta primeira lição você instala tudo, entende quem é quem nas ferramentas e roda seu primeiro programa.

> [!ANALOGIA]
> Pense numa cozinha profissional. Você escreve a receita (o código), um **fiscal** muito exigente confere cada linha antes de liberar o fogão (o **compilador**), e um **chefe de cozinha** organiza ingredientes, utensílios e etapas (o **Cargo**). No começo o fiscal parece chato. Com o tempo você percebe que ele evita incêndios.

## O que vamos instalar

| Ferramenta | O que faz | Analogia |
| --- | --- | --- |
| `rustup` | Instala e atualiza o Rust | O caminhão que entrega e reforma a cozinha |
| `rustc` | O compilador: transforma código em programa | O fiscal que confere a receita |
| `cargo` | Cria projetos, compila, roda testes e baixa bibliotecas | O chefe de cozinha |
| `rust-analyzer` | Extensão do editor que aponta erros enquanto você digita | O assistente que lê por cima do seu ombro |

## Instalação passo a passo

**Windows**

1. Acesse [rustup.rs](https://rustup.rs) e baixe o `rustup-init.exe`.
2. Execute. Se aparecer o pedido das *Visual Studio C++ Build Tools*, aceite: o Rust usa o "montador" (linker) delas para gerar o `.exe` final.
3. Escolha a instalação padrão (opção 1).
4. Feche e abra o terminal de novo, para ele enxergar os comandos novos.

**macOS e Linux**

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

**Confirme a instalação:**

```bash
rustc --version   # mostra a versão do compilador
cargo --version   # mostra a versão do Cargo
rustup update     # atualiza tudo para a versão estável mais nova
rustup doc        # abre a documentação oficial, que funciona offline
```

> [!DICA]
> Instale o [VS Code](https://code.visualstudio.com) e, dentro dele, a extensão **rust-analyzer**. Ela mostra os erros em tempo real, completa nomes e exibe o tipo de cada variável. Sem computador agora? Use o botão **▶ Rodar** dos exemplos deste app: ele abre o código no Rust Playground, direto no navegador.

## Seu primeiro programa só com o rustc

Crie uma pasta `projetos`, dentro dela um arquivo chamado `main.rs` (arquivos Rust terminam em `.rs`) e escreva:

```rust
fn main() {
    println!("Olá, mundo!");
}
```

No terminal, dentro da pasta:

```bash
rustc main.rs     # compila: gera "main" (Linux/macOS) ou "main.exe" (Windows)
./main            # executa (no Windows: .\main.exe)
```

Repare que são **dois passos separados**: compilar e executar. Rust é uma linguagem **compilada antecipadamente** (*ahead-of-time*): o arquivo executável gerado roda em outro computador igual ao seu mesmo sem o Rust instalado. Em linguagens como Python, você precisa do interpretador instalado para rodar o programa.

## O jeito profissional: Cargo

O `rustc` sozinho serve para arquivos soltos. Projetos de verdade usam o Cargo, que cria a estrutura, gerencia dependências e compila tudo na ordem certa.

```bash
cargo new ola_cargo
cd ola_cargo
```

O Cargo criou:

```text
ola_cargo/
├── Cargo.toml     ← ficha do projeto (nome, versão, dependências)
├── .gitignore     ← o Cargo já inicia um repositório Git
└── src/
    └── main.rs    ← o código fica SEMPRE dentro de src/
```

O `Cargo.toml` usa o formato TOML (pares `chave = valor` agrupados em seções):

```toml
[package]
name = "ola_cargo"
version = "0.1.0"
edition = "2024"    # a "edição" do Rust: um conjunto de regras da linguagem

[dependencies]      # aqui entram as bibliotecas (crates) que você usar
```

> [!PORQUE]
> **Por que existe "edition"?** O Rust evolui sem quebrar programas antigos. A cada três anos sai uma edição (2015, 2018, 2021, 2024) que pode mudar pequenas regras. Projetos de edições diferentes continuam funcionando juntos. Projetos novos usam a mais recente.

## Os comandos que você vai usar todo dia

| Comando | O que faz | Onde fica o resultado |
| --- | --- | --- |
| `cargo build` | Compila em modo de desenvolvimento (rápido para compilar, sem otimizações) | `target/debug/` |
| `cargo run` | Compila (se algo mudou) e executa | — |
| `cargo check` | Só verifica erros, sem gerar o executável; é o mais rápido | — |
| `cargo build --release` | Compila com otimizações máximas, para usar de verdade | `target/release/` |

O Cargo é esperto: se nada mudou desde a última compilação, `cargo run` pula direto para a execução. Ele também cria o arquivo `Cargo.lock`, que registra as versões exatas das dependências usadas, para que o projeto compile igual em qualquer máquina.

> [!RESUMO]
> - `rustup` instala; `rustc` compila; `cargo` gerencia projetos.
> - Código fica em `src/main.rs`; a ficha do projeto em `Cargo.toml`.
> - Use `cargo check` enquanto escreve, `cargo run` para testar e `cargo build --release` para a versão final.

> [!DESAFIO]
> Crie um projeto com `cargo new desafio1`, troque a mensagem por três linhas sobre você e rode com `cargo run`. Depois rode `cargo build --release` e encontre o executável dentro de `target/release/`.

=== QUIZ ===

@@ Qual ferramenta transforma o seu código Rust em um programa executável?
- [ ] `rustup`
- [x] `rustc`
- [ ] `rust-analyzer`
- [ ] `Cargo.toml`
> O `rustc` é o compilador. O `rustup` instala e atualiza o Rust; o `rust-analyzer` ajuda no editor; o `Cargo.toml` é só um arquivo de configuração. Quando você usa `cargo build`, o Cargo chama o `rustc` por baixo dos panos.

@@ Em um projeto criado com `cargo new`, onde fica o arquivo com a função `main`?
- [ ] Na raiz do projeto, como `main.rs`
- [x] Em `src/main.rs`
- [ ] Em `target/main.rs`
- [ ] Dentro do `Cargo.toml`
> O Cargo espera o código dentro de `src/`. A pasta `target/` é gerada pela compilação e guarda os executáveis, nunca o código-fonte.

@@ Qual comando verifica se o código compila, sem gerar o executável, e por isso é o mais rápido?
= cargo check
> `cargo check` faz todas as verificações do compilador mas pula a geração do binário. É ótimo para usar o tempo todo enquanto você escreve.

@@ Você vai entregar o programa para os usuários. Qual comando usar?
- [ ] `cargo run`
- [ ] `cargo build`
- [x] `cargo build --release`
- [ ] `cargo check`
> O modo `--release` liga as otimizações: compila mais devagar, mas o programa final roda muito mais rápido. O resultado fica em `target/release/`.

@@ Um amigo sem Rust instalado pode rodar o executável que você compilou (no mesmo sistema operacional)?
- [x] Sim, porque Rust é compilado antecipadamente e o executável é independente
- [ ] Não, ele precisa instalar o `rustc` para interpretar o programa
- [ ] Só se ele também tiver o `Cargo.toml`
> Rust é uma linguagem compilada *ahead-of-time*. O executável contém tudo o que precisa para rodar naquele sistema operacional, sem exigir o Rust instalado.

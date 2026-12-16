Programas crescem. Um arquivo `main.rs` com duas mil linhas vira um quarto bagunçado. Rust tem um **sistema de módulos** para organizar código, esconder detalhes internos e reaproveitar bibliotecas. Nesta lição você aprende as quatro peças: **pacotes**, **crates**, **módulos** e **caminhos**.

> [!ANALOGIA]
> Pense numa empresa. O **pacote** é o prédio. Cada **crate** é uma empresa dentro dele. Os **módulos** são os departamentos, com salas públicas (recepção) e privadas (contabilidade). O **caminho** é o endereço interno: "Empresa → Financeiro → Sala de pagamentos".

## Pacotes e crates

| Termo | O que é |
| --- | --- |
| **Crate** | A menor unidade que o compilador compila de uma vez. Pode ser **binária** (gera um executável, tem `main`) ou **biblioteca** (não tem `main`; oferece código para outros usarem) |
| **Raiz da crate** | O arquivo por onde o compilador começa: `src/main.rs` (binária) ou `src/lib.rs` (biblioteca) |
| **Pacote** | Um ou mais crates com um `Cargo.toml`. Pode ter **no máximo uma** biblioteca e quantas binárias quiser |

```text
meu_pacote/
├── Cargo.toml
└── src/
    ├── main.rs        ← crate binária "meu_pacote"
    ├── lib.rs         ← crate biblioteca "meu_pacote"
    └── bin/
        └── extra.rs   ← outra crate binária, chamada "extra"
```

Um padrão comum: colocar quase toda a lógica em `lib.rs` e deixar `main.rs` bem curto, só chamando a biblioteca. Assim a lógica pode ser testada e reutilizada.

## Módulos: organizando e escondendo

`mod` cria um módulo. Por padrão, **tudo é privado**: só o próprio módulo (e seus filhos) enxerga.

```rust
mod restaurante {
    pub mod salao {                         // pub: visível de fora
        pub fn receber_cliente() {
            println!("Bem-vindo!");
            super::cozinha::preparar();     // super = o módulo pai
        }
    }

    mod cozinha {                           // privado: o cliente não entra na cozinha
        pub fn preparar() {
            println!("Preparando o prato...");
        }
    }
}

fn main() {
    restaurante::salao::receber_cliente();     // caminho relativo
    crate::restaurante::salao::receber_cliente(); // caminho absoluto, a partir da raiz
    // restaurante::cozinha::preparar();        // erro: o módulo cozinha é privado
}
```

A árvore de módulos desse exemplo:

```text
crate
└── restaurante
    ├── salao (pub)
    │   └── receber_cliente (pub)
    └── cozinha (privado)
        └── preparar (pub, mas só visível para quem enxerga "cozinha")
```

> [!PORQUE]
> **Por que privado por padrão?** Para você poder mudar o funcionamento interno sem quebrar quem usa seu código. O que é `pub` vira uma **promessa** pública; o resto é detalhe que você pode reescrever à vontade.

### Regras de privacidade

- Filhos enxergam tudo dos pais (mesmo privado). Pais **não** enxergam o privado dos filhos.
- Tornar um módulo `pub` não torna seu conteúdo público: cada item precisa do seu `pub`.
- Em **structs**, cada campo é privado por padrão, mesmo com a struct `pub`.
- Em **enums**, se o enum é `pub`, todas as variantes são públicas.

```rust
mod cafeteria {
    pub struct Cafe {
        pub tamanho: String,     // o cliente pode escolher
        grao: String,            // segredo da casa: privado
    }

    impl Cafe {
        pub fn novo(tamanho: &str) -> Cafe {   // construtor público é obrigatório,
            Cafe {                              // porque de fora ninguém consegue preencher "grao"
                tamanho: String::from(tamanho),
                grao: String::from("arábica"),
            }
        }
    }

    pub enum Leite { Integral, Vegetal }       // variantes públicas automaticamente
}

fn main() {
    let mut c = cafeteria::Cafe::novo("médio");
    c.tamanho = String::from("grande");         // ok: campo público
    // println!("{}", c.grao);                  // erro: campo privado
    let _l = cafeteria::Leite::Vegetal;
}
```

## `use`: atalhos para caminhos longos

```rust
mod frente {
    pub mod recepcao {
        pub fn atender() { println!("Atendendo"); }
    }
}

use crate::frente::recepcao;          // traz o módulo para o escopo
use std::collections::HashMap;        // traz um tipo da biblioteca padrão
use std::fmt::Result;
use std::io::Result as IoResult;      // "as" renomeia para evitar conflito
use std::cmp::{Ordering, max};        // vários itens do mesmo caminho

fn main() {
    recepcao::atender();
    let mut m: HashMap<&str, i32> = HashMap::new();
    m.insert("a", max(1, 2));
    let _o = Ordering::Less;
    let _r: Result = Ok(());
    let _i: IoResult<()> = Ok(());
    println!("{:?}", m);
}
```

**Convenção idiomática:**

- Para **funções**, traga o módulo pai e chame `modulo::funcao()`. Assim fica claro que a função não é local.
- Para **structs, enums e traits**, traga o próprio item: `use std::collections::HashMap;` e use `HashMap` direto.

Outros recursos de `use`:

| Forma | Significa |
| --- | --- |
| `use a::b::{self, C};` | Traz `b` e também `b::C` |
| `use std::collections::*;` | Traz tudo que é público (use com moderação) |
| `pub use a::b::Item;` | **Reexporta**: quem usa seu módulo enxerga `Item` como se fosse seu |

## Separando módulos em arquivos

Quando um módulo cresce, mova-o para um arquivo próprio. Em `src/main.rs` (ou `lib.rs`), declare só o nome:

```rust,nocheck,sem-play
// src/main.rs
mod jogo;                 // o Rust procura src/jogo.rs (ou src/jogo/mod.rs)

fn main() {
    jogo::iniciar();
}
```

```rust,nocheck
// src/jogo.rs
pub mod placar;           // procura src/jogo/placar.rs

pub fn iniciar() {
    println!("Jogo iniciado! Pontos: {}", placar::inicial());
}
```

```rust,nocheck
// src/jogo/placar.rs
pub fn inicial() -> u32 { 0 }
```

```text
src/
├── main.rs
├── jogo.rs
└── jogo/
    └── placar.rs
```

> [!ATENCAO]
> `mod jogo;` **declara** o módulo e é escrito **uma única vez** na árvore, no arquivo pai. Para usar o módulo em outros lugares, use `use crate::jogo;`. `mod` não é um "include": escrever `mod jogo;` em dois arquivos cria dois módulos diferentes.

## Bibliotecas externas

Para usar uma crate de [crates.io](https://crates.io), adicione-a no `Cargo.toml` (ou com `cargo add nome`) e traga com `use`:

```toml
[dependencies]
rand = "0.10"
```

A biblioteca padrão (`std`) também é uma crate externa, mas vem com o Rust, então não precisa ser listada no `Cargo.toml`.

> [!RESUMO]
> - Pacote = `Cargo.toml` + crates. Crate binária tem `main`; biblioteca começa em `lib.rs`.
> - `mod` cria módulos; tudo é privado por padrão; `pub` torna público.
> - Caminhos: `crate::` (absoluto), `super::` (pai), `self::` (atual).
> - `use` cria atalhos; `as` renomeia; `pub use` reexporta.
> - `mod nome;` carrega o módulo de `nome.rs` ou `nome/mod.rs`.

=== QUIZ ===

@@ Qual arquivo é a raiz de uma crate biblioteca?
- [ ] `src/main.rs`
- [x] `src/lib.rs`
- [ ] `Cargo.toml`
- [ ] `src/mod.rs`
> Bibliotecas começam em `src/lib.rs`; binárias, em `src/main.rs`.

@@ Este programa compila?
```rust
mod banco {
    fn saldo() -> u32 { 100 }
}

fn main() {
    println!("{}", banco::saldo());
}
```
- [ ] Sim, imprime `100`
- [x] Não: `saldo` é privada
> Itens são privados por padrão. Seria preciso `pub fn saldo()`.

@@ Uma `pub struct` tem um campo sem `pub`. Código fora do módulo pode criar essa struct com a sintaxe `Tipo { ... }`?
- [ ] Sim, sempre
- [x] Não, porque não consegue preencher o campo privado; o módulo precisa oferecer um construtor público
- [ ] Sim, desde que use `unsafe`
> Por isso structs com campos privados costumam ter uma função `pub fn new(...)`.

@@ Qual palavra começa um caminho a partir do módulo pai?
= super
> `super::item` sobe um nível na árvore de módulos, como `..` em pastas.

@@ Qual é o uso idiomático para chamar a função `ler` do módulo `std::fs`?
- [x] `use std::fs;` e chamar `fs::ler(...)`
- [ ] `use std::fs::ler;` e chamar `ler(...)`
- [ ] Não usar `use`: escrever sempre o caminho inteiro
- [ ] `mod std::fs;`
> Para funções, a convenção é trazer o módulo pai: o leitor vê de onde a função vem. (A função real se chama `read_to_string`; `ler` é só um exemplo.)

@@ O que `pub use crate::interno::Ferramenta;` faz?
- [ ] Torna o módulo `interno` público
- [x] Reexporta `Ferramenta`, para que quem usa este módulo a acesse diretamente por aqui
- [ ] Copia o código de `Ferramenta`
- [ ] Nada: `pub` não é permitido com `use`
> Reexportar permite oferecer uma API pública organizada, diferente da estrutura interna de pastas.

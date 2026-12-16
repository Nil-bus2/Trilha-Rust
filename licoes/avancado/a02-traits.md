Um **trait** define um **comportamento** que vários tipos podem ter. É a forma do Rust de dizer "qualquer coisa que saiba fazer X". Traits são parecidos com as **interfaces** de outras linguagens, com alguns superpoderes a mais.

> [!ANALOGIA]
> Um trait é um **contrato** ou uma **tomada padrão**. Não importa se o aparelho é geladeira ou abajur: se tem o plugue certo, funciona na tomada. Uma função que pede "algo que implemente `Resumo`" aceita notícias, posts, e-mails... qualquer tipo que assinou o contrato.

## Definindo e implementando

```rust
pub trait Resumo {
    fn resumir(&self) -> String;   // só a assinatura: cada tipo escreve a sua
}

pub struct Noticia {
    pub titulo: String,
    pub cidade: String,
    pub autor: String,
}

pub struct Post {
    pub usuario: String,
    pub texto: String,
}

impl Resumo for Noticia {
    fn resumir(&self) -> String {
        format!("{}, por {} ({})", self.titulo, self.autor, self.cidade)
    }
}

impl Resumo for Post {
    fn resumir(&self) -> String {
        format!("@{}: {}", self.usuario, self.texto)
    }
}

fn main() {
    let p = Post { usuario: String::from("ferris"), texto: String::from("Rust 🦀") };
    println!("{}", p.resumir());
    let n = Noticia { titulo: "Chuva".into(), cidade: "Rio".into(), autor: "Ana".into() };
    println!("{}", n.resumir());
}
```

Para chamar `resumir`, o trait precisa estar **no escopo**. Se o trait estiver em outro módulo, use `use caminho::Resumo;`. (Por isso, no jogo de adivinhação, foi preciso `use rand::RngExt;`.)

### A regra do órfão

Você pode implementar um trait para um tipo se **o trait ou o tipo** forem da sua crate. Você pode implementar `Display` (da biblioteca padrão) para o seu `Post`, ou o seu `Resumo` para `Vec<T>`. Mas **não** pode implementar `Display` para `Vec<T>`: nenhum dos dois é seu. Essa regra impede que duas crates diferentes implementem a mesma coisa de formas conflitantes.

## Implementações padrão

Um trait pode trazer métodos já prontos, que os tipos podem usar ou substituir:

```rust
trait Resumo {
    fn autor(&self) -> String;                    // obrigatório

    fn resumir(&self) -> String {                 // padrão: usa o obrigatório
        format!("(Leia mais de {}...)", self.autor())
    }
}

struct Tweet { usuario: String }

impl Resumo for Tweet {
    fn autor(&self) -> String { format!("@{}", self.usuario) }
    // resumir não foi escrito: usa o padrão
}

fn main() {
    let t = Tweet { usuario: "ferris".into() };
    println!("{}", t.resumir()); // (Leia mais de @ferris...)
}
```

## Traits como parâmetros

```rust,nocheck
// Forma curta: "qualquer tipo que implemente Resumo"
fn notificar(item: &impl Resumo) {
    println!("Urgente! {}", item.resumir());
}

// Forma completa, com parâmetro genérico e restrição (trait bound)
fn notificar<T: Resumo>(item: &T) {
    println!("Urgente! {}", item.resumir());
}
```

A forma completa permite exigir que **dois parâmetros sejam do mesmo tipo**:

```rust,nocheck
fn comparar(a: &impl Resumo, b: &impl Resumo) { }   // a e b podem ser tipos diferentes
fn comparar<T: Resumo>(a: &T, b: &T) { }           // a e b são do MESMO tipo T
```

### Várias restrições e `where`

```rust
use std::fmt::{Debug, Display};

fn mostrar<T: Display + Clone>(x: &T) {          // precisa das DUAS habilidades
    println!("{}", x.clone());
}

fn relatorio<T, U>(t: &T, u: &U) -> String
where                                             // where deixa a assinatura legível
    T: Display + Clone,
    U: Clone + Debug,
{
    format!("{t} / {u:?}")
}

fn main() {
    mostrar(&42);
    println!("{}", relatorio(&"oi", &vec![1, 2]));
}
```

## Devolvendo "algo que implementa um trait"

```rust
trait Resumo { fn resumir(&self) -> String; }
struct Post { texto: String }
impl Resumo for Post { fn resumir(&self) -> String { self.texto.clone() } }

fn criar_resumivel() -> impl Resumo {
    Post { texto: String::from("conteúdo novo") }
}

fn main() {
    println!("{}", criar_resumivel().resumir());
}
```

`impl Trait` no retorno esconde o tipo concreto. Uma limitação: a função precisa devolver **sempre o mesmo tipo**. Devolver `Post` num `if` e `Noticia` no `else` não compila; para isso existem os **trait objects** (`Box<dyn Resumo>`), que você verá no nível Expert.

## Implementações condicionais e "cobertores"

Você pode implementar métodos só quando o tipo genérico tiver certas habilidades:

```rust
use std::fmt::Display;

struct Par<T> { x: T, y: T }

impl<T: Display + PartialOrd> Par<T> {    // só para T comparável e exibível
    fn mostrar_maior(&self) {
        if self.x >= self.y { println!("maior: {}", self.x); }
        else { println!("maior: {}", self.y); }
    }
}

fn main() {
    Par { x: 3, y: 9 }.mostrar_maior();
}
```

E pode implementar um trait para **todos** os tipos que implementam outro. É o que a biblioteca padrão faz com `ToString`: qualquer tipo que implementa `Display` ganha `.to_string()` automaticamente. Isso se chama *blanket implementation*:

```rust,nocheck
impl<T: Display> ToString for T {
    // ...
}
```

## Traits derivados

Muitos traits da biblioteca padrão podem ser implementados automaticamente com `#[derive]`:

| Trait | Dá ao tipo | Observação |
| --- | --- | --- |
| `Debug` | `{:?}` | Quase sempre vale derivar |
| `Clone` | `.clone()` | Cópia explícita |
| `Copy` | Cópia automática | Só se todos os campos forem `Copy`; exige `Clone` |
| `PartialEq`, `Eq` | `==` e `!=` | `Eq` quando a igualdade é total (não vale para `f64`, por causa do NaN) |
| `PartialOrd`, `Ord` | `<`, `>`, `sort()` | Compara campo a campo, na ordem declarada |
| `Hash` | Usar como chave de `HashMap` | Requer `Eq` |
| `Default` | `Tipo::default()` | Cada campo recebe seu valor padrão |

```rust
#[derive(Debug, Clone, Copy, PartialEq, PartialOrd, Default)]
struct Nota(f32);

fn main() {
    let a = Nota(7.5);
    let b = a;                   // Copy
    println!("{:?} {} {}", a, a == b, a < Nota(9.0));
    println!("{:?}", Nota::default()); // Nota(0.0)
}
```

> [!RESUMO]
> - `trait Nome { fn metodo(&self); }` define; `impl Nome for Tipo { ... }` implementa.
> - Métodos padrão podem usar os obrigatórios.
> - Regra do órfão: o trait ou o tipo precisa ser seu.
> - Parâmetros: `&impl Trait`, `<T: Trait>`, `where T: A + B`.
> - `-> impl Trait` devolve um tipo único escondido.
> - `#[derive(...)]` implementa traits comuns automaticamente.

=== QUIZ ===

@@ Você pode implementar o trait `std::fmt::Display` para `Vec<i32>` na sua crate?
- [ ] Sim, sempre
- [x] Não: nem o trait nem o tipo são da sua crate (regra do órfão)
- [ ] Sim, desde que use `pub`
> Crie um tipo seu, como `struct Lista(Vec<i32>)`, e implemente `Display` para ele (padrão *newtype*).

@@ Qual assinatura garante que os dois parâmetros sejam do MESMO tipo?
- [ ] `fn f(a: &impl Resumo, b: &impl Resumo)`
- [x] `fn f<T: Resumo>(a: &T, b: &T)`
- [ ] `fn f(a: Resumo, b: Resumo)`
- [ ] `fn f<T, U: Resumo>(a: &T, b: &U)`
> Com um único parâmetro `T`, os dois argumentos precisam ter o mesmo tipo concreto.

@@ Este programa compila?
```rust
trait Som { fn som(&self) -> String { String::from("...") } }
struct Peixe;
impl Som for Peixe {}
fn main() { println!("{}", Peixe.som()); }
```
- [x] Sim, imprime `...`
- [ ] Não: `Peixe` não implementou `som`
- [ ] Não: o trait não pode ter corpo
> `som` tem implementação padrão, então um `impl` vazio é suficiente.

@@ Por que `#[derive(Eq)]` não funciona em uma struct com um campo `f64`?
- [ ] Porque `f64` não pode ser comparado
- [x] Porque `f64` tem o valor NaN, que não é igual a si mesmo, então a igualdade não é total
- [ ] Porque `Eq` só funciona com inteiros e textos
- [ ] Porque falta `Clone`
> `f64` implementa só `PartialEq`. `Eq` promete que todo valor é igual a si mesmo, o que NaN viola.

@@ Qual palavra-chave permite listar as restrições de trait depois da assinatura, deixando-a mais legível?
= where
> `fn f<T, U>(t: T, u: U) where T: Display, U: Debug { ... }`

@@ Uma função declara `-> impl Resumo`. Ela pode devolver um `Post` em um braço do `if` e uma `Noticia` no outro?
- [ ] Sim
- [x] Não: `impl Trait` no retorno representa um único tipo concreto
> Para tipos diferentes, use `Box<dyn Resumo>`.

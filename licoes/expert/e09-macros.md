Esta lição fecha os recursos avançados com dois temas: **funções e closures avançadas** (ponteiros de função e retorno de closures) e **macros**, o mecanismo de Rust para escrever código que escreve código.

## Ponteiros de função: `fn`

Funções comuns podem ser passadas como valores. O tipo é `fn` (minúsculo), um **ponteiro de função**:

```rust
fn somar_um(x: i32) -> i32 { x + 1 }

fn fazer_duas_vezes(f: fn(i32) -> i32, arg: i32) -> i32 {
    f(arg) + f(arg)
}

fn main() {
    println!("{}", fazer_duas_vezes(somar_um, 5)); // 12
}
```

`fn` é um **tipo**, não um trait. Ponteiros de função implementam os três traits de closure (`Fn`, `FnMut`, `FnOnce`), então você pode passá-los onde se espera uma closure. Por isso, prefira declarar parâmetros como `impl Fn(i32) -> i32`: aceita funções **e** closures. Use `fn` quando conversar com código C (que não tem closures).

Funções e construtores podem substituir closures em iteradores:

```rust
#[derive(Debug)]
enum Status { Valor(u32) }

fn main() {
    let numeros = vec![1, 2, 3];
    let textos: Vec<String> = numeros.iter().map(ToString::to_string).collect(); // método como função
    let status: Vec<Status> = (0u32..3).map(Status::Valor).collect();           // variante como função
    println!("{textos:?} {status:?}");
}
```

Variantes de enum com dados (e structs de tupla) são, na prática, funções que constroem o valor.

## Devolvendo closures

Cada closure tem um tipo único e sem nome. Para devolver uma:

```rust
fn somador(n: i32) -> impl Fn(i32) -> i32 {
    move |x| x + n
}

// Closures DIFERENTES conforme a condição: impl não basta, use Box<dyn Fn>
fn operacao(dobrar: bool) -> Box<dyn Fn(i32) -> i32> {
    if dobrar { Box::new(|x| x * 2) } else { Box::new(|x| x + 100) }
}

fn main() {
    let mais5 = somador(5);
    println!("{}", mais5(10));                  // 15
    let ops = vec![operacao(true), operacao(false), Box::new(somador(1))];
    for f in &ops { print!("{} ", f(1)); }      // 2 101 2
    println!();
}
```

## Macros

Você usa macros desde a primeira lição: `println!`, `vec!`, `format!`, `assert_eq!`. Diferenças em relação a funções:

| | Funções | Macros |
| --- | --- | --- |
| Quando agem | Na execução | Na compilação: são **expandidas** em código antes |
| Número de argumentos | Fixo | Variável (`println!("a")`, `println!("{} {}", a, b)`) |
| Podem implementar traits num tipo? | Não | Sim (`#[derive(...)]`) |
| Precisam ser definidas antes do uso? | Não | Sim (ou importadas com `use`) |
| Facilidade de ler e escrever | Alta | Menor: código que gera código |

### Macros declarativas: `macro_rules!`

Funcionam como um `match` sobre **código-fonte**: comparam a entrada com padrões e substituem pelo código correspondente.

```rust
macro_rules! quadrado {
    ($x:expr) => { $x * $x };
}

macro_rules! meu_vec {
    ( $( $x:expr ),* $(,)? ) => {      // zero ou mais expressões separadas por vírgula
        {
            let mut v = Vec::new();
            $( v.push($x); )*          // repete para cada $x
            v
        }
    };
}

macro_rules! mapa {
    ( $( $chave:expr => $valor:expr ),* $(,)? ) => {{
        let mut m = std::collections::HashMap::new();
        $( m.insert($chave, $valor); )*
        m
    }};
}

fn main() {
    println!("{}", quadrado!(7));                       // 49
    println!("{:?}", meu_vec![1, 2, 3]);                // [1, 2, 3]
    let precos = mapa! { "café" => 5.0, "pão" => 1.5 };
    println!("{}", precos["café"]);
}
```

Como ler o padrão `$( $x:expr ),*`:

| Pedaço | Significado |
| --- | --- |
| `$x:expr` | Captura uma **expressão** e chama de `$x` |
| `$( ... )` | Um grupo que pode se repetir |
| `,` | O separador entre as repetições |
| `*` | Zero ou mais vezes (`+` = uma ou mais; `?` = zero ou uma) |
| `$(,)?` | Aceita uma vírgula sobrando no fim |

Outros tipos de captura (*fragment specifiers*): `ident` (um nome), `ty` (um tipo), `pat` (um padrão), `block`, `literal`, `tt` (qualquer "árvore de tokens").

```rust
macro_rules! criar_funcao {
    ($nome:ident, $valor:expr) => {
        fn $nome() -> i32 { $valor }   // gera uma função com o nome recebido
    };
}

criar_funcao!(resposta, 42);

fn main() {
    println!("{}", resposta());
}
```

> [!DICA]
> Para ver o código que uma macro gera, instale `cargo install cargo-expand` e rode `cargo expand`. É a melhor forma de depurar macros.

### Macros procedurais

São **funções Rust** que recebem código (um fluxo de *tokens*) e devolvem código. Ficam numa crate própria, com `proc-macro = true` no `Cargo.toml`, e geralmente usam as crates `syn` (para entender o código) e `quote` (para gerar código). Há três tipos:

| Tipo | Como se usa | Exemplo famoso |
| --- | --- | --- |
| **Derive** | `#[derive(MinhaMacro)]` sobre structs e enums | `#[derive(Serialize, Deserialize)]` da crate `serde` |
| **De atributo** | `#[minha_macro(args)]` sobre itens | `#[tokio::main]`, `#[get("/")]` em frameworks web |
| **Estilo função** | `minha_macro!(...)` | `sql!(SELECT * FROM ...)` que valida SQL na compilação |

O esqueleto de uma macro derive:

```rust,nocheck
// Crate "ola_macro_derive", com proc-macro = true no Cargo.toml
use proc_macro::TokenStream;
use quote::quote;

#[proc_macro_derive(OlaMacro)]
pub fn ola_macro_derive(entrada: TokenStream) -> TokenStream {
    let ast: syn::DeriveInput = syn::parse(entrada).unwrap();   // código -> árvore
    let nome = &ast.ident;                                       // nome do tipo
    let gerado = quote! {                                         // árvore -> código
        impl OlaMacro for #nome {
            fn ola_macro() {
                println!("Olá, Macro! Meu nome é {}!", stringify!(#nome));
            }
        }
    };
    gerado.into()
}
```

```rust,nocheck
// Quem usa:
use ola_macro::OlaMacro;
use ola_macro_derive::OlaMacro;

#[derive(OlaMacro)]
struct Panqueca;

fn main() {
    Panqueca::ola_macro();   // Olá, Macro! Meu nome é Panqueca!
}
```

> [!ATENCAO]
> Macros são poderosas, mas dificultam a leitura e deixam as mensagens de erro mais confusas. Regra de ouro: só escreva uma macro quando uma função, um generic ou um trait não resolverem.

> [!RESUMO]
> - `fn(i32) -> i32` é um ponteiro de função; prefira `impl Fn` em parâmetros.
> - Funções, métodos e variantes de enum podem ser passados onde se espera uma closure.
> - Devolva closures com `impl Fn`; use `Box<dyn Fn>` para closures diferentes.
> - `macro_rules!` compara padrões de código: `$x:expr`, `$( ... ),*`.
> - Macros procedurais (derive, atributo, estilo função) são funções que transformam código.

=== QUIZ ===

@@ Qual é a diferença entre `fn(i32) -> i32` e `impl Fn(i32) -> i32` num parâmetro?
- [ ] Nenhuma
- [x] `fn` aceita só funções (e closures que não capturam nada); `impl Fn` aceita qualquer closure ou função
- [ ] `impl Fn` só aceita funções
- [ ] `fn` é mais flexível
> `fn` é um tipo concreto; `Fn` é um trait que funções e closures implementam.

@@ O que imprime este programa?
```rust
macro_rules! dobro {
    ($x:expr) => { $x * 2 };
}
fn main() {
    println!("{}", dobro!(3 + 1));
}
```
- [x] `8`
- [ ] `5`
- [ ] `7`
- [ ] Não compila
> `$x:expr` captura `3 + 1` como uma expressão inteira, então o resultado é `(3 + 1) * 2`. Diferente das macros de C, que substituem texto e dariam 5.

@@ Em `$( $x:expr ),*`, o que o `*` significa?
- [ ] Multiplicação
- [x] Zero ou mais repetições do grupo
- [ ] Desreferência
- [ ] Exatamente uma repetição
> `+` seria uma ou mais; `?`, zero ou uma.

@@ `#[derive(Serialize)]` da crate serde é qual tipo de macro?
- [ ] Declarativa (`macro_rules!`)
- [x] Procedural do tipo derive
- [ ] De atributo
- [ ] Não é macro
> Macros derive geram implementações de traits para structs e enums.

@@ Uma função precisa devolver uma de duas closures diferentes conforme um `if`. Qual tipo de retorno usar?
- [ ] `impl Fn(i32) -> i32`
- [x] `Box<dyn Fn(i32) -> i32>`
- [ ] `fn(i32) -> i32` sempre
- [ ] `Closure<i32>`
> Cada closure tem um tipo único; `impl` exige um só tipo concreto, enquanto `Box<dyn Fn>` aceita os dois.

@@ Qual palavra é usada para definir uma macro declarativa?
= macro_rules! | macro_rules
> `macro_rules! nome { (padrão) => { expansão }; }`

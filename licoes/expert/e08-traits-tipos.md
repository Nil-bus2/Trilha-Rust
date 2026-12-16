Esta lição reúne recursos de traits e de tipos que aparecem o tempo todo em bibliotecas profissionais: tipos associados, sobrecarga de operadores, desambiguação de métodos com o mesmo nome, supertraits, o padrão *newtype*, apelidos de tipo, o tipo "nunca" (`!`) e tipos de tamanho dinâmico.

## Tipos associados

Um **tipo associado** é um "espaço reservado" para um tipo dentro de um trait, preenchido por cada implementação. Você já viu um: `Iterator::Item`.

```rust
struct Contador { n: u32 }

impl Iterator for Contador {
    type Item = u32;                         // preenchendo o tipo associado
    fn next(&mut self) -> Option<Self::Item> {
        if self.n < 3 { self.n += 1; Some(self.n) } else { None }
    }
}

fn main() {
    let v: Vec<u32> = Contador { n: 0 }.collect();
    println!("{v:?}");
}
```

Por que não `trait Iterator<T>`? Com um parâmetro genérico, um tipo poderia implementar `Iterator<u32>` **e** `Iterator<String>`, e cada chamada a `next` precisaria dizer qual. Com tipo associado, há **uma única** implementação por tipo: um contador produz `u32`, ponto.

| Use | Quando |
| --- | --- |
| Tipo associado (`type Item;`) | Cada tipo implementa o trait de um único jeito |
| Parâmetro genérico (`trait T<X>`) | Faz sentido implementar várias vezes, para `X` diferentes |

## Sobrecarga de operadores

Os operadores de `std::ops` são traits. Implementando-os, seus tipos ganham `+`, `-`, `*`, `==` etc.

```rust
use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Ponto { x: i32, y: i32 }

impl Add for Ponto {
    type Output = Ponto;
    fn add(self, outro: Ponto) -> Ponto {
        Ponto { x: self.x + outro.x, y: self.y + outro.y }
    }
}

fn main() {
    let p = Ponto { x: 1, y: 0 } + Ponto { x: 2, y: 3 };
    assert_eq!(p, Ponto { x: 3, y: 3 });
    println!("{p:?}");
}
```

### Parâmetro de tipo padrão

A definição de `Add` é `trait Add<Rhs = Self>`: o tipo do lado direito é, por padrão, o próprio tipo. Você pode somar tipos diferentes:

```rust
use std::ops::Add;

#[derive(Debug)] struct Milimetros(u32);
#[derive(Debug)] struct Metros(u32);

impl Add<Metros> for Milimetros {       // Milimetros + Metros
    type Output = Milimetros;
    fn add(self, m: Metros) -> Milimetros { Milimetros(self.0 + m.0 * 1000) }
}

fn main() {
    println!("{:?}", Milimetros(500) + Metros(2)); // Milimetros(2500)
}
```

## Métodos com o mesmo nome

Um tipo pode ter um método próprio e implementar traits que têm métodos com o **mesmo nome**:

```rust
trait Piloto { fn voar(&self); fn nome() -> String; }
trait Mago { fn voar(&self); }
struct Humano;

impl Piloto for Humano {
    fn voar(&self) { println!("Aqui fala o comandante."); }
    fn nome() -> String { String::from("Piloto") }
}
impl Mago for Humano { fn voar(&self) { println!("Levante!"); } }
impl Humano {
    fn voar(&self) { println!("*balança os braços*"); }
    fn nome() -> String { String::from("Humano") }
}

fn main() {
    let p = Humano;
    p.voar();                 // o método do próprio tipo vem primeiro
    Piloto::voar(&p);         // escolhe o trait explicitamente
    Mago::voar(&p);
    println!("{}", Humano::nome());
    println!("{}", <Humano as Piloto>::nome()); // sintaxe totalmente qualificada
}
```

Para **funções associadas** (sem `self`), o compilador não tem como saber qual tipo você quer, então é preciso a **sintaxe totalmente qualificada**: `<Tipo as Trait>::funcao()`.

## Supertraits

Um trait pode **exigir** outro. Quem implementa `Contornado` precisa implementar `Display` também, e pode usar seus métodos:

```rust
use std::fmt;

trait Contornado: fmt::Display {          // supertrait: exige Display
    fn imprimir_contornado(&self) {
        let texto = self.to_string();     // disponível graças ao Display
        let borda = "*".repeat(texto.len() + 4);
        println!("{borda}\n* {texto} *\n{borda}");
    }
}

struct Ponto { x: i32, y: i32 }

impl fmt::Display for Ponto {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result { write!(f, "({}, {})", self.x, self.y) }
}
impl Contornado for Ponto {}

fn main() {
    Ponto { x: 1, y: 3 }.imprimir_contornado();
}
```

## O padrão *newtype*

Envolver um tipo existente numa struct de tupla com um campo cria um **tipo novo**, sem custo na execução. Serve para:

1. **Contornar a regra do órfão**: implementar um trait externo para um tipo externo.
2. **Evitar confusões**: `Metros(f64)` e `Pes(f64)` não se misturam.
3. **Esconder a implementação**: expor só os métodos que você quiser.

```rust
use std::fmt;

struct Lista(Vec<String>);               // newtype sobre Vec<String>

impl fmt::Display for Lista {            // Display (externo) para "Vec" (externo): agora pode
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn main() {
    let l = Lista(vec![String::from("olá"), String::from("mundo")]);
    println!("{l}");
}
```

## Apelidos de tipo

`type` cria um **apelido** (não um tipo novo) para reduzir repetição:

```rust
use std::fmt;

type Km = i32;                                         // só um apelido: Km e i32 se misturam
type Resultado<T> = std::result::Result<T, fmt::Error>; // muito usado em bibliotecas
type Tarefa = Box<dyn Fn() + Send + 'static>;           // encurta tipos longos

fn executar(t: Tarefa) { t() }

fn main() {
    let a: Km = 5;
    let b: i32 = 7;
    println!("{}", a + b);                              // funciona: é o mesmo tipo
    let r: Resultado<u8> = Ok(1);
    println!("{r:?}");
    executar(Box::new(|| println!("tarefa rodou")));
}
```

> [!DICA]
> Precisa que o compilador impeça misturar `Km` com `i32`? Use newtype (`struct Km(i32)`), não `type`.

## O tipo nunca: `!`

`!` é o tipo de expressões que **nunca produzem valor**: `panic!`, `loop` sem `break`, `continue`, `return`, `process::exit`. Como nunca produzem valor, podem ser usadas onde se espera **qualquer** tipo:

```rust
fn main() {
    let entradas = ["1", "x", "3"];
    let mut soma = 0;
    for e in entradas {
        let n: i32 = match e.parse() {
            Ok(n) => n,
            Err(_) => continue,     // continue tem tipo !, então combina com i32
        };
        soma += n;
    }
    println!("{soma}");
}

#[allow(dead_code)]
fn para_sempre() -> ! {             // função que nunca retorna
    loop { std::thread::park(); }
}
```

É assim que `unwrap` funciona por dentro: no braço `None`, `panic!` tem tipo `!` e combina com `T`.

## Tipos de tamanho dinâmico e `Sized`

`str` (sem `&`) é um **tipo de tamanho dinâmico** (DST): o tamanho só é conhecido na execução. Por isso não existe variável do tipo `str`; sempre usamos atrás de um ponteiro: `&str`, `Box<str>`. O mesmo vale para `[T]` e `dyn Trait`.

Todo parâmetro genérico ganha implicitamente a restrição `T: Sized` (tamanho conhecido na compilação). Para aceitar DSTs, relaxe a restrição com `?Sized`:

```rust
use std::fmt::Debug;

fn mostrar<T: Debug + ?Sized>(x: &T) {   // T pode ser str, [i32], dyn Debug...
    println!("{x:?}");
}

fn main() {
    mostrar("um str");       // T = str
    mostrar(&[1, 2, 3][..]); // T = [i32]
    mostrar(&42);            // T = i32
}
```

> [!RESUMO]
> - Tipos associados: uma implementação por tipo (`type Item`).
> - Operadores são traits de `std::ops`; `Rhs = Self` é um parâmetro de tipo padrão.
> - Nomes repetidos: `Trait::metodo(&x)` ou `<Tipo as Trait>::funcao()`.
> - Supertraits: `trait A: B` exige `B`.
> - Newtype cria tipo novo; `type` cria só um apelido.
> - `!` nunca produz valor e combina com qualquer tipo.
> - DSTs (`str`, `[T]`, `dyn Trait`) vivem atrás de ponteiros; `?Sized` os aceita em generics.

=== QUIZ ===

@@ Por que `Iterator` usa um tipo associado (`type Item`) em vez de `Iterator<T>`?
- [ ] Porque traits não aceitam parâmetros genéricos
- [x] Para que cada tipo tenha uma única implementação e não seja preciso indicar o tipo do item a cada chamada de `next`
- [ ] Por desempenho
- [ ] Por compatibilidade com C
> Com `Iterator<T>`, um tipo poderia implementar o trait várias vezes, uma para cada `T`.

@@ Qual trait implementar para que `a + b` funcione com o seu tipo?
= Add | std::ops::Add
> Implemente `std::ops::Add`, definindo `type Output` e o método `add`.

@@ Como chamar a função associada `nome()` do trait `Piloto` implementado por `Humano`, que também tem um `nome()` próprio?
- [ ] `Humano::nome()`
- [ ] `Piloto::nome()`
- [x] `<Humano as Piloto>::nome()`
- [ ] `Humano.Piloto::nome()`
> Sem `self`, o compilador precisa da sintaxe totalmente qualificada para saber o tipo.

@@ Este programa compila?
```rust
type Metros = f64;
type Segundos = f64;
fn main() {
    let d: Metros = 10.0;
    let t: Segundos = 2.0;
    println!("{}", d + t);
}
```
- [x] Sim: `type` cria apenas apelidos, e os dois são `f64`
- [ ] Não: `Metros` e `Segundos` são tipos diferentes
> Para impedir a mistura, use newtypes: `struct Metros(f64)`.

@@ Qual é o tipo de `panic!("...")`?
- [ ] `()`
- [x] `!` (o tipo nunca)
- [ ] `String`
- [ ] `Result<(), String>`
> Como nunca produz valor, pode aparecer onde qualquer tipo é esperado.

@@ O que `T: ?Sized` permite em uma função genérica?
- [ ] Que `T` seja opcional
- [x] Que `T` seja um tipo de tamanho dinâmico, como `str` ou `[i32]`, usado atrás de uma referência
- [ ] Que `T` tenha tamanho zero
- [ ] Que `T` seja copiado
> Por padrão, todo parâmetro genérico exige `Sized`; `?Sized` relaxa essa exigência.

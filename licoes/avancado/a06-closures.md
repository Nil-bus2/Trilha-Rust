**Closures** são funções anônimas que você pode guardar numa variável ou passar como argumento, e que conseguem **capturar** valores do lugar onde foram criadas. Elas são a base de muitas APIs elegantes de Rust, como iteradores, `unwrap_or_else` e threads.

> [!ANALOGIA]
> Uma closure é um **bilhete de instruções** que você escreve na hora e entrega para alguém. Esse bilhete pode citar coisas que estão à sua volta ("use o sal que está na mesa"). Uma função comum é uma receita de livro: não sabe nada da sua cozinha.

## Sintaxe

```rust
fn main() {
    fn somar_um_fn(x: u32) -> u32 { x + 1 }       // função comum
    let somar_um_v1 = |x: u32| -> u32 { x + 1 };  // closure com tipos completos
    let somar_um_v2 = |x| { x + 1 };              // tipos deduzidos
    let somar_um_v3 = |x| x + 1;                  // corpo de uma expressão: sem chaves

    println!("{} {} {} {}", somar_um_fn(1), somar_um_v1(1), somar_um_v2(1u32), somar_um_v3(1u32));
}
```

Os parâmetros ficam entre barras `| |`. Os tipos geralmente são deduzidos, porque closures costumam ser curtas e usadas num contexto específico.

> [!ATENCAO]
> O tipo deduzido é **fixado** no primeiro uso. Chamar a mesma closure com `String` e depois com `i32` não compila.

## Capturando o ambiente

A grande diferença para funções: closures **enxergam** variáveis de fora. Elas capturam de três formas, escolhidas automaticamente pelo que o corpo faz:

```rust
fn main() {
    // 1. Empréstimo de leitura
    let lista = vec![1, 2, 3];
    let mostrar = || println!("lista: {lista:?}");
    mostrar();
    println!("ainda posso ler: {lista:?}");

    // 2. Empréstimo mutável
    let mut contador = 0;
    let mut incrementar = || contador += 1;   // a closure precisa ser mut
    incrementar();
    incrementar();
    println!("contador = {contador}");         // 2 (o empréstimo terminou no último uso)

    // 3. Posse: move
    let nome = String::from("Ferris");
    let consumir = move || println!("{nome} agora é meu");
    consumir();
    // println!("{nome}");                     // erro: nome foi movido para a closure
}
```

| O corpo da closure... | Ela captura | Equivale a |
| --- | --- | --- |
| só lê a variável | `&T` | empréstimo de leitura |
| altera a variável | `&mut T` | empréstimo mutável |
| move a variável (ou usa `move`) | `T` | posse |

### `move` e threads

`move` força a closure a **tomar posse** de tudo o que usa, mesmo que só leia. Isso é essencial quando a closure vai viver mais que a função atual, como numa nova thread:

```rust
use std::thread;

fn main() {
    let lista = vec![1, 2, 3];
    thread::spawn(move || println!("da thread: {lista:?}"))
        .join()
        .unwrap();
}
```

Sem `move`, a thread teria uma referência para `lista`, e nada garante que `main` não terminaria antes, liberando a lista.

## Os três traits de closure

Toda closure implementa um ou mais destes traits, conforme o que faz com os valores capturados:

| Trait | Pode ser chamada | O que faz com o que capturou |
| --- | --- | --- |
| `FnOnce` | **uma** vez | Pode mover valores capturados para fora (consumir) |
| `FnMut` | várias vezes | Pode alterar os valores capturados |
| `Fn` | várias vezes, até ao mesmo tempo | Só lê (ou não captura nada) |

Toda closure é `FnOnce`. As que não movem nada para fora também são `FnMut`. As que nem alteram também são `Fn`. Funções que **recebem** closures escolhem o trait que exigem:

```rust
fn aplicar_duas_vezes<F>(f: F, x: i32) -> i32
where
    F: Fn(i32) -> i32,       // precisa poder chamar várias vezes
{
    f(f(x))
}

fn main() {
    let fator = 3;
    println!("{}", aplicar_duas_vezes(|n| n * fator, 2)); // 18
}
```

Exemplos da biblioteca padrão:

- `Option::unwrap_or_else` pede `FnOnce`: a closure roda no máximo uma vez.
- `sort_by_key` pede `FnMut`: é chamada uma vez por elemento.

```rust
#[derive(Debug)]
struct Retangulo { largura: u32, altura: u32 }

fn main() {
    let mut lista = [
        Retangulo { largura: 10, altura: 1 },
        Retangulo { largura: 3, altura: 5 },
        Retangulo { largura: 7, altura: 12 },
    ];
    let mut comparacoes = 0;
    lista.sort_by_key(|r| {
        comparacoes += 1;          // FnMut: altera algo capturado
        r.largura
    });
    println!("{lista:#?}\n{comparacoes} chamadas");

    let padrao = Some(String::from("vazio"));
    let valor: String = None.unwrap_or_else(|| padrao.unwrap()); // FnOnce: move padrao para fora
    println!("{valor}");
}
```

Se você tentar mover um valor capturado para fora dentro de `sort_by_key`, o compilador recusa: a closure seria `FnOnce`, mas `sort_by_key` precisa chamá-la várias vezes.

## Devolvendo closures

Cada closure tem um tipo único e sem nome. Para devolver uma, use `impl Fn`:

```rust
fn multiplicador(fator: i32) -> impl Fn(i32) -> i32 {
    move |x| x * fator      // move: fator precisa viver junto com a closure
}

fn main() {
    let triplo = multiplicador(3);
    println!("{}", triplo(7)); // 21
}
```

Para devolver closures diferentes conforme uma condição, use `Box<dyn Fn(i32) -> i32>` (nível Expert).

> [!RESUMO]
> - `|params| corpo`: tipos deduzidos e fixados no primeiro uso.
> - Closures capturam por `&`, `&mut` ou posse, conforme o uso; `move` força a posse.
> - `FnOnce` (uma vez), `FnMut` (altera), `Fn` (só lê): quem recebe a closure escolhe qual exige.
> - Devolva closures com `-> impl Fn(...)`.

=== QUIZ ===

@@ O que imprime este programa?
```rust
fn main() {
    let base = 10;
    let somar = |x| x + base;
    println!("{}", somar(5));
}
```
- [x] `15`
- [ ] `5`
- [ ] Não compila: closures não acessam variáveis de fora
> A closure captura `base` por empréstimo de leitura.

@@ Este programa compila?
```rust
fn main() {
    let mut n = 0;
    let inc = || n += 1;
    inc();
    println!("{n}");
}
```
- [ ] Sim, imprime `1`
- [x] Não: `inc` altera algo capturado e precisa ser declarada `let mut inc`
> Uma closure `FnMut` guarda um empréstimo mutável; chamá-la exige que a variável da closure seja `mut`.

@@ Para que serve a palavra `move` antes de uma closure?
- [ ] Para fazer a closure rodar em outra thread automaticamente
- [x] Para forçar a closure a tomar posse dos valores que captura
- [ ] Para mover a closure para o heap
- [ ] Para que ela possa ser chamada mais de uma vez
> É necessária quando a closure precisa viver mais que o escopo atual, como em threads.

@@ Uma função recebe `f: impl FnOnce()`. Quantas vezes ela pode chamar `f`?
- [x] No máximo uma
- [ ] Quantas quiser
- [ ] Exatamente duas
- [ ] Nenhuma
> `FnOnce` permite que a closure consuma o que capturou, por isso só pode ser chamada uma vez.

@@ Este programa compila?
```rust
fn main() {
    let id = |x| x;
    let a = id(String::from("oi"));
    let b = id(5);
}
```
- [ ] Sim
- [x] Não: o tipo do parâmetro foi fixado como `String` na primeira chamada
> Closures não são genéricas: o tipo deduzido no primeiro uso vale para sempre.

@@ Complete o tipo de retorno de uma função que devolve uma closure que recebe e devolve `i32`: `-> impl ___(i32) -> i32`
= Fn
> `impl Fn(i32) -> i32`. Se a closure alterasse algo capturado, seria `impl FnMut(i32) -> i32`.

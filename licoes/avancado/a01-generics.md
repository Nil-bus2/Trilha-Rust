**Generics** (tipos genéricos) permitem escrever código **uma vez** para **vários tipos**. Você já usou vários: `Vec<T>`, `Option<T>`, `Result<T, E>`, `HashMap<K, V>`. Agora vai escrever os seus.

> [!ANALOGIA]
> Uma **forma de bolo ajustável**: o mesmo molde serve para bolos de vários tamanhos. A receita (a lógica) é igual; só muda o "recheio" (o tipo).

## O problema: código repetido

```rust
fn maior_i32(lista: &[i32]) -> &i32 {
    let mut maior = &lista[0];
    for item in lista {
        if item > maior { maior = item; }
    }
    maior
}

fn maior_char(lista: &[char]) -> &char {
    let mut maior = &lista[0];
    for item in lista {
        if item > maior { maior = item; }
    }
    maior
}

fn main() {
    println!("{} {}", maior_i32(&[3, 9, 2]), maior_char(&['a', 'z', 'm']));
}
```

As duas funções são idênticas, exceto pelo tipo. Imagine fazer uma para `f64`, `u8`, `String`...

## Funções genéricas

Declare um **parâmetro de tipo** entre `< >` logo depois do nome:

```rust,erro
fn maior<T>(lista: &[T]) -> &T {
    let mut maior = &lista[0];
    for item in lista {
        if item > maior { maior = item; }   // erro: nem todo T sabe se comparar
    }
    maior
}

fn main() {}
```

O compilador recusa: *binary operation `>` cannot be applied to type `&T`*. Ele precisa de uma **garantia** de que `T` pode ser comparado. Essa garantia se chama **restrição de trait** (*trait bound*):

```rust
fn maior<T: PartialOrd>(lista: &[T]) -> &T {
    let mut maior = &lista[0];
    for item in lista {
        if item > maior { maior = item; }
    }
    maior
}

fn main() {
    println!("{}", maior(&[3, 9, 2]));
    println!("{}", maior(&[1.5, 0.2, 7.7]));
    println!("{}", maior(&['a', 'z', 'm']));
    println!("{}", maior(&["pera", "uva", "abacaxi"]));
}
```

Leia `T: PartialOrd` como: "qualquer tipo `T`, **desde que** saiba ser comparado com `<` e `>`". Traits são o assunto da próxima lição; por enquanto, pense neles como **habilidades** que um tipo tem.

> [!PORQUE]
> **Por que o Rust exige a restrição em vez de "tentar e ver"?** Porque ele confere a função genérica **uma única vez**, olhando só a assinatura. Assim, um erro dentro da função aparece onde ela foi escrita, e não em cada lugar que a usa. Em templates de C++, os erros aparecem só no uso, com mensagens enormes.

## Structs genéricas

```rust
#[derive(Debug)]
struct Ponto<T> {
    x: T,
    y: T,
}

fn main() {
    let inteiros = Ponto { x: 5, y: 10 };
    let decimais = Ponto { x: 1.0, y: 4.5 };
    println!("{:?} {:?}", inteiros, decimais);
}
```

Como `x` e `y` usam o mesmo `T`, `Ponto { x: 5, y: 4.0 }` não compila. Para permitir tipos diferentes, use dois parâmetros:

```rust
#[derive(Debug)]
struct Par<T, U> {
    primeiro: T,
    segundo: U,
}

fn main() {
    let p = Par { primeiro: "idade", segundo: 30 };
    println!("{:?}", p);
}
```

## Enums genéricos

Você já conhece os dois mais famosos:

```rust,nocheck
enum Option<T> { Some(T), None }
enum Result<T, E> { Ok(T), Err(E) }
```

## Métodos em tipos genéricos

```rust
struct Ponto<T> { x: T, y: T }

impl<T> Ponto<T> {              // para TODO T
    fn x(&self) -> &T { &self.x }
}

impl Ponto<f64> {               // só para Ponto<f64>
    fn distancia_da_origem(&self) -> f64 {
        (self.x.powi(2) + self.y.powi(2)).sqrt()
    }
}

fn main() {
    let p = Ponto { x: 3.0, y: 4.0 };
    println!("{} {}", p.x(), p.distancia_da_origem()); // 3 5
    let q = Ponto { x: 1, y: 2 };
    println!("{}", q.x());
    // q.distancia_da_origem();  // erro: só existe para Ponto<f64>
}
```

Repare no `impl<T>`: o `<T>` depois de `impl` **declara** o parâmetro; o de `Ponto<T>` **usa** o parâmetro. Sem o primeiro, o Rust acharia que `T` é um tipo concreto chamado "T".

## Generics não custam nada na execução

Na compilação, o Rust gera uma versão especializada para cada tipo realmente usado. Isso se chama **monomorfização**:

```rust,nocheck
// Você escreve:
let a = Some(5);
let b = Some(5.0);

// O compilador gera, na prática:
enum Option_i32 { Some(i32), None }
enum Option_f64 { Some(f64), None }
```

O resultado é tão rápido quanto se você tivesse escrito cada versão à mão. O custo fica na compilação (um pouco mais lenta) e no tamanho do executável.

## Generics constantes

Além de tipos, generics podem receber **valores constantes**, como o tamanho de um array:

```rust
fn soma<const N: usize>(numeros: [i32; N]) -> i32 {
    let mut total = 0;
    for n in numeros { total += n; }
    total
}

fn main() {
    println!("{}", soma([1, 2, 3]));         // N = 3
    println!("{}", soma([10, 20, 30, 40]));  // N = 4
}
```

> [!RESUMO]
> - `fn f<T>(x: T)`, `struct S<T>`, `enum E<T>` e `impl<T> S<T>` declaram parâmetros de tipo.
> - Restrições (`T: PartialOrd`) dizem o que o tipo precisa saber fazer.
> - É possível ter `impl` só para um tipo concreto: `impl Ponto<f64>`.
> - Monomorfização: generics têm custo zero na execução.
> - `const N: usize` permite generics sobre valores, como tamanhos de array.

=== QUIZ ===

@@ Este programa compila?
```rust
fn primeiro<T>(v: &[T]) -> &T {
    &v[0]
}
fn main() {
    println!("{}", primeiro(&[7, 8]));
}
```
- [x] Sim, imprime `7`
- [ ] Não: falta uma restrição de trait em `T`
> A função só pega uma referência; não usa nenhuma habilidade de `T`, então nenhuma restrição é necessária. O `println!` funciona porque, no uso, `T` é `i32`.

@@ Este programa compila?
```rust
struct Ponto<T> { x: T, y: T }
fn main() {
    let p = Ponto { x: 1, y: 2.5 };
}
```
- [ ] Sim
- [x] Não: `x` e `y` precisam ser do mesmo tipo `T`
> Com um único parâmetro `T`, os dois campos têm o mesmo tipo. Use `Ponto<T, U>` para permitir tipos diferentes.

@@ Por que `fn maior<T>(a: T, b: T) -> T { if a > b { a } else { b } }` não compila?
- [ ] Porque funções genéricas não podem devolver `T`
- [x] Porque nada garante que `T` possa ser comparado com `>`; falta `T: PartialOrd`
- [ ] Porque `a` e `b` são movidos
- [ ] Porque falta `impl<T>`
> A restrição de trait declara a habilidade necessária.

@@ O que é monomorfização?
- [ ] Converter tipos genéricos em `Box<dyn Any>` na execução
- [x] Gerar, na compilação, uma versão do código para cada tipo concreto usado
- [ ] Proibir mais de um tipo genérico por função
- [ ] Um erro de compilação
> É por isso que generics em Rust não têm custo em tempo de execução.

@@ Em `impl<T> Caixa<T> { ... }`, para que serve o primeiro `<T>`?
- [x] Declara que `T` é um parâmetro genérico, e não um tipo concreto chamado `T`
- [ ] É opcional e só melhora a legibilidade
- [ ] Limita o bloco a tipos `Copy`
> Sem `impl<T>`, o compilador procuraria um tipo real chamado `T`.

@@ Complete a restrição de trait que exige que `T` possa ser comparado com `<` e `>`: `fn f<T: ___>(...)`
= PartialOrd
> `PartialOrd` fornece as comparações de ordem. `PartialEq` fornece `==` e `!=`.

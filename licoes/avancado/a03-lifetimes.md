Toda referência em Rust tem um **tempo de vida** (*lifetime*): o trecho do programa em que ela é válida. Na maioria das vezes o compilador deduz isso sozinho. Às vezes, porém, ele não tem como saber de qual valor uma referência veio, e pede sua ajuda com uma **anotação de lifetime**.

> [!ANALOGIA]
> Uma referência é um **tíquete de guarda-volumes**. O tíquete só vale enquanto a mala estiver lá. Lifetimes são o **prazo de validade** impresso no tíquete. A anotação não estica o prazo de nada: ela só **descreve** ao compilador como os prazos se relacionam, para que ele confira.

## O problema que os lifetimes evitam

```rust,erro
fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }               // x é descartado aqui
    println!("r: {r}");
}
```

Erro: *`x` does not live long enough*. O compilador tem um **verificador de empréstimos** (*borrow checker*) que compara escopos:

```text
let r;                 ---------+-- 'a (vida de r)
{                               |
    let x = 5;         -+-- 'b  |   (vida de x)
    r = &x;             |       |
}                      -+       |
println!("r: {r}");             |
                       ---------+
```

A referência `r` vive (`'a`) mais do que o dado `x` (`'b`). Isso é recusado.

## Quando o compilador precisa de ajuda

```rust,erro
fn mais_longa(a: &str, b: &str) -> &str {
    if a.len() > b.len() { a } else { b }
}

fn main() {}
```

Erro: *missing lifetime specifier*. O retorno é uma referência, mas para **qual** valor: `a` ou `b`? Depende do `if`, que só é decidido na execução. Sem saber, o compilador não consegue conferir os usos da função.

## A anotação

Lifetimes têm nomes que começam com apóstrofo, geralmente curtos: `'a`, `'b`. São declarados como os generics, entre `< >`:

```rust
fn mais_longa<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() > b.len() { a } else { b }
}

fn main() {
    let s1 = String::from("bem comprida");
    let s2 = "curta";
    println!("{}", mais_longa(&s1, s2));
}
```

Leia a assinatura assim: "existe um tempo de vida `'a`. Os dois parâmetros vivem **pelo menos** `'a`, e o resultado também vale por `'a`". Na prática, `'a` vira o **menor** entre os tempos de vida de `a` e `b`. O resultado só pode ser usado enquanto os dois estiverem vivos.

```rust,erro
fn mais_longa<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() > b.len() { a } else { b }
}

fn main() {
    let s1 = String::from("bem comprida");
    let resultado;
    {
        let s2 = String::from("curta");
        resultado = mais_longa(s1.as_str(), s2.as_str());
    }                                   // s2 é descartada aqui
    println!("{resultado}");            // erro: s2 não vive o suficiente
}
```

Nós sabemos que o resultado seria `s1`, que ainda existe. Mas o compilador só olha a **assinatura**, que diz "pode ser qualquer um dos dois". E isso é bom: se a lógica mudar amanhã, o código continua seguro.

> [!PORQUE]
> **Por que o Rust não deduz isso olhando o corpo da função?** Para que a assinatura seja um **contrato estável**. Quem chama a função confia só na assinatura; quem escreve a função pode mudar o corpo sem quebrar quem chama, desde que respeite a assinatura.

## Pensando em relações

Você anota só o que **se relaciona** com o retorno:

```rust
fn primeiro<'a>(a: &'a str, _b: &str) -> &'a str {
    a           // o retorno sempre vem de a; b não precisa de anotação
}

fn main() {
    println!("{}", primeiro("x", "y"));
}
```

E não é possível devolver referência para algo criado dentro da função, com ou sem anotação. Nesse caso, devolva o valor com posse:

```rust
fn juntar(a: &str, b: &str) -> String {   // devolve String, não &str
    format!("{a}{b}")
}

fn main() {
    println!("{}", juntar("Ru", "st"));
}
```

## Regras de omissão (*elision*)

Por que `fn primeira_palavra(s: &str) -> &str` compila sem anotação? Porque o compilador aplica três regras automáticas:

1. Cada parâmetro que é referência ganha um lifetime próprio.
2. Se há **exatamente um** lifetime de entrada, ele é usado em todas as referências de saída.
3. Se um dos parâmetros é `&self` ou `&mut self`, o lifetime de `self` é usado nas saídas.

Se depois das regras ainda sobrar uma referência de saída sem lifetime definido, o compilador pede a anotação. Em `mais_longa`, há duas entradas e nenhuma é `self`: a regra 2 e a 3 não se aplicam.

## Lifetimes em structs

Uma struct pode guardar referências, desde que declare que **não vive mais** do que os dados emprestados:

```rust
struct Trecho<'a> {
    parte: &'a str,
}

impl<'a> Trecho<'a> {
    fn anunciar(&self, aviso: &str) -> &str {   // regra 3: o retorno usa o lifetime de self
        println!("Atenção: {aviso}");
        self.parte
    }
}

fn main() {
    let romance = String::from("Era uma vez. Muitos anos depois...");
    let primeira_frase = romance.split('.').next().unwrap();
    let t = Trecho { parte: primeira_frase };
    println!("{}", t.anunciar("início"));
}
```

## `'static`

`'static` significa "vale durante todo o programa". Todo literal de texto é `&'static str`, porque fica gravado no executável:

```rust
fn main() {
    let s: &'static str = "eu vivo para sempre";
    println!("{s}");
}
```

> [!ATENCAO]
> Quando uma mensagem de erro sugerir `'static`, desconfie. Normalmente o problema real é uma referência que tenta viver mais que o dono, e a solução é reorganizar o código ou usar um valor com posse, não marcar tudo como `'static`.

## Tudo junto

```rust
use std::fmt::Display;

fn mais_longa_com_aviso<'a, T>(x: &'a str, y: &'a str, aviso: T) -> &'a str
where
    T: Display,
{
    println!("Aviso: {aviso}");
    if x.len() > y.len() { x } else { y }
}

fn main() {
    println!("{}", mais_longa_com_aviso("abc", "de", 42));
}
```

Lifetimes são um tipo de parâmetro genérico, por isso aparecem na mesma lista `< >` que os tipos.

> [!RESUMO]
> - Lifetimes garantem que referências nunca vivam mais que os dados.
> - Anotações (`'a`) **descrevem** relações entre referências; não mudam quanto tempo nada vive.
> - `fn f<'a>(x: &'a str, y: &'a str) -> &'a str`: o resultado vale pelo menor dos dois.
> - Regras de omissão evitam anotações na maioria das funções.
> - Structs com referências precisam de lifetime: `struct S<'a> { r: &'a str }`.
> - `'static` = o programa inteiro; literais de texto são `&'static str`.

=== QUIZ ===

@@ Esta função compila sem anotações de lifetime?
```rust
fn primeiro_char(s: &str) -> &str {
    &s[0..1]
}
fn main() { println!("{}", primeiro_char("ab")); }
```
- [x] Sim, pela regra de omissão: há um único lifetime de entrada
- [ ] Não, falta `<'a>`
> Com uma só referência de entrada, a saída recebe o mesmo lifetime automaticamente.

@@ O que a assinatura `fn f<'a>(x: &'a str, y: &'a str) -> &'a str` promete?
- [ ] Que `x` e `y` vivem exatamente o mesmo tempo
- [x] Que o resultado é válido enquanto **ambos** `x` e `y` forem válidos
- [ ] Que o resultado vive para sempre
- [ ] Que a função estende a vida de `x` e `y`
> `'a` se torna a interseção dos dois tempos de vida, ou seja, o menor.

@@ Este programa compila?
```rust
fn criar<'a>() -> &'a String {
    let s = String::from("oi");
    &s
}
fn main() { criar(); }
```
- [ ] Sim, porque o lifetime foi anotado
- [x] Não: `s` é descartada no fim da função, e a anotação não muda isso
> Anotações não estendem a vida de valores. Devolva `String` em vez de `&String`.

@@ Qual é o tipo de um literal como `"Rust"`?
= &'static str | &'static str
> Literais ficam gravados no executável e valem por todo o programa.

@@ Por que esta struct precisa de `<'a>`?
```rust
struct Leitor<'a> { texto: &'a str }
```
- [ ] Porque toda struct precisa de lifetime
- [x] Porque ela guarda uma referência, e o compilador precisa garantir que a struct não viva mais que o texto emprestado
- [ ] Para poder usar `#[derive(Debug)]`
- [ ] Para tornar o campo público
> Campos com referência sempre exigem lifetime explícito na struct.

@@ Um método recebe `&self` e outro parâmetro `&str`, e devolve `&str`. Sem anotação, de quem é o lifetime da saída?
- [x] De `self`, pela terceira regra de omissão
- [ ] Do parâmetro `&str`
- [ ] `'static`
- [ ] Não compila sem anotação
> Quando há `&self`, a saída recebe o lifetime de `self`.

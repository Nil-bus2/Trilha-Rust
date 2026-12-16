Todo valor em Rust tem um **tipo**, e o compilador precisa conhecer o tipo de cada variável antes de o programa rodar. Rust é uma linguagem de **tipagem estática**. Nesta lição você conhece os tipos **escalares**, que guardam um único valor: inteiros, números decimais, booleanos e caracteres.

> [!ANALOGIA]
> Tipos são como **formas de bolo**. A forma redonda de 20 cm só aceita massa nesse formato. Se você tentar colocar a massa de pudim, o fiscal (compilador) barra antes de ir ao forno.

## Inferência e anotação de tipo

Na maioria das vezes o Rust **deduz** o tipo. Quando não consegue, ou quando você quer deixar claro, use `: tipo`:

```rust
fn main() {
    let a = 42;               // deduzido: i32 (o padrão dos inteiros)
    let b: u8 = 200;          // anotado: inteiro sem sinal de 8 bits
    let c = 3.5;              // deduzido: f64 (o padrão dos decimais)
    let d: f32 = 3.5;         // anotado: decimal de 32 bits
    let e = 10u64;            // sufixo no próprio número também define o tipo
    println!("{a} {b} {c} {d} {e}");
}
```

Às vezes a anotação é **obrigatória**, porque há várias possibilidades:

```rust,erro
fn main() {
    let numero = "42".parse().expect("não é número");
}
```

Erro: *type annotations needed*. O `parse` pode gerar `i32`, `u8`, `f64`... Escreva `let numero: u32 = ...`.

## Inteiros

| Tamanho | Com sinal (pode ser negativo) | Sem sinal (só zero e positivos) |
| --- | --- | --- |
| 8 bits | `i8`: -128 a 127 | `u8`: 0 a 255 |
| 16 bits | `i16`: -32.768 a 32.767 | `u16`: 0 a 65.535 |
| 32 bits | `i32`: cerca de ±2,1 bilhões | `u32`: 0 a cerca de 4,3 bilhões |
| 64 bits | `i64`: cerca de ±9,2 quintilhões | `u64`: 0 a cerca de 18,4 quintilhões |
| 128 bits | `i128` | `u128` |
| tamanho do processador | `isize` | `usize` |

- `i` = *integer* com sinal; `u` = *unsigned*, sem sinal.
- Um tipo de **n** bits com sinal vai de −2ⁿ⁻¹ até 2ⁿ⁻¹ − 1; sem sinal, de 0 até 2ⁿ − 1.
- `usize` tem 64 bits num computador de 64 bits. É o tipo usado para **índices e tamanhos** de coleções.

Formas de escrever números inteiros:

| Forma | Exemplo |
| --- | --- |
| Decimal | `98_222` |
| Hexadecimal | `0xff` |
| Octal | `0o77` |
| Binário | `0b1111_0000` |
| Byte (só `u8`) | `b'A'` (vale 65) |

> [!DICA]
> Na dúvida, use `i32`. Para contagens e posições em listas, use `usize`. Para valores que nunca são negativos e têm limite pequeno (idade, nota de 0 a 10), `u8` economiza memória.

## Estouro (*overflow*)

O que acontece se um `u8` com 255 receber +1? Depende do modo de compilação:

- Em **debug** (`cargo run`): o programa **entra em pânico** e para, com a mensagem *attempt to add with overflow*.
- Em **release** (`--release`): o valor "dá a volta", como um hodômetro: 255 + 1 vira 0.

Como confiar nesse "dar a volta" é quase sempre um bug, a biblioteca padrão oferece métodos explícitos:

```rust
fn main() {
    let x: u8 = 250;
    println!("{:?}", x.checked_add(10));    // None: avisa que estourou
    println!("{}", x.wrapping_add(10));     // 4: dá a volta de propósito
    println!("{}", x.saturating_add(10));   // 255: trava no máximo
    println!("{:?}", x.overflowing_add(10)); // (4, true): resultado e se estourou
}
```

## Números decimais (ponto flutuante)

`f64` (padrão, mais preciso) e `f32`. Em código, o separador decimal é o **ponto**: `3.14`.

```rust
fn main() {
    let soma = 5 + 10;          // 15
    let diferenca = 95.5 - 4.3; // 91.2
    let produto = 4 * 30;       // 120
    let quociente = 56.7 / 32.2;
    let truncado = -5 / 3;      // -1: divisão de inteiros corta a parte decimal em direção ao zero
    let resto = 43 % 5;         // 3
    println!("{soma} {diferenca} {produto} {quociente} {truncado} {resto}");
    println!("{}", 0.1 + 0.2);  // 0.30000000000000004
}
```

> [!ATENCAO]
> Decimais em computadores são aproximações binárias. `0.1 + 0.2` não dá exatamente `0.3`. Nunca use `f64` para dinheiro; use inteiros em centavos (`i64`) ou uma crate de decimal exato.

### Rust não mistura tipos sozinho

```rust,erro
fn main() {
    let inteiro = 5;
    let decimal = 2.5;
    let total = inteiro + decimal; // erro: não dá para somar i32 com f64
}
```

Converta explicitamente com `as`: `inteiro as f64 + decimal`. Cuidado: `as` de um tipo maior para um menor **corta** o valor sem avisar (`300 as u8` vira `44`). Para conversões que podem falhar, use `u8::try_from(300)`, que devolve um `Result`.

## Booleanos

O tipo `bool` tem dois valores: `true` e `false`. Ocupa 1 byte e é o tipo das condições.

```rust
fn main() {
    let maior_de_idade = 20 >= 18;     // true
    let chovendo: bool = false;
    let sair = maior_de_idade && !chovendo; // E, NÃO
    println!("{sair}");
}
```

## Caracteres

`char` guarda **um** caractere Unicode, escrito entre **aspas simples**. Ocupa 4 bytes, então aceita acentos, letras de outros alfabetos e emojis.

```rust
fn main() {
    let letra = 'z';
    let acento = 'ç';
    let caranguejo = '🦀';
    println!("{letra} {acento} {caranguejo}");
    println!("{}", 'A' as u32); // 65: o código Unicode do caractere
}
```

> [!ATENCAO]
> `'a'` (aspas simples) é um `char`. `"a"` (aspas duplas) é um texto (`&str`), mesmo com uma letra só. São tipos diferentes.

> [!RESUMO]
> - Inteiros: `i8`…`i128`, `u8`…`u128`, `isize`, `usize`. Padrão: `i32`.
> - Decimais: `f64` (padrão) e `f32`. Divisão de inteiros corta a parte decimal.
> - Estouro gera pânico em debug; use `checked_`, `wrapping_`, `saturating_` para decidir o comportamento.
> - `bool` = `true`/`false`; `char` = um caractere Unicode entre aspas simples.
> - Sem conversão automática: use `as` ou `try_from`.

=== QUIZ ===

@@ Qual é o maior valor que cabe em um `u8`?
- [ ] 127
- [x] 255
- [ ] 256
- [ ] 65.535
> Sem sinal, 8 bits vão de 0 até 2⁸ − 1 = 255.

@@ O que imprime `println!("{}", 7 / 2);`?
- [ ] `3.5`
- [x] `3`
- [ ] `4`
- [ ] Não compila
> Os dois operandos são inteiros, então a divisão é inteira e a parte decimal é descartada.

@@ Este programa compila?
```rust
fn main() {
    let a: i32 = 10;
    let b: f64 = 2.0;
    println!("{}", a * b);
}
```
- [ ] Sim, imprime `20`
- [ ] Sim, imprime `20.0`
- [x] Não: não é possível multiplicar `i32` por `f64` sem conversão
> Rust não converte tipos numéricos automaticamente. Seria preciso `a as f64 * b`.

@@ Um programa em modo debug executa `let x: u8 = 255; let y = x + 1;` (com o valor vindo de uma entrada do usuário, sem o compilador poder prever). O que acontece?
- [ ] `y` vale 0
- [ ] `y` vale 256
- [x] O programa entra em pânico por estouro (*overflow*)
- [ ] `y` vale 255
> Em debug, estouro de inteiro causa pânico. Em release, o valor daria a volta para 0. Quando o compilador consegue prever o estouro com constantes, ele já recusa o código.

@@ Qual destes é um `char` válido?
- [ ] `"R"`
- [x] `'🦀'`
- [ ] `'ab'`
- [ ] `''`
> `char` usa aspas simples e contém exatamente um caractere Unicode, inclusive emojis.

@@ Qual método soma sem estourar, devolvendo o valor máximo do tipo quando passaria do limite?
- [ ] `wrapping_add`
- [ ] `checked_add`
- [x] `saturating_add`
- [ ] `overflowing_add`
> `saturating_add` "satura" no limite. `checked_add` devolve `None`, `wrapping_add` dá a volta e `overflowing_add` devolve o resultado com um aviso booleano.

@@ Qual tipo é usado para índices e tamanhos de coleções?
= usize
> `usize` tem o tamanho de um endereço de memória da máquina (64 bits em computadores de 64 bits).

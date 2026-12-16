Uma struct diz "este dado tem **isto E aquilo**". Um **enum** (enumeração) diz "este dado é **isto OU aquilo**". Enums em Rust são muito mais poderosos do que em outras linguagens: cada variante pode carregar dados diferentes. E é com um enum, `Option`, que Rust elimina o famoso valor nulo.

> [!ANALOGIA]
> Um semáforo está verde **ou** amarelo **ou** vermelho, nunca dois ao mesmo tempo. Já uma ficha de cadastro (struct) tem nome **e** e-mail **e** idade.

## Definindo um enum

```rust
#[derive(Debug)]
enum Naipe {
    Copas,
    Espadas,
    Ouros,
    Paus,
}

fn main() {
    let carta = Naipe::Copas;     // variantes ficam "dentro" do nome do enum
    println!("{:?}", carta);
}
```

## Variantes com dados

Cada variante pode carregar dados próprios, de tipos e quantidades diferentes:

```rust
#[derive(Debug)]
enum Mensagem {
    Sair,                          // sem dados
    Mover { x: i32, y: i32 },      // campos nomeados, como uma struct
    Escrever(String),              // um valor
    MudarCor(u8, u8, u8),          // vários valores, como uma tupla
}

impl Mensagem {
    fn descrever(&self) {
        println!("{:?}", self);
    }
}

fn main() {
    let msgs = [
        Mensagem::Mover { x: 10, y: -3 },
        Mensagem::Escrever(String::from("oi")),
        Mensagem::MudarCor(255, 0, 0),
        Mensagem::Sair,
    ];
    for m in &msgs {
        m.descrever();
    }
}
```

> [!PORQUE]
> **Por que não quatro structs?** Com quatro structs separadas, uma função não conseguiria receber "qualquer mensagem" com um único tipo. Com o enum, `fn processar(m: Mensagem)` aceita todas as variantes, e o compilador obriga você a tratar cada uma (você verá isso com `match`).

Um exemplo clássico: endereços IP, que são V4 **ou** V6, cada um com formato diferente:

```rust
#[derive(Debug)]
enum EnderecoIp {
    V4(u8, u8, u8, u8),
    V6(String),
}

fn main() {
    let casa = EnderecoIp::V4(127, 0, 0, 1);
    let loopback = EnderecoIp::V6(String::from("::1"));
    println!("{:?} {:?}", casa, loopback);
}
```

## `Option<T>`: o fim do nulo

Muitas linguagens têm `null`: um valor "vazio" que qualquer variável pode conter sem aviso. Quando o programa usa esse vazio como se fosse um valor de verdade, ele quebra. Tony Hoare, que inventou o `null` em 1965, mais tarde o chamou de seu "erro de um bilhão de dólares".

Rust **não tem null**. Quando um valor **pode não existir**, o próprio tipo diz isso, com o enum `Option`, que já vem pronto na biblioteca padrão:

```rust
enum Option<T> {   // T = qualquer tipo (você estudará generics no nível Avançado)
    None,          // não há valor
    Some(T),       // há um valor do tipo T
}
```

`Option`, `Some` e `None` são tão usados que estão sempre disponíveis, sem `use` e sem o prefixo `Option::`.

```rust
fn main() {
    let algum_numero = Some(5);           // Option<i32>
    let algum_texto = Some("oi");         // Option<&str>
    let nenhum: Option<i32> = None;       // precisa do tipo: None sozinho não diz qual T
    println!("{:?} {:?} {:?}", algum_numero, algum_texto, nenhum);
}
```

> [!ANALOGIA]
> `Option` é uma **caixa de presente**: pode ter algo dentro (`Some`) ou estar vazia (`None`). Você **não consegue** usar o presente sem antes abrir a caixa e olhar.

### Por que isso é melhor que null?

Porque `Option<i32>` e `i32` são **tipos diferentes**. Você não pode usar um no lugar do outro sem tratar o caso vazio:

```rust,erro
fn main() {
    let x: i32 = 5;
    let y: Option<i32> = Some(5);
    let soma = x + y;   // erro: não dá para somar i32 com Option<i32>
}
```

Isso força você a decidir, **no código**, o que fazer quando não houver valor. Em qualquer lugar onde o tipo é `i32` (e não `Option<i32>`), você tem certeza de que existe um valor.

## Usando `Option`

```rust
fn dividir(a: f64, b: f64) -> Option<f64> {
    if b == 0.0 { None } else { Some(a / b) }
}

fn main() {
    let r = dividir(10.0, 4.0);

    // 1. Valor padrão quando for None
    println!("{}", r.unwrap_or(0.0));

    // 2. Perguntar
    println!("{} {}", r.is_some(), r.is_none());

    // 3. Transformar o valor de dentro, se existir
    let dobro = r.map(|v| v * 2.0);   // Some(5.0); se fosse None, continuaria None
    println!("{:?}", dobro);

    // 4. Abrir com match (próxima lição em detalhes)
    match dividir(1.0, 0.0) {
        Some(v) => println!("resultado {v}"),
        None => println!("divisão por zero"),
    }
}
```

| Método | O que faz com `Some(v)` | O que faz com `None` |
| --- | --- | --- |
| `unwrap_or(padrao)` | devolve `v` | devolve `padrao` |
| `unwrap()` | devolve `v` | **entra em pânico** |
| `expect("msg")` | devolve `v` | entra em pânico com a mensagem |
| `map(f)` | `Some(f(v))` | `None` |
| `is_some()` / `is_none()` | `true` / `false` | `false` / `true` |

> [!ATENCAO]
> `unwrap()` derruba o programa quando encontra `None`. Use em testes e protótipos. Em código de verdade, prefira `match`, `if let`, `unwrap_or` ou o operador `?` (lição de erros).

> [!RESUMO]
> - Enums representam "um entre vários casos"; cada variante pode carregar dados diferentes.
> - Enums podem ter métodos em blocos `impl`.
> - `Option<T>` é `Some(valor)` ou `None` e substitui o null.
> - `Option<T>` e `T` são tipos diferentes: o compilador obriga a tratar o caso vazio.

=== QUIZ ===

@@ Qual destas é uma definição válida de enum com dados?
- [ ] `enum Forma { Circulo: f64, Quadrado: f64 }`
- [x] `enum Forma { Circulo(f64), Quadrado(f64) }`
- [ ] `enum Forma = Circulo(f64) | Quadrado(f64);`
- [ ] `struct Forma { Circulo(f64), Quadrado(f64) }`
> Variantes com dados usam parênteses (estilo tupla) ou chaves com campos nomeados.

@@ Este programa compila?
```rust
fn main() {
    let a: Option<u32> = Some(3);
    let b: u32 = 4;
    println!("{}", a + b);
}
```
- [ ] Sim, imprime `7`
- [x] Não: `Option<u32>` e `u32` são tipos diferentes
- [ ] Sim, imprime `Some(7)`
> É preciso abrir o `Option` antes, por exemplo `a.unwrap_or(0) + b`.

@@ O que imprime este programa?
```rust
fn main() {
    let x: Option<i32> = None;
    println!("{}", x.unwrap_or(42));
}
```
- [ ] `None`
- [ ] `0`
- [x] `42`
- [ ] Entra em pânico
> `unwrap_or` devolve o valor padrão quando o `Option` é `None`.

@@ O que acontece ao chamar `.unwrap()` em um `None`?
- [ ] Devolve 0
- [ ] Devolve um valor nulo
- [x] O programa entra em pânico
- [ ] Não compila
> `unwrap` só é seguro quando você tem certeza de que há um valor.

@@ Por que `let n = None;` sozinho não compila?
- [ ] Porque `None` é proibido em variáveis
- [x] Porque o compilador não consegue deduzir de que tipo é o `Option`
- [ ] Porque falta `use std::option`
- [ ] Porque precisa ser `mut`
> `None` não carrega valor, então nada indica o `T`. Escreva `let n: Option<i32> = None;`.

@@ Complete a variante de `Option` que indica que existe um valor: `___(5)`
= Some
> `Some(valor)` indica presença; `None` indica ausência.

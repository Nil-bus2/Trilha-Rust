**Padrões** (*patterns*) são uma sintaxe especial para combinar com a **forma** de um valor e extrair partes dele. Você já os usou em `match`, `if let` e `let (a, b) = ...`. Nesta lição você vê **todos os lugares** em que padrões aparecem, a diferença entre padrões que podem e que não podem falhar e o catálogo completo da sintaxe.

## Onde padrões aparecem

```rust
fn imprimir_coordenadas(&(x, y): &(i32, i32)) {       // 1. parâmetros de função
    println!("({x}, {y})");
}

fn main() {
    let (a, b, c) = (1, 2, 3);                          // 2. let

    match a {                                           // 3. braços de match
        1 => println!("um"),
        _ => println!("outro"),
    }

    let favorita: Option<&str> = None;
    if let Some(cor) = favorita {                       // 4. if let (com else if / else)
        println!("{cor}");
    } else if b == 2 {
        println!("sem cor favorita, mas b é 2");
    }

    let mut pilha = vec![1, 2, 3];
    while let Some(topo) = pilha.pop() {                // 5. while let
        println!("{topo}");
    }

    for (i, v) in ['a', 'b'].iter().enumerate() {       // 6. for
        println!("{i}: {v}");
    }

    let soma = |(x, y): (i32, i32)| x + y;              // 7. parâmetros de closures
    println!("{}", soma((c, 4)));

    imprimir_coordenadas(&(3, 5));
}
```

## Refutável ou irrefutável

| Tipo de padrão | Pode falhar? | Exemplo | Onde é aceito |
| --- | --- | --- | --- |
| **Irrefutável** | Não: combina com qualquer valor possível | `x`, `(a, b)` | `let`, parâmetros de função, `for` |
| **Refutável** | Sim | `Some(x)`, `1..=5` | `match`, `if let`, `while let`, `let ... else` |

```rust,erro
fn main() {
    let talvez: Option<i32> = Some(3);
    let Some(x) = talvez;   // erro: e se for None?
}
```

Erro: *refutable pattern in local binding*. Use `if let` ou `let ... else`. O contrário (padrão irrefutável num `if let`) só gera um aviso, porque não faz sentido testar algo que sempre combina.

## Catálogo de sintaxe

### Literais, nomes e o "ou"

```rust
fn main() {
    let x = 2;
    match x {
        1 | 2 => println!("um ou dois"),   // | = ou
        3..=7 => println!("de 3 a 7"),     // intervalo inclusivo (números e char)
        _ => println!("outro"),
    }

    let letra = 'k';
    match letra {
        'a'..='j' => println!("início do alfabeto"),
        'k'..='z' => println!("fim do alfabeto"),
        _ => println!("outro símbolo"),
    }
}
```

### Atenção: nomes fazem sombra

```rust
fn main() {
    let x = Some(5);
    let y = 10;
    match x {
        Some(50) => println!("50"),
        Some(y) => println!("y = {y}"),   // ESTE y é novo: pega qualquer valor (5)
        _ => println!("outro"),
    }
    println!("fora: y = {y}");            // 10: o y de fora não mudou
}
```

Um nome dentro de um padrão **sempre cria uma variável nova**. Para comparar com o `y` de fora, use uma guarda: `Some(n) if n == y`.

### Desestruturando structs, enums e aninhados

```rust
struct Ponto { x: i32, y: i32 }

enum Cor { Rgb(u8, u8, u8), Hsv(u16, u8, u8) }

enum Mensagem {
    Sair,
    Mover { x: i32, y: i32 },
    Escrever(String),
    MudarCor(Cor),
}

fn main() {
    let p = Ponto { x: 0, y: 7 };
    let Ponto { x: a, y: b } = p;            // renomeando os campos
    let Ponto { x, y } = p;                  // atalho: variáveis com o nome dos campos
    println!("{a} {b} {x} {y}");

    match p {
        Ponto { x, y: 0 } => println!("no eixo x, em {x}"),     // campo com valor fixo
        Ponto { x: 0, y } => println!("no eixo y, em {y}"),
        Ponto { x, y } => println!("fora dos eixos: ({x}, {y})"),
    }

    let msgs = [
        Mensagem::MudarCor(Cor::Hsv(0, 160, 255)),
        Mensagem::Mover { x: 1, y: 2 },
        Mensagem::Escrever(String::from("oi")),
        Mensagem::Sair,
        Mensagem::MudarCor(Cor::Rgb(1, 2, 3)),
    ];
    for m in &msgs {
        match m {
            Mensagem::MudarCor(Cor::Rgb(r, g, b)) => println!("rgb {r},{g},{b}"),  // aninhado
            Mensagem::MudarCor(Cor::Hsv(h, s, v)) => println!("hsv {h},{s},{v}"),
            Mensagem::Mover { x, y } => println!("mover para {x},{y}"),
            Mensagem::Escrever(t) => println!("texto: {t}"),
            Mensagem::Sair => println!("sair"),
        }
    }

    let ((pes, polegadas), Ponto { x, y }) = ((3, 10), Ponto { x: 3, y: -10 }); // misturando tudo
    println!("{pes} {polegadas} {x} {y}");
}
```

### Ignorando partes

```rust
fn main() {
    let numeros = (2, 4, 8, 16, 32);
    let (primeiro, _, terceiro, _, quinto) = numeros;   // _ ignora um valor
    let (inicio, .., fim) = numeros;                     // .. ignora o resto
    println!("{primeiro} {terceiro} {quinto} {inicio} {fim}");

    struct P3 { x: i32, y: i32, z: i32 }
    let origem = P3 { x: 0, y: 0, z: 0 };
    let P3 { x, .. } = origem;                           // só o campo x
    println!("{x} {} {}", origem.y, origem.z);

    let _nao_usada = 5;   // nome começando com _: o compilador não avisa que não foi usada
}
```

> [!ATENCAO]
> `_` sozinho **não** cria variável, então não move nada. Já `_nome` é uma variável de verdade: **move** o valor. Em `if let Some(_s) = texto_opcional`, a `String` é movida; em `if let Some(_) = texto_opcional`, não.

### Guardas: condições extras

```rust
fn main() {
    let num = Some(4);
    match num {
        Some(x) if x % 2 == 0 => println!("{x} é par"),
        Some(x) => println!("{x} é ímpar"),
        None => (),
    }

    let x = 4;
    let y = false;
    match x {
        4 | 5 | 6 if y => println!("sim"),   // a guarda vale para TODO o "4 | 5 | 6"
        _ => println!("não"),                // imprime "não"
    }
}
```

O compilador não consegue analisar guardas para verificar exaustividade, por isso um braço "pega tudo" costuma ser necessário.

### Vinculando com `@`

`@` permite **testar** um valor contra um padrão e, ao mesmo tempo, **guardá-lo** numa variável:

```rust
enum Msg { Ola { id: i32 } }

fn main() {
    let m = Msg::Ola { id: 5 };
    match m {
        Msg::Ola { id: id_valido @ 3..=7 } => println!("id no intervalo: {id_valido}"),
        Msg::Ola { id: 10..=12 } => println!("id em outro intervalo"),
        Msg::Ola { id } => println!("outro id: {id}"),
    }
}
```

### Fatias

```rust
fn descrever(v: &[i32]) -> String {
    match v {
        [] => "vazia".to_string(),
        [x] => format!("um item: {x}"),
        [primeiro, .., ultimo] => format!("de {primeiro} até {ultimo}"),
    }
}

fn main() {
    println!("{}", descrever(&[]));
    println!("{}", descrever(&[7]));
    println!("{}", descrever(&[1, 2, 3, 4]));
}
```

### Referências e `ref`

Ao combinar uma **referência** com um padrão, o Rust ajusta automaticamente: as variáveis do padrão viram referências (é o *default binding mode*). Por isso `match &opcao { Some(s) => ... }` dá `s: &String` sem mover nada. Em código antigo você verá a palavra `ref` (`Some(ref s)`), que faz a mesma coisa explicitamente.

> [!RESUMO]
> - Padrões aparecem em `let`, `match`, `if let`, `while let`, `for`, parâmetros e closures.
> - Irrefutáveis (sempre combinam) x refutáveis (podem falhar).
> - Sintaxe: literais, `|`, intervalos `a..=b`, desestruturação, `_`, `..`, guardas `if`, `@`, fatias `[a, .., b]`.
> - Nomes em padrões criam variáveis novas (sombra); `_` não move, `_nome` move.

=== QUIZ ===

@@ Este programa compila?
```rust
fn main() {
    let v: Option<u8> = Some(1);
    let Some(n) = v;
    println!("{n}");
}
```
- [ ] Sim, imprime `1`
- [x] Não: `Some(n)` é refutável e `let` exige um padrão irrefutável
> Use `if let Some(n) = v { ... }` ou `let Some(n) = v else { return; };`.

@@ O que imprime este programa?
```rust
fn main() {
    let x = 7;
    let r = match x {
        n @ 1..=5 => n * 10,
        n @ 6..=9 => n * 100,
        _ => 0,
    };
    println!("{r}");
}
```
- [ ] `70`
- [x] `700`
- [ ] `0`
- [ ] Não compila
> 7 está em `6..=9`; `@` guarda o valor em `n`.

@@ O que imprime este programa?
```rust
fn main() {
    let y = 3;
    match Some(5) {
        Some(y) => println!("{y}"),
        None => println!("nada"),
    }
}
```
- [ ] `3`
- [x] `5`
- [ ] `nada`
- [ ] Não compila
> O `y` do padrão é uma variável nova, que faz sombra ao `y` de fora.

@@ Qual padrão combina com uma fatia de pelo menos dois elementos, pegando o primeiro e o último?
- [ ] `[a, b]`
- [x] `[a, .., b]`
- [ ] `[a, _, b]`
- [ ] `(a, .., b)`
> `..` dentro de um padrão de fatia pula qualquer quantidade de elementos (inclusive zero).

@@ Em `if let Some(_) = opcao_string { }`, a `String` dentro de `opcao_string` é movida?
- [x] Não: `_` não cria variável, então nada é movido
- [ ] Sim, sempre
- [ ] Só se `opcao_string` for `mut`
> Com `_s`, que é uma variável, a `String` seria movida.

@@ Qual símbolo, dentro de um padrão, testa o valor contra um intervalo e ao mesmo tempo o guarda numa variável?
= @
> `id @ 3..=7` combina com 3 a 7 e guarda o valor em `id`.

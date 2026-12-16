Tipos **compostos** agrupam vários valores em um só. Rust tem dois tipos compostos primitivos: **tuplas**, que juntam valores de tipos diferentes, e **arrays**, que guardam valores do mesmo tipo em quantidade fixa.

## Tuplas: a marmita com divisórias

Uma tupla junta valores de **tipos diferentes** em um único pacote, com tamanho fixo.

> [!ANALOGIA]
> Uma marmita com três divisórias: arroz, feijão e salada. Cada compartimento tem seu tipo de comida, e a quantidade de compartimentos não muda depois de fabricada.

```rust
fn main() {
    let pessoa: (&str, u8, f64) = ("Ana", 30, 1.68);

    // 1. Acesso por posição, com ponto + índice (começa em 0)
    println!("Nome: {}", pessoa.0);
    println!("Idade: {}", pessoa.1);

    // 2. Desestruturação: "desmontar" a tupla em variáveis
    let (nome, idade, altura) = pessoa;
    println!("{nome} tem {idade} anos e {altura} m");

    // Ignorando partes com _
    let (_, so_idade, _) = pessoa;
    println!("{so_idade}");
}
```

### Tuplas como retorno de função

Tuplas são o jeito mais simples de uma função devolver **mais de um valor**:

```rust
fn min_max(a: i32, b: i32) -> (i32, i32) {
    if a < b { (a, b) } else { (b, a) }
}

fn main() {
    let (menor, maior) = min_max(9, 4);
    println!("menor = {menor}, maior = {maior}");
}
```

### A tupla vazia: `()`

A tupla sem nenhum elemento, `()`, se chama **unit** ("unidade"). Ela representa "nenhum valor útil". Funções que não devolvem nada, como `main`, na verdade devolvem `()`. Você verá esse tipo em mensagens de erro como *expected `i32`, found `()`*: isso quase sempre significa um `;` sobrando no fim de uma função.

### Tuplas mutáveis

```rust
fn main() {
    let mut ponto = (0, 0);
    ponto.0 = 5;            // só funciona porque a tupla é mut
    println!("{:?}", ponto); // (5, 0)
}
```

## Arrays: a caixa de ovos

Um array guarda vários valores do **mesmo tipo**, com **tamanho fixo** decidido na compilação. Os valores ficam lado a lado na memória.

> [!ANALOGIA]
> Uma caixa de ovos de 12 lugares. Só cabem ovos (mesmo tipo) e sempre exatamente 12 lugares (tamanho fixo). Se você precisa de uma caixa que cresce, use um `Vec`, que aparece no nível Médio.

```rust
fn main() {
    let notas = [8, 7, 10, 9];            // tipo deduzido: [i32; 4]
    let meses: [&str; 3] = ["jan", "fev", "mar"];
    let zeros = [0; 5];                   // [0, 0, 0, 0, 0]: valor ; quantidade

    println!("primeira nota: {}", notas[0]);
    println!("tamanho: {}", notas.len());
    println!("{:?}", meses);
    println!("{:?}", zeros);
}
```

O tipo de um array é escrito `[tipo; tamanho]`. Então `[i32; 4]` e `[i32; 5]` são **tipos diferentes**.

> [!PORQUE]
> **Por que o índice começa em 0?** O índice mede a **distância** a partir do início. O primeiro elemento está a zero passos do começo; o segundo, a um passo. É assim também em C, Python e JavaScript.

## Acesso fora dos limites

O que acontece se você pedir a posição 10 de um array de 4?

```rust,panic
fn main() {
    let notas = [8, 7, 10, 9];
    let indice = notas.len() + 6; // 10, calculado durante a execução
    println!("{}", notas[indice]);
}
```

O programa **entra em pânico** com *index out of bounds: the len is 4 but the index is 10*. Rust **sempre confere** o índice antes de acessar a memória.

> [!PORQUE]
> Em C, ler a posição 10 de um array de 4 lê "o que estiver lá" na memória: dados de outra variável, lixo, ou até senhas. Esse tipo de falha já causou inúmeras brechas de segurança. Rust prefere parar o programa a deixar acontecer uma leitura inválida de memória. Quando o índice é uma constante óbvia, como `notas[10]`, o compilador já recusa na compilação.

Para acessar com segurança, sem risco de pânico, use `.get()`, que devolve um `Option`:

```rust
fn main() {
    let notas = [8, 7, 10, 9];
    match notas.get(10) {
        Some(nota) => println!("nota: {nota}"),
        None => println!("essa posição não existe"),
    }
}
```

## Percorrendo um array

```rust
fn main() {
    let notas = [8, 7, 10, 9];
    let mut soma = 0;
    for nota in notas {
        soma += nota;
    }
    let media = soma as f64 / notas.len() as f64;
    println!("média: {media}"); // 8.5
}
```

## Arrays de arrays

```rust
fn main() {
    let tabuleiro = [[' ', 'X', ' '],
                     ['O', 'X', ' '],
                     [' ', 'X', 'O']];
    println!("centro: {}", tabuleiro[1][1]); // X
}
```

> [!RESUMO]
> - Tupla: tipos diferentes, tamanho fixo, acesso com `.0`, `.1`; pode ser desestruturada com `let (a, b) = ...`.
> - `()` é a tupla vazia, o "nada" de Rust.
> - Array: mesmo tipo, tamanho fixo, tipo `[T; N]`, acesso com `[i]` a partir de 0.
> - Índice inválido causa pânico; `.get(i)` devolve `Option` e nunca entra em pânico.

=== QUIZ ===

@@ Qual é o tipo de `[1.5, 2.0, 3.25]`?
- [ ] `[f64]`
- [x] `[f64; 3]`
- [ ] `(f64, f64, f64)`
- [ ] `[3; f64]`
> O tipo de um array inclui o tipo dos elementos e o tamanho: `[f64; 3]`.

@@ O que este programa imprime?
```rust
fn main() {
    let t = (10, "dez", 'X');
    let (a, _, c) = t;
    println!("{} {}", a + 1, c);
}
```
- [x] `11 X`
- [ ] `10 dez`
- [ ] `11 dez`
- [ ] Não compila
> A desestruturação pega o primeiro e o terceiro elementos; o `_` ignora o texto.

@@ Como acessar o segundo elemento da tupla `p`?
= p.1
> Os índices de tupla começam em 0, então o segundo elemento é `p.1`.

@@ O que acontece ao executar este programa?
```rust
fn main() {
    let a = [1, 2, 3];
    let i = a.len();
    println!("{}", a[i]);
}
```
- [ ] Imprime `3`
- [ ] Imprime um valor aleatório da memória
- [x] Entra em pânico: índice 3 fora dos limites
- [ ] Imprime `0`
> `len()` é 3, mas os índices válidos são 0, 1 e 2. Rust confere o acesso e para o programa em vez de ler memória inválida.

@@ O que `[7; 4]` cria?
- [ ] Um array `[7, 4]`
- [x] Um array com quatro elementos valendo 7: `[7, 7, 7, 7]`
- [ ] Um array de sete elementos valendo 4
- [ ] Uma tupla
> A sintaxe é `[valor; quantidade]`.

@@ Uma função termina com `x + 1;` (com ponto e vírgula) mas declara `-> i32`. O erro diz *expected `i32`, found `()`*. O que é `()`?
- [ ] Um array vazio
- [x] A tupla vazia (unit), o "nenhum valor" que uma instrução produz
- [ ] Um ponteiro nulo
- [ ] Um erro de digitação
> O `;` transforma a expressão em instrução, que não produz valor. Então o corpo termina produzindo `()`.

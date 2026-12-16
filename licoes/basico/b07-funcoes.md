Funções são **receitas com nome**: você escreve uma vez e usa quantas vezes quiser. Nesta lição você aprende a declarar funções com parâmetros e retorno, e entende a ideia que mais diferencia Rust de outras linguagens: **quase tudo é uma expressão**.

## Declarando e chamando

```rust
fn main() {
    println!("início");
    saudar("Ana");
    saudar("Bruno");
}

fn saudar(nome: &str) {
    println!("Olá, {nome}!");
}
```

- `fn` declara a função; o nome segue o padrão `snake_case`.
- A ordem não importa: `saudar` pode vir depois de `main`. O compilador lê o arquivo inteiro antes.
- `nome: &str` é um **parâmetro**: um ingrediente que a função recebe. O valor passado na chamada (`"Ana"`) se chama **argumento**.

> [!PORQUE]
> **Por que o tipo do parâmetro é obrigatório?** Porque a assinatura da função é um **contrato**. Com os tipos escritos, o compilador confere cada chamada sem precisar ler o corpo da função, e as mensagens de erro ficam muito mais claras. Dentro do corpo, o Rust deduz tipos à vontade.

## Vários parâmetros

```rust
fn mostrar_medida(valor: f64, unidade: char) {
    println!("{valor}{unidade}");
}

fn main() {
    mostrar_medida(36.5, '°');
}
```

## Instruções e expressões

Esta é a ideia mais importante da lição:

- Uma **instrução** (*statement*) faz uma ação e **não produz valor**. Exemplo: `let x = 5;`.
- Uma **expressão** (*expression*) **produz um valor**. Exemplos: `5`, `x + 1`, a chamada `dobro(3)`, um `if`, um bloco `{ }`.

```rust,erro
fn main() {
    let x = (let y = 6); // erro: let é instrução, não produz valor
}
```

Em C você pode escrever `x = y = 6`, porque atribuição produz valor. Em Rust não.

### Blocos são expressões

Um bloco `{ }` produz o valor da **última expressão sem `;`**:

```rust
fn main() {
    let y = {
        let x = 3;
        x + 1        // sem ponto e vírgula: este é o valor do bloco
    };
    println!("y = {y}"); // 4
}
```

> [!ANALOGIA]
> O `;` é como **fechar a tampa de uma panela**: o que estava dentro não sai mais. Sem `;`, a última linha "serve o prato" para quem pediu.

## Retornando valores

O tipo de retorno vem depois de `->`. O valor devolvido é a última expressão do corpo:

```rust
fn dobro(x: i32) -> i32 {
    x * 2
}

fn main() {
    let d = dobro(21);
    println!("{d}"); // 42
}
```

Também existe `return`, usado principalmente para **sair mais cedo**:

```rust
fn dividir(a: f64, b: f64) -> f64 {
    if b == 0.0 {
        return 0.0;   // sai imediatamente
    }
    a / b
}

fn main() {
    println!("{} {}", dividir(9.0, 3.0), dividir(1.0, 0.0));
}
```

### O erro clássico do `;` sobrando

```rust,erro
fn mais_um(x: i32) -> i32 {
    x + 1;
}

fn main() {
    println!("{}", mais_um(5));
}
```

Mensagem: *mismatched types: expected `i32`, found `()`*, seguida de *help: remove this semicolon to return this value*. O `;` transformou a expressão em instrução, e o corpo passou a produzir `()`.

## Funções que não devolvem nada

Se não há `->`, a função devolve `()` (unit). São as funções que só **fazem algo**, como imprimir.

```rust
fn linha() {
    println!("----------");
}

fn main() {
    linha();
    let nada = linha(); // nada é do tipo ()
    println!("{:?}", nada);
}
```

## Comentários

```rust
// Comentário de linha: vai até o fim da linha.

/* Comentário de bloco:
   pode ocupar várias linhas. */

/// Comentário de documentação: descreve o item logo abaixo.
/// Vira página HTML com `cargo doc` e aparece ao passar o mouse no editor.
fn area_quadrado(lado: f64) -> f64 {
    lado * lado // comentário no fim da linha também vale
}

fn main() {
    println!("{}", area_quadrado(3.0));
}
```

> [!DICA]
> Bons comentários explicam **por que** o código faz algo. O **o quê** o próprio código já mostra. `// soma 1 em x` não ajuda; `// a contagem começa em 1 porque o usuário vê "Rodada 1"` ajuda.

> [!RESUMO]
> - Parâmetros sempre têm tipo; o retorno vem depois de `->`.
> - Instruções terminam em `;` e não produzem valor. Expressões produzem.
> - Blocos, `if` e chamadas de função são expressões.
> - A última expressão sem `;` é o valor devolvido. `return` serve para sair antes.
> - Função sem `->` devolve `()`.

=== QUIZ ===

@@ O que este programa imprime?
```rust
fn main() {
    let v = {
        let a = 2;
        let b = 3;
        a * b
    };
    println!("{v}");
}
```
- [x] `6`
- [ ] `()`
- [ ] `5`
- [ ] Não compila
> O bloco produz o valor da última expressão sem `;`: `a * b` = 6.

@@ Este programa compila?
```rust
fn quadrado(n: i32) -> i32 {
    n * n;
}

fn main() {
    println!("{}", quadrado(4));
}
```
- [ ] Sim, imprime `16`
- [ ] Sim, imprime `()`
- [x] Não: o `;` faz o corpo produzir `()` em vez de `i32`
> Remova o `;` de `n * n` para que ela seja a expressão de retorno.

@@ Qual destas assinaturas está correta para uma função que recebe dois inteiros e devolve um booleano?
- [ ] `fn igual(a, b) -> bool`
- [x] `fn igual(a: i32, b: i32) -> bool`
- [ ] `fn igual(a: i32, b: i32): bool`
- [ ] `function igual(a: i32, b: i32) -> bool`
> Parâmetros precisam de tipo, e o retorno é indicado com `->`.

@@ O que uma função sem `->` na assinatura devolve?
- [ ] Nada, ela não pode ser usada em um `let`
- [x] `()`, a tupla vazia
- [ ] `0`
- [ ] `null`
> Toda função devolve algo. Sem `->`, ela devolve `()`, que significa "nenhum valor útil". Rust não tem `null`.

@@ Qual palavra-chave faz a função sair imediatamente, devolvendo um valor antes da última linha?
= return
> `return valor;` sai da função na hora. No fim da função, o mais comum é escrever só a expressão, sem `return`.

@@ Qual tipo de comentário é transformado em documentação pelo `cargo doc`?
- [ ] `// texto`
- [ ] `/* texto */`
- [x] `/// texto`
- [ ] `# texto`
> Comentários com três barras documentam o item logo abaixo e aparecem na documentação gerada.

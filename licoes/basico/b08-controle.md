Até aqui o programa seguia em linha reta. Agora ele aprende a **escolher caminhos** (`if`) e a **repetir tarefas** (`loop`, `while`, `for`). Com isso, você termina o nível Básico pronto para escrever programas de verdade.

## `if`: a bifurcação na estrada

```rust
fn main() {
    let temperatura = 28;

    if temperatura >= 30 {
        println!("Praia!");
    } else if temperatura >= 20 {
        println!("Parque.");
    } else {
        println!("Cinema.");
    }
}
```

- As condições são testadas **de cima para baixo**. A primeira verdadeira executa seu bloco e as demais nem são avaliadas.
- Não há parênteses obrigatórios em volta da condição, mas as **chaves são obrigatórias**, mesmo para uma linha só.

### A condição precisa ser `bool`

```rust,erro
fn main() {
    let numero = 3;
    if numero {
        println!("tem número");
    }
}
```

Erro: *expected `bool`, found integer*. Em JavaScript ou C, `3` seria considerado "verdadeiro". Rust não faz essa conversão: escreva a pergunta completa, como `if numero != 0`.

### `if` é uma expressão

Como `if` produz um valor, ele pode ficar do lado direito de um `let`:

```rust
fn main() {
    let idade = 15;
    let ingresso = if idade < 12 { "infantil" } else { "inteiro" };
    println!("{ingresso}");
}
```

Os dois braços precisam produzir o **mesmo tipo**:

```rust,erro
fn main() {
    let condicao = true;
    let valor = if condicao { 5 } else { "seis" };
}
```

O compilador precisa saber **um** tipo para `valor` antes de rodar o programa, por isso recusa.

## `loop`: repete até alguém mandar parar

```rust
fn main() {
    let mut contador = 0;

    let resultado = loop {
        contador += 1;
        if contador == 10 {
            break contador * 2;   // sai do loop DEVOLVENDO um valor
        }
    };

    println!("resultado = {resultado}"); // 20
}
```

`break valor` faz o `loop` inteiro virar uma expressão. É ótimo para "tente até conseguir".

### Rótulos para loops aninhados

Com loops dentro de loops, `break` e `continue` agem no **mais interno**. Para escolher outro, dê um nome (rótulo) começando com `'`:

```rust
fn main() {
    let mut linha = 0;
    'externo: loop {
        let mut coluna = 0;
        loop {
            if coluna == 3 { break; }               // sai só do loop interno
            if linha == 2 { break 'externo; }        // sai dos dois
            println!("({linha}, {coluna})");
            coluna += 1;
        }
        linha += 1;
    }
    println!("fim");
}
```

## `while`: repete enquanto a condição for verdadeira

```rust
fn main() {
    let mut n = 3;
    while n > 0 {
        println!("{n}...");
        n -= 1;
    }
    println!("Decolar! 🚀");
}
```

## `for`: percorre uma coleção ou um intervalo

```rust
fn main() {
    let frutas = ["maçã", "banana", "uva"];
    for fruta in frutas {
        println!("Eu gosto de {fruta}");
    }

    for i in 1..=5 {            // 1, 2, 3, 4, 5
        println!("7 x {i} = {}", 7 * i);
    }

    for i in (1..4).rev() {     // 3, 2, 1: rev() inverte a ordem
        println!("{i}");
    }

    for (posicao, fruta) in frutas.iter().enumerate() { // posição + item
        println!("{posicao}: {fruta}");
    }
}
```

> [!PORQUE]
> **Por que preferir `for` a `while` com índice?** Com `while i < 5 { lista[i] ... }` você pode errar a conta e acessar uma posição inexistente (pânico), e o programa ainda confere o limite a cada volta. Com `for item in lista`, errar o limite é impossível e o compilador gera código mais rápido.

## Escolhendo a repetição certa

| Situação | Use |
| --- | --- |
| Passar por cada item de uma coleção ou intervalo | `for` |
| Repetir enquanto uma condição for verdadeira | `while` |
| Repetir até um evento, ou devolver um valor ao sair | `loop` + `break` |

`break` sai do laço; `continue` pula para a próxima volta. Os dois funcionam nos três tipos de repetição.

> [!DESAFIO]
> **FizzBuzz**, o clássico de entrevistas: de 1 a 30, imprima "Fizz" para múltiplos de 3, "Buzz" para múltiplos de 5, "FizzBuzz" para múltiplos dos dois, e o número nos outros casos. Dica: teste primeiro o caso dos dois (`i % 15 == 0`).

> [!RESUMO]
> - `if` exige uma condição `bool` e é uma expressão: os braços devem ter o mesmo tipo.
> - `loop` repete para sempre; `break valor` sai devolvendo um valor.
> - Rótulos (`'externo`) escolhem qual laço interromper.
> - `while` repete com condição; `for` percorre coleções e intervalos e é o mais seguro.

=== QUIZ ===

@@ O que este programa imprime?
```rust
fn main() {
    let mut x = 1;
    let r = loop {
        x *= 3;
        if x > 20 { break x; }
    };
    println!("{r}");
}
```
- [ ] `9`
- [ ] `20`
- [x] `27`
- [ ] Não compila
> x passa por 3, 9, 27. Quando chega a 27 (> 20), o `break x` devolve 27.

@@ Este programa compila?
```rust
fn main() {
    let ativo = 1;
    if ativo {
        println!("ligado");
    }
}
```
- [ ] Sim, imprime `ligado`
- [x] Não: a condição de um `if` precisa ser `bool`
- [ ] Sim, mas não imprime nada
> Rust não converte números em booleanos. Escreva `if ativo == 1`.

@@ Quantas linhas este programa imprime?
```rust
fn main() {
    for i in 2..6 {
        println!("{i}");
    }
}
```
- [ ] 3
- [x] 4
- [ ] 5
- [ ] 6
> `2..6` vai de 2 até 5 (o fim é excluído): 2, 3, 4, 5.

@@ Este programa compila?
```rust
fn main() {
    let nota = 7;
    let status = if nota >= 6 { "aprovado" } else { 0 };
    println!("{status}");
}
```
- [ ] Sim, imprime `aprovado`
- [x] Não: os braços do `if` têm tipos diferentes
- [ ] Sim, imprime `0`
> `status` precisa ter um único tipo, conhecido na compilação. Texto e número são incompatíveis.

@@ Dentro de dois loops aninhados, como sair dos DOIS de uma vez?
- [ ] `break; break;`
- [x] Dar um rótulo ao loop externo (`'fora: loop`) e usar `break 'fora;`
- [ ] `return break;`
- [ ] `exit;`
> Rótulos começam com apóstrofo e permitem que `break` e `continue` atuem em um laço específico.

@@ Que palavra-chave pula o resto da volta atual e passa para a próxima iteração?
= continue
> `continue` vai direto para a próxima volta; `break` encerra o laço.

Agora que o programa roda, vamos abrir o capô e entender **cada caractere** do "Olá, mundo!" e as várias formas de mostrar informações na tela com `println!`.

## O programa, linha a linha

```rust
fn main() {
    println!("Olá, mundo!");
}
```

| Pedaço | Nome | O que significa |
| --- | --- | --- |
| `fn` | palavra-chave | "Vou declarar uma **função**", uma receita com nome |
| `main` | nome da função | Nome especial: todo programa executável **começa** por ela |
| `()` | lista de parâmetros | Os ingredientes que a função recebe; aqui, nenhum |
| `{ }` | corpo | Início e fim das instruções da função |
| `println!` | macro | Imprime um texto e pula de linha |
| `"Olá, mundo!"` | literal de texto | Um texto fixo escrito no código, sempre entre aspas duplas |
| `;` | fim de instrução | Como o ponto final de uma frase |

> [!ANALOGIA]
> A função `main` é a **porta da frente** da casa. Não importa quantos cômodos (funções) existam: a visita sempre entra pela porta da frente.

## Por que `println!` tem um ponto de exclamação?

O `!` indica que `println!` é uma **macro**, e não uma função comum. Uma macro é um "atalho que escreve código": antes de compilar, o Rust expande `println!(...)` em um código maior que formata o texto e o envia para a tela.

> [!PORQUE]
> Funções em Rust recebem sempre a mesma quantidade de argumentos. Mas `println!` aceita um texto sozinho, ou um texto com 1, 2, 10 valores. Isso só é possível com macro. Além disso, a macro confere **durante a compilação** se a quantidade de `{}` bate com a quantidade de valores. Em C, um erro desses só aparece quando o programa já está rodando.

## Mostrando valores com `{}`

As chaves `{}` dentro do texto são **espaços reservados**: cada uma é substituída por um valor, na ordem.

```rust
fn main() {
    let nome = "Ferris";
    let idade = 7;

    println!("{} tem {} anos", nome, idade);   // posicional
    println!("{nome} tem {idade} anos");        // nome da variável direto nas chaves
    println!("{0} e {0} de novo, depois {1}", "eco", "fim"); // índice explícito
    println!("Soma: {}", 2 + 3);               // qualquer expressão serve como valor
}
```

## Formatação fina

Depois de `:` dentro das chaves vêm opções de formatação:

```rust
fn main() {
    let pi = 3.14159265;
    println!("[{:.2}]", pi);       // [3.14]       duas casas decimais
    println!("[{:>8}]", "dir");    // [     dir]   alinhado à direita em 8 colunas
    println!("[{:<8}]", "esq");    // [esq     ]   alinhado à esquerda
    println!("[{:^8}]", "meio");   // [  meio  ]   centralizado
    println!("[{:08.3}]", pi);     // [0003.142]   zeros à esquerda, 3 casas
    println!("[{:b}]", 10);        // [1010]       binário
    println!("[{:x}]", 255);       // [ff]         hexadecimal
    println!("[{:?}]", (1, "a"));  // [(1, "a")]   modo de depuração
}
```

> [!DICA]
> Guarde estes dois: `{}` mostra o valor "bonito", para pessoas (*Display*), e `{:?}` mostra o valor "técnico", para programadores (*Debug*). Muitos tipos, como listas e tuplas, só aceitam `{:?}`. Use `{:#?}` para uma versão com quebras de linha, ótima para estruturas grandes.

## A família de macros de saída

| Macro | O que faz |
| --- | --- |
| `println!` | Escreve na saída padrão e pula linha |
| `print!` | Escreve na saída padrão **sem** pular linha |
| `eprintln!` | Escreve na **saída de erro** (útil para mensagens de erro) e pula linha |
| `format!` | Não imprime: **devolve** o texto formatado como `String` |
| `dbg!` | Mostra arquivo, linha, expressão e valor; ótimo para depurar |

```rust
fn main() {
    print!("Carregando");
    print!("...");
    println!(" pronto!");                  // Carregando... pronto!

    let mensagem = format!("{}-{}", "ab", 12);
    println!("{mensagem}");                // ab-12

    let x = dbg!(5 * 2);                   // mostra [src/main.rs:linha:coluna] 5 * 2 = 10
    println!("{x}");
}
```

## Escapando caracteres especiais

Para imprimir chaves de verdade, dobre-as: `{{` e `}}`. Dentro do texto, `\n` pula linha, `\t` é tabulação, `\"` é uma aspa e `\\` é uma barra invertida.

```rust
fn main() {
    println!("Chaves: {{}} e aspas: \"oi\"");  // Chaves: {} e aspas: "oi"
    println!("Linha 1\nLinha 2\tcom tab");
    println!(r"Texto cru: \n não vira quebra aqui"); // r"..." ignora os escapes
}
```

## Quando o fiscal reclama

Se o número de `{}` não bater com os valores, o programa **nem compila**:

```rust,erro
fn main() {
    println!("{} e {}", 1);
}
```

O compilador responde algo como *2 positional arguments in format string, but there is 1 argument*. Leia as mensagens de erro do Rust com calma: elas costumam apontar a linha exata e até sugerir a correção.

> [!RESUMO]
> - `fn main()` é onde o programa começa.
> - `!` no nome indica macro; `println!` confere os `{}` durante a compilação.
> - `{}` para pessoas, `{:?}` para depuração, `{:.2}` para casas decimais.
> - `format!` devolve o texto; `eprintln!` escreve na saída de erro; `dbg!` ajuda a depurar.

=== QUIZ ===

@@ O que o `!` em `println!` indica?
- [ ] Que a função é perigosa
- [x] Que é uma macro, expandida em código antes da compilação
- [ ] Que o texto será impresso em maiúsculas
- [ ] Que a linha não pode falhar
> O `!` marca macros. Elas permitem número variável de argumentos e conferem o formato em tempo de compilação.

@@ Este programa compila?
```rust
fn main() {
    let x = 10;
    println!("x = {} e y = {}", x);
}
```
- [ ] Sim, e imprime `x = 10 e y = `
- [ ] Sim, e imprime `x = 10 e y = {}`
- [x] Não: há dois `{}` mas só um valor
> O `println!` exige um valor para cada `{}` posicional. O erro aparece na compilação, antes de o programa rodar.

@@ O que este código imprime?
```rust
fn main() {
    println!("{:.1}", 2.75);
}
```
- [ ] `2.75`
- [x] `2.8`
- [ ] `2.7`
- [ ] `3`
> `{:.1}` mostra uma casa decimal, arredondando. 2,75 vira 2,8.

@@ Qual macro devolve o texto formatado como `String`, sem imprimir nada?
= format! | format
> `format!` usa as mesmas regras de `println!`, mas devolve uma `String` para você guardar numa variável.

@@ Como imprimir literalmente o texto `{x}` (com as chaves)?
- [ ] `println!("{x}");`
- [ ] `println!("\{x\}");`
- [x] `println!("{{x}}");`
- [ ] `println!('{x}');`
> Dentro de `println!`, chaves duplicadas `{{` e `}}` viram chaves literais. A opção A tentaria imprimir uma variável chamada `x`.

@@ Qual formato mostra uma tupla `(1, "a")` sem erro de compilação?
- [ ] `{}`
- [x] `{:?}`
- [ ] `{:.2}`
- [ ] `{:b}`
> Tuplas implementam apenas a formatação de depuração (*Debug*), que se pede com `{:?}`.

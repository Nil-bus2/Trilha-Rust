Variáveis são o jeito de dar **nome** a valores. Em Rust elas têm uma regra que surpreende quem vem de outras linguagens: **por padrão, não podem mudar**. Nesta lição você entende essa regra, como mudá-la e as duas "primas" das variáveis: constantes e sombreamento.

> [!ANALOGIA]
> Uma variável é uma **caixa com etiqueta**. A etiqueta é o nome, o conteúdo é o valor. Em Rust, a caixa vem **lacrada** depois de preenchida. Se você quer poder trocar o conteúdo, precisa pedir uma caixa com tampa: `mut`.

## Imutável por padrão

```rust,erro
fn main() {
    let x = 5;
    println!("x vale {x}");
    x = 6;
    println!("x vale {x}");
}
```

Mensagem do compilador: *cannot assign twice to immutable variable `x`*. E logo abaixo vem a sugestão: *help: consider making this binding mutable: `mut x`*.

> [!PORQUE]
> Se uma parte do programa conta com um valor que nunca muda e outra parte o altera, aparecem bugs difíceis de achar. Com imutabilidade por padrão, quem lê o código **sabe** que aquele valor não muda, sem precisar procurar. Quando algo muda, o `mut` deixa isso explícito.

## Mutável quando você pede

```rust
fn main() {
    let mut x = 5;
    println!("x vale {x}");
    x = 6;
    println!("x vale {x}");
}
```

`mut` muda a **variável**, não o **tipo**. Uma variável mutável do tipo `i32` só recebe outros `i32`:

```rust,erro
fn main() {
    let mut pontos = 10;
    pontos = "dez"; // erro: esperava um inteiro, recebeu texto
}
```

## Declarar agora, preencher depois

Você pode declarar uma variável sem valor, desde que ela seja preenchida **antes** de ser lida. O compilador verifica todos os caminhos:

```rust
fn main() {
    let saudacao;
    let hora = 14;
    if hora < 12 {
        saudacao = "Bom dia";
    } else {
        saudacao = "Boa tarde";
    }
    println!("{saudacao}"); // ok: os dois caminhos preenchem a variável
}
```

Isso não exige `mut`, porque a variável é preenchida uma única vez.

## Constantes

Constantes são valores fixos para o programa inteiro, como o número de dias da semana.

```rust
const SEGUNDOS_POR_HORA: u32 = 60 * 60;
const VELOCIDADE_DA_LUZ_KM_S: f64 = 299_792.458;

fn main() {
    println!("{SEGUNDOS_POR_HORA} segundos em uma hora");
}
```

| | `let` | `const` |
| --- | --- | --- |
| Pode ser `mut`? | Sim | Nunca |
| Tipo obrigatório? | Não (é deduzido) | **Sim**, sempre |
| Onde pode ser declarada? | Dentro de funções | Em qualquer lugar, inclusive fora de funções |
| Valor calculado quando? | Quando o programa roda | **Na compilação**: precisa ser uma expressão constante |
| Convenção de nome | `snake_case` | `MAIUSCULAS_COM_SUBLINHADO` |

> [!DICA]
> O `_` dentro de números (`299_792.458`, `1_000_000`) é só para facilitar a leitura. O compilador ignora.

## Sombreamento (*shadowing*)

Você pode declarar uma nova variável com o **mesmo nome** de uma anterior usando `let` de novo. A nova "faz sombra" na antiga, que deixa de ser acessível por esse nome.

```rust
fn main() {
    let x = 5;
    let x = x + 1;          // novo x = 6, feito a partir do antigo

    {
        let x = x * 2;      // sombra só dentro deste bloco
        println!("dentro do bloco: {x}"); // 12
    }

    println!("fora do bloco: {x}");      // 6
}
```

Quando o bloco `{ }` termina, a sombra criada dentro dele some e o `x` de fora volta a valer.

### Sombreamento x `mut`

A grande diferença: com sombreamento você pode **trocar o tipo**.

```rust
fn main() {
    let espacos = "    ";        // texto
    let espacos = espacos.len(); // agora um número: 4
    println!("{espacos}");
}
```

Com `mut` isso não funciona:

```rust,erro
fn main() {
    let mut espacos = "    ";
    espacos = espacos.len(); // erro: esperava &str, recebeu usize
}
```

> [!PORQUE]
> O sombreamento evita nomes artificiais como `espacos_texto` e `espacos_numero` quando você só está **transformando** um dado. E, como cada `let` cria uma variável nova, cada uma continua imutável.

## Convenções de nome

- Variáveis e funções: `snake_case` (minúsculas com `_`): `pontos_totais`.
- Constantes: `MAIUSCULAS`: `LIMITE_MAXIMO`.
- Tipos (structs, enums): `CamelCase`: `JogadorAtivo`.

O compilador **avisa** (sem dar erro) quando você foge do padrão.

> [!RESUMO]
> - `let` cria variáveis imutáveis; `let mut` cria mutáveis.
> - `const` exige tipo, nunca muda e é calculada na compilação.
> - Sombreamento (`let` de novo) cria uma nova variável com o mesmo nome e pode mudar o tipo.

=== QUIZ ===

@@ Este programa compila?
```rust
fn main() {
    let x = 1;
    x += 1;
    println!("{x}");
}
```
- [ ] Sim, imprime `2`
- [ ] Sim, imprime `1`
- [x] Não, `x` é imutável
> `x += 1` tenta alterar `x`, que não foi declarada com `mut`.

@@ O que este programa imprime?
```rust
fn main() {
    let x = 2;
    let x = x * 3;
    {
        let x = x + 1;
        println!("{x}");
    }
    println!("{x}");
}
```
- [ ] `7` e `7`
- [x] `7` e `6`
- [ ] `3` e `6`
- [ ] Não compila
> O segundo `x` vale 6. Dentro do bloco, uma nova sombra vale 7. Ao sair do bloco, o `x` de valor 6 volta a ser o visível.

@@ Qual destas declarações de constante é válida?
- [ ] `const max = 100;`
- [ ] `const mut MAX: u32 = 100;`
- [x] `const MAX: u32 = 100;`
- [ ] `let const MAX = 100;`
> Constantes exigem o tipo explícito e nunca podem ser `mut`.

@@ Qual recurso permite reutilizar o nome `dado` mudando seu tipo de texto para número?
- [ ] `mut`
- [x] Sombreamento, com um novo `let dado = ...`
- [ ] `const`
- [ ] Nenhum: Rust não permite
> Cada `let` cria uma variável nova, que pode ter outro tipo. `mut` só permite trocar o valor, mantendo o tipo.

@@ Este programa compila?
```rust
fn main() {
    let cor;
    let tem_sol = true;
    if tem_sol {
        cor = "amarelo";
    }
    println!("{cor}");
}
```
- [ ] Sim, imprime `amarelo`
- [x] Não: se `tem_sol` fosse falso, `cor` seria lida sem valor
- [ ] Não: falta `mut` em `cor`
> O compilador analisa todos os caminhos possíveis, sem olhar o valor de `tem_sol`. Como existe um caminho em que `cor` não recebe valor, a leitura é recusada.

@@ Complete a palavra-chave que declara um valor fixo, calculado na compilação e visível fora de funções:
= const
> `const` declara constantes. Há também `static`, que você conhecerá no nível Expert.

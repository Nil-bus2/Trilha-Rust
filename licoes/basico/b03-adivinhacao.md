Nada ensina mais rápido do que construir algo. Nesta lição você monta um **jogo de adivinhação**: o computador sorteia um número de 1 a 100, você chuta, e ele diz se o segredo é maior ou menor. Vários conceitos aparecem aqui pela primeira vez; cada um ganha uma lição própria depois. Por enquanto, o objetivo é **ver as peças funcionando juntas**.

## Passo 1: criar o projeto e adicionar uma biblioteca

```bash
cargo new adivinhacao
cd adivinhacao
cargo add rand      # adiciona a crate "rand" no Cargo.toml
```

Bibliotecas em Rust se chamam **crates** ("caixotes") e ficam publicadas em [crates.io](https://crates.io). O comando `cargo add` escreve a dependência no `Cargo.toml` (este exemplo usa a versão 0.10 da `rand`; em versões antigas, o trait se chamava `Rng` e as funções tinham outros nomes). Na próxima compilação, o Cargo baixa a crate e tudo de que ela depende, e registra as versões exatas no `Cargo.lock`.

## Passo 2: ler o palpite do teclado

```rust
use std::io;

fn main() {
    println!("Adivinhe o número!");
    println!("Digite seu palpite:");

    let mut palpite = String::new();

    io::stdin()
        .read_line(&mut palpite)
        .expect("Falha ao ler a linha");

    println!("Você chutou: {palpite}");
}
```

Vamos por partes:

- `use std::io;` traz o módulo de entrada e saída (*input/output*) da biblioteca padrão (`std`) para perto. Sem isso, teríamos que escrever `std::io::stdin()` sempre.
- `let mut palpite` cria uma variável **mutável**. Em Rust, variáveis são imutáveis por padrão; `mut` avisa que ela vai mudar.
- `String::new()` cria um texto vazio que pode crescer. Os `::` indicam uma função **associada** ao tipo `String` (algo como "a fábrica de Strings").
- `io::stdin()` devolve um "atendente" do teclado. `.read_line(&mut palpite)` lê uma linha e **acrescenta** o texto em `palpite`.
- `&mut palpite` é um **empréstimo mutável**: a função pode escrever na variável sem virar dona dela. Esse é o assunto central do nível Médio.
- `.expect("...")`: ler o teclado pode falhar. `read_line` devolve um `Result`, que é **Ok** (deu certo) ou **Err** (deu errado). `expect` diz: "se for erro, pare o programa com esta mensagem".

> [!ATENCAO]
> Se você apagar o `.expect(...)`, o programa compila, mas o compilador avisa: *unused `Result` that must be used*. Rust não deixa você ignorar erros em silêncio.

## Passo 3: sortear o número secreto

```rust,externo,nocheck
use rand::RngExt;

let secreto: u32 = rand::rng().random_range(1..=100);
```

- `use rand::RngExt;` traz o **trait** `RngExt`, que define os métodos de sorteio como `random_range`. Traits são como contratos de habilidades; você vai estudá-los no nível Avançado. Sem esse `use`, o compilador diz que o método não existe e sugere a importação.
- `rand::rng()` devolve o gerador de números aleatórios da thread atual.
- `1..=100` é um **intervalo inclusivo**: de 1 até 100, incluindo o 100. Já `1..100` pararia no 99.
- `: u32` diz que o número é um inteiro sem sinal de 32 bits.

> [!DICA]
> Não sabe quais funções uma crate oferece? Rode `cargo doc --open`. O Cargo gera a documentação de **todas** as suas dependências e abre no navegador.

## Passo 4: comparar e repetir

Este é o jogo completo:

```rust,externo
use std::cmp::Ordering;
use std::io;
use rand::RngExt;

fn main() {
    println!("Adivinhe o número de 1 a 100!");
    let secreto: u32 = rand::rng().random_range(1..=100);

    loop {
        println!("Digite seu palpite:");
        let mut palpite = String::new();
        io::stdin()
            .read_line(&mut palpite)
            .expect("Falha ao ler a linha");

        let palpite: u32 = match palpite.trim().parse() {
            Ok(num) => num,
            Err(_) => {
                println!("Digite um número válido!");
                continue;
            }
        };

        match palpite.cmp(&secreto) {
            Ordering::Less => println!("Muito baixo!"),
            Ordering::Greater => println!("Muito alto!"),
            Ordering::Equal => {
                println!("Você acertou!");
                break;
            }
        }
    }
}
```

O que cada parte nova faz:

| Trecho | Explicação |
| --- | --- |
| `loop { ... }` | Repete para sempre, até encontrar um `break` |
| `palpite.trim()` | Remove espaços e o "Enter" (`\n`) do fim. Sem isso, `"42\n"` não vira número |
| `.parse()` | Tenta converter texto em número; devolve `Ok(número)` ou `Err(erro)` |
| `let palpite: u32 = ...` | **Sombreamento**: cria uma nova variável com o mesmo nome, agora do tipo número |
| `match ... { Ok(num) => num, Err(_) => ... }` | Trata os dois casos do `Result`. O `_` significa "não me importa qual erro" |
| `continue` | Pula para a próxima volta do `loop` |
| `palpite.cmp(&secreto)` | Compara e devolve `Ordering::Less`, `Greater` ou `Equal` |

> [!PORQUE]
> **Por que o `parse` sabe que deve gerar um `u32`?** Porque escrevemos `let palpite: u32`. Rust deduz tipos pelo contexto (**inferência de tipos**). E, como `secreto` é comparado com `palpite`, ele também é `u32`. Tipos precisam bater exatamente: comparar um `u32` com um texto não compila.

## Experimente quebrar o código

Uma ótima forma de aprender é provocar erros de propósito e ler as mensagens:

1. Tire o `mut` de `let mut palpite`. Erro: não dá para emprestar como mutável algo que não é mutável.
2. Troque `&secreto` por `secreto` no `cmp`. Erro: *expected `&u32`, found `u32`*.
3. Apague o braço `Ordering::Equal`. Erro: o `match` não cobre todos os casos possíveis.

> [!DESAFIO]
> Conte as tentativas e mostre o total quando o jogador acertar. Depois, limite a 7 tentativas: se acabarem, revele o número e encerre.

=== QUIZ ===

@@ Para que serve o `.trim()` antes do `.parse()`?
- [ ] Para converter o texto em maiúsculas
- [x] Para remover espaços e a quebra de linha que vem com o Enter
- [ ] Para limitar o número a 100
- [ ] Para transformar o texto em `u32`
> `read_line` guarda também o `\n` do Enter. `"42\n"` não é um número válido, mas `"42"` é.

@@ Qual intervalo inclui o número 100?
- [ ] `1..100`
- [x] `1..=100`
- [ ] `1...100`
- [ ] `(1, 100)`
> `a..b` exclui o fim; `a..=b` inclui o fim.

@@ O que acontece se `.parse()` receber o texto `"abc"` no jogo completo?
- [ ] O programa trava com erro
- [x] O braço `Err(_)` roda, mostra a mensagem e o `continue` pede outro palpite
- [ ] O palpite vira 0
- [ ] O compilador recusa o programa
> `parse` devolve `Err` para textos inválidos. O `match` trata esse caso sem derrubar o programa.

@@ Complete: para que uma variável possa mudar de valor, ela deve ser declarada com `let ___ nome`.
= mut
> Variáveis em Rust são imutáveis por padrão. A palavra `mut` (de *mutable*) permite alterá-las.

@@ Este trecho compila?
```rust
fn main() {
    let texto = String::new();
    std::io::stdin().read_line(&mut texto).expect("erro");
}
```
- [ ] Sim
- [x] Não: `texto` não foi declarada como `mut`
- [ ] Não: falta `use std::io`
> Para emprestar algo como `&mut`, a variável dona precisa ser `mut`. O caminho completo `std::io::stdin()` funciona mesmo sem `use`.

@@ Qual palavra-chave interrompe o `loop` quando o jogador acerta?
= break
> `break` sai imediatamente do laço. Já `continue` pula para a próxima volta.

Muitos programas passam a maior parte do tempo **esperando**: a resposta de um servidor, a leitura de um arquivo, uma consulta ao banco de dados. Criar uma thread para cada espera é caro. A **programação assíncrona** permite que uma única thread conduza milhares de tarefas, adiantando uma enquanto as outras esperam.

> [!ANALOGIA]
> Um cozinheiro **síncrono** coloca a água para ferver e fica olhando a panela até ferver. Um cozinheiro **assíncrono** coloca a água no fogo, vai cortar os legumes e volta quando a chaleira apita. Mesmo cozinheiro, muito mais trabalho feito.

## Concorrência x paralelismo

| Conceito | Significa | Analogia |
| --- | --- | --- |
| **Concorrência** | Várias tarefas em andamento, alternando entre elas | Um cozinheiro cuidando de três panelas |
| **Paralelismo** | Várias tarefas executando **ao mesmo tempo**, em núcleos diferentes | Três cozinheiros, cada um na sua panela |

Threads dão paralelismo (e concorrência). Async dá concorrência leve, e pode dar paralelismo se o runtime usar várias threads.

## Futures, `async` e `await`

- Um **future** (futuro) é um valor que **talvez ainda não esteja pronto**. É qualquer tipo que implementa o trait `Future`.
- `async fn` é uma função que, ao ser chamada, **não executa nada**: devolve um future.
- `.await` diz: "espere este future ficar pronto; enquanto isso, deixe o runtime adiantar outras tarefas".

```rust,externo
use tokio::time::{sleep, Duration};

async fn preparar(prato: &str, segundos: u64) -> String {
    println!("começando {prato}");
    sleep(Duration::from_secs(segundos)).await;   // espera SEM travar a thread
    format!("{prato} pronto")
}

#[tokio::main]
async fn main() {
    let cafe = preparar("café", 2).await;   // espera o café...
    let pao = preparar("pão", 3).await;     // ...só depois começa o pão
    println!("{cafe}, {pao}");              // ~5 segundos no total
}
```

> [!ATENCAO]
> Futures em Rust são **preguiçosos**: `preparar("café", 2)` sozinho não faz nada. O código só roda quando alguém faz `.await` (ou entrega o future a um runtime). O compilador avisa: *futures do nothing unless you `.await` or poll them*.

## Precisamos de um runtime

A linguagem define `async`, `await` e o trait `Future`, mas **não** inclui quem executa os futures. Esse papel é de um **runtime** (executor), escolhido por você. O mais usado é o [Tokio](https://tokio.rs):

```toml
[dependencies]
tokio = { version = "1", features = ["full"] }
```

O atributo `#[tokio::main]` transforma o `async fn main` num `main` comum que inicia o runtime. (O livro usa uma crate didática chamada `trpl`, que reexporta partes do Tokio com nomes mais simples; os conceitos são os mesmos.)

## Concorrência de verdade: `join!`

No exemplo acima, café e pão foram feitos **em sequência**. Para fazer os dois ao mesmo tempo, aguarde-os **juntos**:

```rust,externo
use tokio::time::{sleep, Duration};

async fn preparar(prato: &str, segundos: u64) -> String {
    sleep(Duration::from_secs(segundos)).await;
    format!("{prato} pronto")
}

#[tokio::main]
async fn main() {
    let (cafe, pao) = tokio::join!(preparar("café", 2), preparar("pão", 3));
    println!("{cafe}, {pao}");   // ~3 segundos: o tempo do mais lento
}
```

| Ferramenta | O que faz |
| --- | --- |
| `tokio::join!(a, b, ...)` | Roda todos ao mesmo tempo e espera **todos** |
| `futures::future::join_all(vec)` | O mesmo, para uma quantidade variável de futures |
| `tokio::select!` | Espera o **primeiro** que terminar e cancela os outros |
| `tokio::spawn(future)` | Cria uma **tarefa** independente, como uma thread leve |

### Corrida e tempo limite com `select!`

```rust,externo
use tokio::time::{sleep, Duration};

#[tokio::main]
async fn main() {
    tokio::select! {
        _ = sleep(Duration::from_secs(1)) => println!("o rápido venceu"),
        _ = sleep(Duration::from_secs(5)) => println!("o lento venceu"),
    }
    // Atalho para tempo limite:
    let r = tokio::time::timeout(Duration::from_millis(500), sleep(Duration::from_secs(2))).await;
    println!("{}", if r.is_err() { "estourou o tempo" } else { "a tempo" });
}
```

### Tarefas com `spawn`

```rust,externo
#[tokio::main]
async fn main() {
    let mut tarefas = Vec::new();
    for i in 1..=3 {
        tarefas.push(tokio::spawn(async move {   // async move: o bloco toma posse de i
            i * 10
        }));
    }
    for t in tarefas {
        println!("{}", t.await.unwrap());        // JoinHandle: como threads
    }
}
```

Tarefas são muito mais leves que threads: um programa pode ter centenas de milhares delas.

## Blocos `async` e ownership

`async { ... }` cria um future a partir de um bloco, como uma closure cria uma função. As regras de captura são as mesmas: use `async move` para dar a posse ao bloco. Um future que vai para `tokio::spawn` precisa ser `Send` e `'static`, pelas mesmas razões das threads.

## Canais assíncronos

```rust,externo
use tokio::sync::mpsc;

#[tokio::main]
async fn main() {
    let (tx, mut rx) = mpsc::channel(10);
    tokio::spawn(async move {
        for i in 0..3 {
            tx.send(i).await.unwrap();   // send também é assíncrono
        }
    });
    while let Some(v) = rx.recv().await {
        println!("recebi {v}");
    }
}
```

## Streams: futures em sequência

Um **stream** está para um future assim como um iterador está para um valor: entrega **vários** valores ao longo do tempo (mensagens de um socket, linhas de um arquivo grande). Com a crate `tokio-stream` (ou `futures`), você usa `while let Some(x) = stream.next().await` e adaptadores parecidos com os de iteradores (`map`, `filter`, `take`).

## Por baixo dos panos

```rust,nocheck
pub trait Future {
    type Output;
    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}

pub enum Poll<T> {
    Ready(T),   // pronto: aqui está o valor
    Pending,    // ainda não; eu aviso (pelo Context) quando puder continuar
}
```

- O runtime chama `poll`. Se a resposta é `Pending`, ele vai cuidar de outra tarefa e só volta quando for avisado.
- O compilador transforma cada `async fn` numa **máquina de estados**: cada `.await` é um ponto onde a função pode pausar.
- Algumas dessas máquinas guardam referências para si mesmas, então não podem mudar de lugar na memória depois de começar. `Pin` é o tipo que garante isso. Na prática, você só lida com `Pin` diretamente ao escrever código assíncrono de baixo nível; `Box::pin(fut)` resolve a maioria dos casos em que ele aparece.

## Async ou threads?

| Situação | Escolha |
| --- | --- |
| Muitas esperas de rede ou disco (servidores, clientes HTTP, bancos) | `async` |
| Muito cálculo pesado de CPU | Threads (ou `rayon`) |
| Um trabalho pesado dentro de código async | `tokio::task::spawn_blocking`, para não travar o runtime |

> [!ATENCAO]
> Nunca use `std::thread::sleep` ou faça cálculo pesado dentro de uma função `async` sem `spawn_blocking`: isso trava a thread do runtime e todas as tarefas que dependem dela param junto.

> [!RESUMO]
> - `async fn` devolve um future; nada roda até `.await` ou um runtime executá-lo.
> - O runtime (como o Tokio) executa os futures; `#[tokio::main]` o inicia.
> - `join!` espera todos ao mesmo tempo; `select!` espera o primeiro; `spawn` cria tarefas leves.
> - Streams são sequências assíncronas de valores.
> - `Future::poll` devolve `Ready` ou `Pending`; `Pin` impede que futures se movam na memória.
> - Async para esperas de E/S; threads para cálculo pesado.

=== QUIZ ===

@@ O que acontece ao chamar uma `async fn` sem `.await`?
- [ ] Ela roda em outra thread
- [x] Nada é executado: a chamada só cria um future
- [ ] Ela roda até o fim imediatamente
- [ ] Erro de compilação
> Futures são preguiçosos. O compilador avisa que o future não foi usado.

@@ Duas funções async demoram 2 s e 3 s. Quanto tempo leva `let a = f().await; let b = g().await;`?
- [ ] Cerca de 2 s
- [ ] Cerca de 3 s
- [x] Cerca de 5 s
- [ ] Cerca de 6 s
> Os `.await` em sequência esperam um de cada vez. Com `join!`, levaria cerca de 3 s.

@@ Qual macro do Tokio espera o PRIMEIRO de vários futures e cancela os demais?
= select! | tokio::select! | select
> `select!` é usado para corridas, tempos limite e cancelamento.

@@ Por que é preciso uma crate como o Tokio para rodar código async?
- [ ] Porque a palavra `async` vem do Tokio
- [x] Porque a linguagem define futures, mas não inclui um executor (runtime) que os conduza
- [ ] Porque `await` só funciona em servidores web
- [ ] Porque o compilador não entende `async` sem ela
> Rust deixa a escolha do runtime para o projeto: há runtimes para servidores, para sistemas embarcados e outros.

@@ Quais são as duas variantes do enum `Poll`?
- [ ] `Some` e `None`
- [ ] `Ok` e `Err`
- [x] `Ready` e `Pending`
- [ ] `Start` e `Stop`
> `Ready(valor)` quando terminou; `Pending` quando ainda precisa esperar.

@@ Você precisa calcular algo que leva 10 segundos de CPU dentro de um servidor async. O que fazer?
- [ ] Chamar a função normalmente dentro do `async fn`
- [x] Usar `tokio::task::spawn_blocking` (ou uma thread separada) para não travar o runtime
- [ ] Colocar `.await` depois da função de cálculo
- [ ] Usar `thread::sleep` antes
> Cálculo pesado bloqueia a thread do runtime; `spawn_blocking` o move para um pool de threads próprio.

Uma forma popular e segura de fazer threads cooperarem é **trocar mensagens** em vez de compartilhar memória. O lema, vindo da linguagem Go: *"não comunique compartilhando memória; compartilhe memória comunicando"*. Em Rust, isso se faz com **canais**.

> [!ANALOGIA]
> Um canal é a **janelinha de pedidos** entre o salão e a cozinha. Os garçons (transmissores) colocam pedidos de um lado; a cozinha (receptor) retira do outro, na ordem em que chegaram. Ninguém precisa entrar na cozinha.

## Criando um canal

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();   // tx: transmissor; rx: receptor

    thread::spawn(move || {
        let pedido = String::from("1 pizza");
        tx.send(pedido).unwrap();     // envia (a posse viaja junto)
    });

    let recebido = rx.recv().unwrap(); // espera até chegar algo
    println!("A cozinha recebeu: {recebido}");
}
```

- `mpsc` = *multiple producer, single consumer*: **vários** transmissores, **um** receptor.
- `send` devolve `Err` se o receptor já foi descartado (não há mais quem receba).
- `recv` **bloqueia** até chegar uma mensagem, e devolve `Err` quando todos os transmissores foram descartados e o canal ficou vazio.
- `try_recv` não bloqueia: devolve na hora `Ok(msg)` ou um erro dizendo que está vazio. Útil quando a thread tem outras coisas para fazer.

## A posse viaja pelo canal

```rust,erro
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let val = String::from("oi");
        tx.send(val).unwrap();
        println!("enviei {val}");   // erro: val foi movido para dentro do canal
    });
    println!("{}", rx.recv().unwrap());
}
```

Depois de enviado, o valor pertence a quem vai recebê-lo. Isso impede que a thread que enviou altere um dado que outra thread já está usando. O bug é barrado na compilação.

## Recebendo vários valores

O receptor pode ser usado como **iterador**: o laço termina quando o canal fecha.

```rust
use std::sync::mpsc;
use std::thread;
use std::time::Duration;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        for palavra in ["olá", "da", "thread"] {
            tx.send(palavra.to_string()).unwrap();
            thread::sleep(Duration::from_millis(100));
        }
    });                       // a thread termina, tx é descartado, o canal fecha

    for recebida in rx {      // espera cada mensagem; acaba quando o canal fecha
        println!("Recebi: {recebida}");
    }
    println!("canal fechado");
}
```

## Vários produtores

Clone o transmissor para ter vários produtores:

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    for garcom in 1..=3 {
        let tx = tx.clone();                 // cada thread ganha seu transmissor
        thread::spawn(move || {
            for mesa in 1..=2 {
                tx.send(format!("garçom {garcom}, mesa {mesa}")).unwrap();
            }
        });
    }
    drop(tx);   // descarta o transmissor original!

    let mut total = 0;
    for pedido in rx {
        println!("{pedido}");
        total += 1;
    }
    println!("{total} pedidos");             // 6
}
```

> [!ATENCAO]
> O `drop(tx)` é essencial. O canal só fecha quando **todos** os transmissores deixam de existir. Se `main` guardasse o `tx` original, o `for pedido in rx` esperaria para sempre por uma mensagem que nunca viria.

## Canal com limite: `sync_channel`

`mpsc::channel()` tem capacidade ilimitada: um produtor rápido pode encher a memória. `mpsc::sync_channel(n)` limita a fila a `n` mensagens. Quando cheia, `send` **bloqueia** até o consumidor retirar algo. Isso se chama **contrapressão** (*backpressure*):

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::sync_channel(2);   // no máximo 2 mensagens esperando
    let produtor = thread::spawn(move || {
        for i in 0..5 {
            tx.send(i).unwrap();            // bloqueia se houver 2 esperando
            println!("enviado {i}");
        }
    });
    for v in rx {
        println!("processado {v}");
    }
    produtor.join().unwrap();
}
```

Com `sync_channel(0)`, cada `send` espera até um `recv` correspondente: um "aperto de mão" direto entre as threads.

## Padrão: trabalhadores e resultados

```rust
use std::sync::mpsc;
use std::thread;

fn eh_primo(n: u64) -> bool {
    n >= 2 && (2..).take_while(|d| d * d <= n).all(|d| n % d != 0)
}

fn main() {
    let (tx, rx) = mpsc::channel();
    let faixas = [(1, 2500), (2501, 5000), (5001, 7500), (7501, 10000)];

    for (ini, fim) in faixas {
        let tx = tx.clone();
        thread::spawn(move || {
            let qtd = (ini..=fim).filter(|n| eh_primo(*n)).count();
            tx.send(qtd).unwrap();
        });
    }
    drop(tx);

    let total: usize = rx.iter().sum();
    println!("primos até 10000: {total}"); // 1229
}
```

> [!RESUMO]
> - `mpsc::channel()` devolve `(tx, rx)`; `send` envia, `recv` espera, `try_recv` não espera.
> - Enviar transfere a posse do valor.
> - `for msg in rx` recebe até o canal fechar (todos os `tx` descartados).
> - Clone `tx` para vários produtores e faça `drop` do original.
> - `sync_channel(n)` limita a fila e cria contrapressão.

=== QUIZ ===

@@ O que significa `mpsc`?
- [ ] *Main process, secondary channel*
- [x] *Multiple producer, single consumer*
- [ ] *Mutex protected shared channel*
- [ ] *Message passing synchronous call*
> Vários transmissores (clonando `tx`) e um único receptor.

@@ Este programa compila?
```rust
use std::sync::mpsc;
use std::thread;
fn main() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let v = vec![1, 2];
        tx.send(v).unwrap();
        println!("{:?}", v);
    });
    rx.recv().unwrap();
}
```
- [ ] Sim
- [x] Não: `v` foi movido para o canal e não pode ser usado depois
> Enviar por um canal transfere a posse.

@@ Por que este programa nunca termina?
```rust
use std::sync::mpsc;
use std::thread;
fn main() {
    let (tx, rx) = mpsc::channel();
    let tx2 = tx.clone();
    thread::spawn(move || { tx2.send(1).unwrap(); });
    for x in rx { println!("{x}"); }
}
```
- [ ] Porque `send` falhou
- [x] Porque o `tx` original continua vivo em `main`, então o canal nunca fecha e o `for` espera para sempre
- [ ] Porque `rx` não pode ser usado em `for`
- [ ] Porque a thread nunca roda
> Faça `drop(tx)` antes do laço.

@@ Qual função cria um canal com capacidade limitada, em que `send` bloqueia quando a fila está cheia?
= sync_channel | mpsc::sync_channel | std::sync::mpsc::sync_channel
> `mpsc::sync_channel(n)` cria contrapressão: o produtor espera o consumidor.

@@ Qual método recebe uma mensagem sem bloquear a thread?
- [ ] `recv`
- [x] `try_recv`
- [ ] `peek`
- [ ] `poll_now`
> `try_recv` devolve imediatamente: a mensagem, um erro de canal vazio ou de canal desconectado.

@@ Quando `rx.recv()` devolve `Err`?
- [ ] Quando a mensagem é muito grande
- [x] Quando todos os transmissores foram descartados e não há mais mensagens
- [ ] Sempre na primeira chamada
- [ ] Quando outra thread entra em pânico
> É o sinal de que nenhuma mensagem nova pode chegar.

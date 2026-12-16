O projeto final junta quase tudo do curso: vamos construir, **só com a biblioteca padrão**, um servidor web que atende várias requisições ao mesmo tempo com um **pool de threads** e que desliga de forma organizada. Na vida real você usaria crates prontas (como `axum` ou `hyper`), mas construir do zero mostra como as peças funcionam por dentro.

```text
navegador ──TCP──► TcpListener ──conexão──► ThreadPool ──canal──► Worker 0 │ Worker 1 │ Worker 2 │ Worker 3
                                                                       └─ lê a requisição, responde com HTML
```

## Parte 1: um servidor de uma thread

### TCP e HTTP em 30 segundos

- **TCP** entrega bytes de forma confiável entre dois computadores. Não sabe nada de páginas.
- **HTTP** é o "idioma" usado em cima do TCP: o navegador envia um texto de requisição, o servidor responde com outro texto.

Uma requisição tem esta forma:

```text
GET / HTTP/1.1          ← linha de requisição: método, caminho, versão
Host: 127.0.0.1:7878    ← cabeçalhos
User-Agent: ...
                        ← linha em branco: fim dos cabeçalhos
```

E uma resposta:

```text
HTTP/1.1 200 OK         ← linha de status
Content-Length: 120     ← cabeçalhos
                        ← linha em branco
<!DOCTYPE html>...      ← corpo
```

### Ouvindo conexões

```bash
cargo new ola_web
cd ola_web
```

Crie também dois arquivos na raiz do projeto: `ola.html` (a página principal) e `404.html` (a página de "não encontrado"), com qualquer HTML simples.

```rust,nocheck,sem-play
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();   // ocupa a porta 7878

    for stream in listener.incoming() {                            // cada item é uma conexão
        let stream = stream.unwrap();
        tratar_conexao(stream);
    }
}

fn tratar_conexao(mut stream: TcpStream) {
    let leitor = BufReader::new(&stream);
    let linha_requisicao = leitor.lines().next().unwrap().unwrap(); // só a primeira linha

    let (status, arquivo) = if linha_requisicao == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "ola.html")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "404.html")
    };

    let conteudo = fs::read_to_string(arquivo).unwrap();
    let resposta = format!("{status}\r\nContent-Length: {}\r\n\r\n{conteudo}", conteudo.len());
    stream.write_all(resposta.as_bytes()).unwrap();
}
```

| Trecho | O que faz |
| --- | --- |
| `TcpListener::bind` | Reserva o endereço e a porta. Devolve `Result`: a porta pode estar ocupada |
| `listener.incoming()` | Iterador infinito de tentativas de conexão |
| `BufReader::new(&stream)` | Leitura com buffer, para ler linha a linha com `lines()` |
| `\r\n` | Quebra de linha exigida pelo protocolo HTTP |
| `Content-Length` | Diz ao navegador quantos bytes tem o corpo |
| `write_all` | Envia todos os bytes da resposta |

Rode `cargo run` e abra `http://127.0.0.1:7878` no navegador. Em `/qualquer-coisa`, aparece a página 404.

> [!ATENCAO]
> Os `unwrap()` deixam o exemplo curto. Num servidor real, uma conexão ruim não pode derrubar o servidor inteiro: trate os erros com `match` ou `?` e registre-os com `eprintln!`.

### O problema: uma requisição lenta trava todas

Acrescente uma rota que demora:

```rust,nocheck
let (status, arquivo) = match &linha_requisicao[..] {
    "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "ola.html"),
    "GET /lento HTTP/1.1" => {
        std::thread::sleep(std::time::Duration::from_secs(5));
        ("HTTP/1.1 200 OK", "ola.html")
    }
    _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
};
```

Abra `/lento` numa aba e `/` em outra: a segunda espera os 5 segundos da primeira. Com uma só thread, o servidor atende uma pessoa por vez.

## Parte 2: um pool de threads

Criar uma thread por requisição funcionaria, mas um ataque com milhares de requisições criaria milhares de threads e derrubaria a máquina. Um **pool de threads** mantém um número **fixo** de trabalhadores esperando tarefas.

> [!ANALOGIA]
> Um restaurante com **4 cozinheiros fixos** e uma **fila de pedidos**. Chegou pedido, vai para a fila; quem estiver livre pega o próximo. Se chegarem 1.000 pedidos, a fila cresce, mas a cozinha não explode com 1.000 cozinheiros.

### O desenho

- `ThreadPool` guarda os `Worker`s e a ponta de envio de um **canal**.
- Cada `Worker` tem uma thread que fica em laço: pega a próxima tarefa do canal e executa.
- Uma tarefa (`Job`) é uma closure: `Box<dyn FnOnce() + Send + 'static>`.
- Como há **um** receptor e **vários** workers, o receptor fica num `Arc<Mutex<...>>`: só um worker por vez retira uma tarefa.

### O código completo

```rust,sem-play
use std::sync::{mpsc, Arc, Mutex};
use std::thread;

type Job = Box<dyn FnOnce() + Send + 'static>;   // a tarefa: roda uma vez, pode ir para outra thread

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,           // Option: para poder descartar no Drop
}

impl ThreadPool {
    /// Cria um pool com `tamanho` threads.
    ///
    /// # Pânico
    ///
    /// Entra em pânico se `tamanho` for zero.
    pub fn new(tamanho: usize) -> ThreadPool {
        assert!(tamanho > 0);
        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(tamanho);
        for id in 0..tamanho {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }
        ThreadPool { workers, sender: Some(sender) }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,          // mesmas exigências de thread::spawn
    {
        let job = Box::new(f);
        self.sender.as_ref().unwrap().send(job).unwrap();
    }
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());              // fecha o canal: os workers vão receber Err
        for worker in self.workers.drain(..) { // drain tira cada worker do vetor (posse)
            println!("Desligando o worker {}", worker.id);
            worker.thread.join().unwrap();     // espera terminar a tarefa atual
        }
    }
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let mensagem = receiver.lock().unwrap().recv(); // a trava é solta no fim desta linha
                match mensagem {
                    Ok(job) => {
                        println!("Worker {id} recebeu uma tarefa; executando.");
                        job();
                    }
                    Err(_) => {
                        println!("Worker {id} desconectado; encerrando.");
                        break;
                    }
                }
            }
        });
        Worker { id, thread }
    }
}

fn main() {
    let pool = ThreadPool::new(4);
    for i in 0..8 {
        pool.execute(move || println!("tarefa {i} rodando"));
    }
}   // pool sai de escopo: o Drop desliga tudo de forma organizada
```

### Os detalhes que fazem diferença

**1. Por que `let mensagem = receiver.lock().unwrap().recv();` numa linha só?** O `MutexGuard` criado por `lock()` é temporário e é descartado no fim da instrução `let`. A trava fica presa só durante o `recv`. Se escrevêssemos `while let Ok(job) = receiver.lock().unwrap().recv() { job(); }`, o guarda temporário viveria durante todo o corpo do laço, e a trava ficaria presa **enquanto a tarefa executa**: os outros workers não conseguiriam pegar tarefas, e o pool viraria, na prática, uma única thread.

**2. Por que `Job` é `FnOnce + Send + 'static`?**

- `FnOnce`: cada tarefa roda uma única vez.
- `Send`: a closure vai ser enviada para a thread de um worker.
- `'static`: não sabemos quanto tempo a tarefa vai esperar na fila, então ela não pode emprestar dados de quem a criou.

**3. Desligamento organizado.** No `Drop` do pool:

1. `self.sender.take()` tira o transmissor de dentro do `Option` e o descarta. Sem transmissores, o canal fecha.
2. Cada worker, ao terminar a tarefa atual, recebe `Err` no `recv` e sai do laço.
3. `join` espera cada thread terminar.

Sem fechar o canal primeiro, o `join` esperaria para sempre: os workers continuariam bloqueados no `recv`.

## Parte 3: juntando com o servidor

Coloque o `ThreadPool` em `src/lib.rs` (sem o `main`) e use no `src/main.rs`:

```rust,nocheck,sem-play
use ola_web::ThreadPool;
use std::net::TcpListener;

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
    let pool = ThreadPool::new(4);

    for stream in listener.incoming().take(2) {   // atende 2 conexões e depois desliga
        let stream = stream.unwrap();
        pool.execute(|| {
            tratar_conexao(stream);
        });
    }
    println!("Desligando o servidor.");
}   // pool é descartado aqui: o Drop espera os workers terminarem
```

Agora `/lento` numa aba não trava `/` na outra: workers diferentes atendem cada uma.

> [!DESAFIO]
> 1) Troque os `unwrap` por tratamento de erros adequado. 2) Crie `ThreadPool::build` que devolve `Result<ThreadPool, ErroPool>` em vez de entrar em pânico com tamanho zero. 3) Sirva arquivos de uma pasta `public/` conforme o caminho pedido, com cuidado para não permitir `../` (tente entender por quê). 4) Reescreva o servidor com `tokio` e compare.

## Você chegou ao fim da trilha 🏆

Ao longo das 41 lições você passou por todo o livro: do `println!` ao pool de threads, passando por ownership, traits, lifetimes, iteradores, smart pointers, concorrência, async, `unsafe` e macros. Próximos passos sugeridos:

| Recurso | Para quê |
| --- | --- |
| [Rustlings](https://github.com/rust-lang/rustlings) | Centenas de exercícios curtos que corrigem sozinhos |
| [Rust by Example](https://doc.rust-lang.org/rust-by-example/) | Cada recurso em exemplos curtos |
| [Exercism, trilha de Rust](https://exercism.org/tracks/rust) | Exercícios com revisão de mentores |
| [The Rustonomicon](https://doc.rust-lang.org/nomicon/) | `unsafe` em profundidade |
| [Asynchronous Programming in Rust](https://rust-lang.github.io/async-book/) | Async em profundidade |

E o mais importante: **construa algo seu**. Uma ferramenta de terminal, uma API, um jogo. É no projeto real que o conhecimento vira domínio.

> [!RESUMO]
> - `TcpListener::bind` + `incoming()` aceitam conexões; HTTP é texto com `\r\n`.
> - Um pool de threads limita a quantidade de threads e reaproveita trabalhadores.
> - Tarefas são `Box<dyn FnOnce() + Send + 'static>` enviadas por um canal; o receptor fica em `Arc<Mutex<...>>`.
> - Solte a trava antes de executar a tarefa.
> - Desligamento organizado: feche o canal, depois faça `join` em cada worker.

=== QUIZ ===

@@ Por que usar um pool de threads em vez de criar uma thread por requisição?
- [ ] Porque threads não funcionam com TCP
- [x] Para limitar a quantidade de threads, protegendo o servidor contra excesso de requisições, e reaproveitar threads já criadas
- [ ] Porque o pool é obrigatório no Rust
- [ ] Para usar menos o canal
> Milhares de requisições criariam milhares de threads e esgotariam os recursos da máquina.

@@ Por que o receptor do canal fica em `Arc<Mutex<Receiver<Job>>>`?
- [ ] Porque `Receiver` não pode ser movido
- [x] Porque vários workers precisam ser donos do receptor (`Arc`) e só um por vez pode retirar uma tarefa (`Mutex`)
- [ ] Para deixar o canal mais rápido
- [ ] Porque `mpsc` exige
> `mpsc` permite um único receptor; o `Arc<Mutex<...>>` o compartilha com segurança.

@@ Qual é o problema de escrever `while let Ok(job) = receiver.lock().unwrap().recv() { job(); }` no worker?
- [ ] Não compila
- [x] A trava fica presa durante a execução de toda a tarefa, então os workers passam a trabalhar um de cada vez
- [ ] O canal fecha imediatamente
- [ ] As tarefas rodam duas vezes
> Temporários da condição do `while let` vivem até o fim do corpo do laço. Separar em um `let` solta a trava logo após o `recv`.

@@ Por que o `Drop` do pool precisa descartar o `sender` ANTES de fazer `join` nos workers?
- [ ] Para liberar memória mais cedo
- [x] Porque, com o canal aberto, os workers ficariam bloqueados no `recv` para sempre e o `join` nunca terminaria
- [ ] Porque `join` exige que o canal esteja fechado
- [ ] A ordem não importa
> Fechar o canal faz `recv` devolver `Err`, e os workers saem do laço.

@@ Quais traits uma tarefa (`Job`) precisa implementar para ser enviada ao pool?
- [ ] `Fn + Sync`
- [ ] `Clone + Copy`
- [x] `FnOnce + Send + 'static`
- [ ] `Debug + Default`
> Roda uma vez (`FnOnce`), vai para outra thread (`Send`) e não pode depender de empréstimos temporários (`'static`).

@@ Qual sequência de caracteres separa as linhas de uma mensagem HTTP?
= \r\n | CRLF
> HTTP usa CRLF (`\r\n`). Uma linha vazia (`\r\n\r\n`) separa os cabeçalhos do corpo.

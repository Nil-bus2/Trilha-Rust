Computadores modernos têm vários núcleos. Para aproveitá-los, um programa precisa fazer várias coisas **ao mesmo tempo**. Em muitas linguagens, isso é fonte de bugs terríveis e difíceis de reproduzir. Em Rust, as mesmas regras de ownership que você já domina impedem esses bugs **na compilação**. A comunidade chama isso de **concorrência sem medo** (*fearless concurrency*).

> [!ANALOGIA]
> Uma **thread** é um cozinheiro extra na cozinha. Com vários cozinheiros, o jantar sai mais rápido, mas surgem problemas novos: dois mexendo na mesma panela, um esperando o outro largar a faca para sempre. Rust é o gerente que proíbe as situações perigosas antes do expediente começar.

## Os perigos clássicos

| Problema | O que é |
| --- | --- |
| **Condição de corrida** (*race condition*) | O resultado depende da ordem imprevisível em que as threads executam |
| **Corrida de dados** (*data race*) | Duas threads acessam o mesmo dado, pelo menos uma escreve, sem sincronização. Rust **impede** isso na compilação |
| **Impasse** (*deadlock*) | Duas threads esperam uma pela outra para sempre |

## Criando threads com `spawn`

```rust
use std::thread;
use std::time::Duration;

fn main() {
    thread::spawn(|| {
        for i in 1..10 {
            println!("ajudante: {i}");
            thread::sleep(Duration::from_millis(1));
        }
    });

    for i in 1..5 {
        println!("principal: {i}");
        thread::sleep(Duration::from_millis(1));
    }
}
```

`thread::spawn` recebe uma closure e a executa numa nova thread. As mensagens aparecem **intercaladas**, numa ordem que muda a cada execução: quem decide é o sistema operacional.

> [!ATENCAO]
> Quando a thread principal termina, o programa termina, **matando todas as outras threads**, mesmo que não tenham acabado. No exemplo, o ajudante provavelmente não chega ao 9.

## Esperando com `join`

`spawn` devolve um `JoinHandle`. Chamar `.join()` **bloqueia** a thread atual até aquela thread terminar:

```rust
use std::thread;

fn main() {
    let handle = thread::spawn(|| {
        let mut soma = 0u64;
        for i in 1..=1_000_000 { soma += i; }
        soma                         // a thread pode devolver um valor
    });

    println!("calculando em paralelo...");
    let resultado = handle.join().unwrap();   // espera e pega o valor
    println!("soma = {resultado}");
}
```

`join` devolve um `Result`: `Err` se a thread entrou em pânico. Assim, o pânico de uma thread não derruba as outras automaticamente.

A **posição** do `join` importa: se você chamar `join` logo depois do `spawn`, a thread principal espera ali mesmo e nada roda em paralelo.

## `move`: dando dados para a thread

```rust,erro
use std::thread;

fn main() {
    let v = vec![1, 2, 3];
    let handle = thread::spawn(|| {
        println!("vetor: {v:?}");
    });
    handle.join().unwrap();
}
```

Erro: *closure may outlive the current function, but it borrows `v`*. O compilador não sabe quanto tempo a thread vai viver. Se `main` liberasse `v` antes, a thread leria memória inválida. A solução é transferir a posse com `move`:

```rust
use std::thread;

fn main() {
    let v = vec![1, 2, 3];
    let handle = thread::spawn(move || {
        println!("vetor: {v:?}");    // v agora pertence à thread
    });
    // println!("{v:?}");            // erro: v foi movido
    handle.join().unwrap();
}
```

## Threads com escopo: `thread::scope`

E se você quiser que threads **emprestem** dados, sem mover? `thread::scope` garante que todas as threads criadas dentro dele terminam antes do fim do escopo. Assim, empréstimos são seguros:

```rust
use std::thread;

fn main() {
    let mut numeros = vec![1, 2, 3, 4, 5, 6];
    let (esquerda, direita) = numeros.split_at_mut(3);

    thread::scope(|s| {
        s.spawn(|| {                       // empresta "esquerda", sem move
            for x in esquerda.iter_mut() { *x *= 10; }
        });
        s.spawn(|| {
            for x in direita.iter_mut() { *x *= 100; }
        });
    });                                    // aqui todas as threads já terminaram

    println!("{numeros:?}");               // [10, 20, 30, 400, 500, 600]
}
```

Repare que as duas threads alteram o mesmo vetor **em paralelo**, com segurança: `split_at_mut` garante que as partes não se sobrepõem, e o compilador confere isso.

## Dividindo trabalho

Um padrão comum: dividir os dados em pedaços e processar cada um numa thread.

```rust
use std::thread;

fn main() {
    let dados: Vec<u64> = (1..=100).collect();
    let pedacos: Vec<Vec<u64>> = dados.chunks(25).map(|c| c.to_vec()).collect();

    let handles: Vec<_> = pedacos
        .into_iter()
        .map(|pedaco| thread::spawn(move || pedaco.iter().sum::<u64>()))
        .collect();

    let total: u64 = handles.into_iter().map(|h| h.join().unwrap()).sum();
    println!("total = {total}"); // 5050
}
```

> [!DICA]
> Threads do sistema operacional são relativamente caras (cada uma tem sua própria pilha). Para milhares de tarefas pequenas, use um **pool de threads** (como a crate `rayon`) ou programação assíncrona.

> [!RESUMO]
> - `thread::spawn(closure)` cria uma thread; quando `main` termina, as outras morrem.
> - `handle.join()` espera a thread e devolve seu valor (ou `Err` se ela entrou em pânico).
> - Use `move` para dar a posse dos dados à thread.
> - `thread::scope` permite que threads emprestem dados com segurança.

=== QUIZ ===

@@ Este programa compila?
```rust
use std::thread;
fn main() {
    let nome = String::from("Ferris");
    let h = thread::spawn(|| println!("{nome}"));
    h.join().unwrap();
}
```
- [ ] Sim
- [x] Não: a closure empresta `nome`, mas a thread pode viver mais que `main`
> Use `thread::spawn(move || ...)` ou `thread::scope`.

@@ O que acontece com threads criadas por `spawn` que ainda não terminaram quando `main` termina?
- [ ] O programa espera todas terminarem
- [x] São encerradas junto com o programa
- [ ] Continuam rodando em segundo plano
- [ ] O programa entra em pânico
> Use `join` para garantir que uma thread termine antes do fim de `main`.

@@ O que `handle.join()` devolve se a thread entrou em pânico?
- [ ] O valor padrão do tipo
- [x] `Err`, com informações sobre o pânico
- [ ] `None`
- [ ] A thread principal também entra em pânico automaticamente
> `join` devolve `Result`. O `unwrap()` no `Err` é que propaga o pânico para a thread principal.

@@ Qual recurso permite que threads usem referências a variáveis locais, sem `move`?
= thread::scope | std::thread::scope | scope
> Dentro de `thread::scope`, todas as threads terminam antes do fim do escopo, então os empréstimos são válidos.

@@ Qual destes problemas o compilador do Rust impede?
- [ ] Impasses (*deadlocks*)
- [x] Corridas de dados (*data races*)
- [ ] Toda condição de corrida de lógica
- [ ] Threads lentas
> As regras de empréstimo e os traits `Send`/`Sync` eliminam corridas de dados. Impasses e erros de lógica continuam possíveis.

@@ Qual a ordem das mensagens quando duas threads imprimem ao mesmo tempo?
- [ ] Sempre primeiro a thread principal
- [ ] Sempre primeiro a thread criada
- [x] Imprevisível: depende do agendamento do sistema operacional
- [ ] Alfabética
> Por isso o resultado de programas concorrentes não deve depender da ordem de execução, a menos que você sincronize.

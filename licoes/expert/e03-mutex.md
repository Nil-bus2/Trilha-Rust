Às vezes várias threads precisam **mexer no mesmo dado**: um contador, um cache, um placar. Para isso, Rust oferece `Mutex<T>` (exclusão mútua) e `Arc<T>` (contagem de referências atômica). E dois traits marcadores, `Send` e `Sync`, garantem em tempo de compilação que só tipos seguros cruzam a fronteira entre threads.

## `Mutex<T>`: um de cada vez

> [!ANALOGIA]
> Um **microfone num painel de debate**: só quem está segurando o microfone fala. Para falar, você pega o microfone (`lock`); quando termina, devolve. Em Rust, você **não consegue** esquecer de devolver: ele volta sozinho quando sai de escopo.

```rust
use std::sync::Mutex;

fn main() {
    let m = Mutex::new(5);
    {
        let mut num = m.lock().unwrap();  // pega o "microfone"
        *num = 6;                         // altera o valor protegido
    }                                     // num sai de escopo: a trava é liberada
    println!("m = {:?}", m);
}
```

- O dado fica **dentro** do `Mutex`. É impossível acessá-lo sem travar antes: o tipo não deixa.
- `lock()` bloqueia até conseguir a trava e devolve um `MutexGuard`, um smart pointer que implementa `Deref`/`DerefMut` (para acessar o valor) e `Drop` (para soltar a trava).
- `lock()` devolve `Err` se a thread que segurava a trava entrou em pânico: o Mutex fica "envenenado" (*poisoned*), avisando que o dado pode estar inconsistente.

> [!PORQUE]
> Em C, a trava e o dado são coisas separadas: nada impede você de mexer no dado sem travar, ou de esquecer de destravar. Em Rust, **o dado mora dentro da trava**, e destravar é automático (RAII). Duas classes inteiras de bugs desaparecem.

## Compartilhando entre threads: o problema

```rust,erro
use std::sync::Mutex;
use std::thread;

fn main() {
    let contador = Mutex::new(0);
    let mut handles = vec![];
    for _ in 0..10 {
        let handle = thread::spawn(move || {   // erro: contador movido na 1ª volta
            *contador.lock().unwrap() += 1;
        });
        handles.push(handle);
    }
}
```

O `Mutex` é movido para a primeira thread; as outras não têm o que usar. Precisamos de **vários donos**. Com `Rc`?

```rust,erro
use std::rc::Rc;
use std::sync::Mutex;
use std::thread;

fn main() {
    let contador = Rc::new(Mutex::new(0));
    let c = Rc::clone(&contador);
    thread::spawn(move || {                    // erro: Rc não é Send
        *c.lock().unwrap() += 1;
    });
}
```

Erro: *`Rc<Mutex<i32>>` cannot be sent between threads safely*. O contador do `Rc` não é protegido: duas threads atualizando ao mesmo tempo poderiam corromper a contagem.

## `Arc<T>`: `Rc` para várias threads

`Arc` funciona como `Rc`, mas atualiza o contador com **operações atômicas**, seguras entre threads (e um pouco mais lentas, por isso não é o padrão).

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let contador = Arc::new(Mutex::new(0));
    let mut handles = vec![];

    for _ in 0..10 {
        let contador = Arc::clone(&contador);   // cada thread ganha um dono
        let handle = thread::spawn(move || {
            let mut n = contador.lock().unwrap();
            *n += 1;
        });
        handles.push(handle);
    }

    for h in handles {
        h.join().unwrap();
    }
    println!("Resultado: {}", *contador.lock().unwrap()); // sempre 10
}
```

| Uma thread | Várias threads |
| --- | --- |
| `Rc<T>` | `Arc<T>` |
| `RefCell<T>` | `Mutex<T>` ou `RwLock<T>` |
| `Rc<RefCell<T>>` | `Arc<Mutex<T>>` |

`RwLock<T>` permite **vários leitores ou um escritor**, a regra de ouro em versão de execução. É vantajoso quando há muito mais leituras do que escritas.

## Cuidados

**Segure a trava pelo menor tempo possível.** Enquanto você segura, as outras threads esperam:

```rust
use std::sync::Mutex;

fn calculo_demorado() -> i32 { 42 }

fn main() {
    let m = Mutex::new(0);
    let valor = calculo_demorado();     // calcule FORA da trava
    *m.lock().unwrap() += valor;        // trave só para escrever
    println!("{:?}", m);
}
```

**Impasses (*deadlocks*) ainda são possíveis.** Se a thread 1 trava A e depois pede B, enquanto a thread 2 trava B e depois pede A, as duas esperam para sempre. Rust não impede isso. Regra prática: sempre trave várias travas **na mesma ordem** em todo o programa.

**Atômicos para casos simples.** Para contadores e flags, `std::sync::atomic` (como `AtomicUsize`) é mais leve que um `Mutex`:

```rust
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::thread;

fn main() {
    let visitas = Arc::new(AtomicUsize::new(0));
    let hs: Vec<_> = (0..4).map(|_| {
        let v = Arc::clone(&visitas);
        thread::spawn(move || { for _ in 0..1000 { v.fetch_add(1, Ordering::Relaxed); } })
    }).collect();
    for h in hs { h.join().unwrap(); }
    println!("{}", visitas.load(Ordering::SeqCst)); // 4000
}
```

## `Send` e `Sync`: os guardiões

Dois traits **marcadores** (sem métodos) decidem o que pode atravessar threads:

| Trait | Significa | Quem **não** é |
| --- | --- | --- |
| `Send` | A **posse** pode ser transferida para outra thread | `Rc<T>` (contador não atômico) |
| `Sync` | Pode ser **acessado por referência** (`&T`) de várias threads ao mesmo tempo | `RefCell<T>`, `Cell<T>` (verificação não atômica) |

- `T` é `Sync` se `&T` é `Send`.
- Esses traits são **automáticos**: um tipo feito só de partes `Send` é `Send`; só de partes `Sync` é `Sync`. Quase todos os tipos são as duas coisas.
- `thread::spawn` exige que a closure e o que ela captura sejam `Send`. É assim que o compilador barrou o `Rc` lá em cima.
- Implementar `Send` ou `Sync` à mão exige `unsafe`: é você prometendo algo que o compilador não consegue provar.

> [!RESUMO]
> - `Mutex<T>`: o dado mora dentro; `lock()` devolve um guarda que destrava sozinho.
> - `Arc<T>`: vários donos entre threads (contador atômico). Padrão: `Arc<Mutex<T>>`.
> - `RwLock` para muitas leituras; atômicos para contadores simples.
> - Impasses continuam possíveis: trave sempre na mesma ordem e por pouco tempo.
> - `Send` (posse pode mudar de thread) e `Sync` (pode ser compartilhado por referência) são verificados pelo compilador.

=== QUIZ ===

@@ Quando a trava de um `Mutex` é liberada?
- [ ] Quando você chama `unlock()`
- [x] Quando o `MutexGuard` devolvido por `lock()` sai de escopo
- [ ] Quando o programa termina
- [ ] Depois de um tempo fixo
> O guarda implementa `Drop`, que solta a trava automaticamente.

@@ Por que `Rc<Mutex<T>>` não pode ser usado entre threads?
- [ ] Porque `Mutex` não funciona com `Rc`
- [x] Porque `Rc` não é `Send`: seu contador não é atualizado de forma atômica
- [ ] Porque `Mutex` não é `Sync`
- [ ] Porque `Rc` é mais lento
> Use `Arc<Mutex<T>>`.

@@ O que imprime este programa?
```rust
use std::sync::{Arc, Mutex};
use std::thread;
fn main() {
    let total = Arc::new(Mutex::new(0));
    let hs: Vec<_> = (1..=4).map(|i| {
        let t = Arc::clone(&total);
        thread::spawn(move || { *t.lock().unwrap() += i; })
    }).collect();
    for h in hs { h.join().unwrap(); }
    println!("{}", *total.lock().unwrap());
}
```
- [ ] Um valor diferente a cada execução
- [x] `10`
- [ ] `4`
- [ ] Não compila
> 1 + 2 + 3 + 4 = 10. O `Mutex` garante que nenhuma soma se perca; a ordem não altera o total.

@@ Qual trait indica que um tipo pode ser acessado por referência a partir de várias threads ao mesmo tempo?
= Sync
> `Send` trata da transferência de posse; `Sync`, do compartilhamento por referência.

@@ O Rust impede impasses (*deadlocks*) na compilação?
- [ ] Sim, sempre
- [x] Não: impasses continuam possíveis e devem ser evitados por disciplina, como travar sempre na mesma ordem
- [ ] Sim, desde que use `Arc`
> O compilador impede corridas de dados, não impasses.

@@ Qual tipo é mais indicado para um contador simples incrementado por muitas threads?
- [ ] `Rc<RefCell<usize>>`
- [ ] `Mutex<Vec<usize>>`
- [x] `Arc<AtomicUsize>`
- [ ] `Box<usize>`
> Operações atômicas como `fetch_add` dispensam a trava para casos simples.

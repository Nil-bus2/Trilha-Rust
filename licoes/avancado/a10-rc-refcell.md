As regras de ownership dizem: **um dono** por valor, e **alteração só com acesso exclusivo**. Quase sempre isso é o que você quer. Mas algumas estruturas pedem flexibilidade: um grafo em que vários nós apontam para o mesmo vizinho, ou um objeto que precisa registrar algo internamente mesmo quando todos só têm acesso de leitura. Para esses casos existem `Rc<T>` e `RefCell<T>`.

## `Rc<T>`: vários donos

`Rc` significa *reference counted* (contagem de referências). Ele mantém um **contador** de quantos donos existem. O valor só é liberado quando o contador chega a zero.

> [!ANALOGIA]
> Uma TV na sala de estar. A primeira pessoa que chega liga a TV. Outras chegam e assistem junto. Quem sai não desliga a TV, porque ainda tem gente vendo. Só o **último** a sair desliga.

Imagine duas listas que compartilham o mesmo final:

```rust,erro
enum Lista { No(i32, Box<Lista>), Fim }
use Lista::{No, Fim};

fn main() {
    let a = No(5, Box::new(No(10, Box::new(Fim))));
    let b = No(3, Box::new(a));
    let c = No(4, Box::new(a));   // erro: a já foi movida para b
}
```

Com `Rc`, as duas podem ser donas de `a`:

```rust
use std::rc::Rc;

enum Lista { No(i32, Rc<Lista>), Fim }
use Lista::{No, Fim};

fn main() {
    let a = Rc::new(No(5, Rc::new(No(10, Rc::new(Fim)))));
    println!("donos de a: {}", Rc::strong_count(&a));      // 1
    let b = No(3, Rc::clone(&a));
    println!("donos de a: {}", Rc::strong_count(&a));      // 2
    {
        let c = No(4, Rc::clone(&a));
        println!("donos de a: {}", Rc::strong_count(&a));  // 3
        let _ = c;
    }
    println!("donos de a: {}", Rc::strong_count(&a));      // 2: c saiu de escopo
    let _ = b;
}
```

- `Rc::clone(&a)` **não copia** os dados: só soma 1 ao contador. Por convenção se escreve `Rc::clone(&a)` em vez de `a.clone()`, para deixar visível que é uma cópia barata.
- `Rc<T>` dá apenas **acesso de leitura** ao valor: muitos donos alterando ao mesmo tempo violaria a regra de ouro.
- `Rc` serve **só para uma thread**. Para várias threads existe `Arc` (nível Expert).

## Mutabilidade interior: `RefCell<T>`

Às vezes você precisa alterar um valor tendo só uma referência `&`. Esse padrão se chama **mutabilidade interior**. `RefCell<T>` permite isso trocando a verificação de empréstimos da **compilação** para a **execução**.

| | Referências comuns / `Box` | `RefCell<T>` |
| --- | --- | --- |
| Quem confere a regra de ouro | O compilador | O próprio programa, na execução |
| Violação | Erro de compilação | **Pânico** |
| Acesso de leitura | `&valor` | `.borrow()` |
| Acesso de escrita | `&mut valor` | `.borrow_mut()` |

```rust
use std::cell::RefCell;

fn main() {
    let celula = RefCell::new(vec![1, 2]);   // a variável não é mut!
    celula.borrow_mut().push(3);             // mas dá para alterar o interior
    println!("{:?}", celula.borrow());       // [1, 2, 3]
}
```

`RefCell` conta quantos empréstimos estão ativos. Violar a regra causa pânico:

```rust,panic
use std::cell::RefCell;

fn main() {
    let c = RefCell::new(String::from("oi"));
    let leitura = c.borrow();
    let escrita = c.borrow_mut();   // pânico: already borrowed
    println!("{leitura} {escrita}");
}
```

### Exemplo realista: um objeto de teste que registra chamadas

Um trait define `fn enviar(&self, msg: &str)`: só `&self`. Um "mensageiro de mentira" para testes quer **guardar** as mensagens recebidas. Com `&self`, não daria. Com `RefCell`, dá:

```rust
use std::cell::RefCell;

pub trait Mensageiro {
    fn enviar(&self, msg: &str);
}

struct MensageiroFalso {
    enviadas: RefCell<Vec<String>>,
}

impl Mensageiro for MensageiroFalso {
    fn enviar(&self, msg: &str) {
        self.enviadas.borrow_mut().push(String::from(msg)); // altera via &self
    }
}

fn avisar_cota(m: &dyn Mensageiro, uso: u32) {
    if uso > 90 { m.enviar("Atenção: mais de 90% da cota usada!"); }
}

fn main() {
    let falso = MensageiroFalso { enviadas: RefCell::new(vec![]) };
    avisar_cota(&falso, 95);
    println!("{} mensagem(ns)", falso.enviadas.borrow().len()); // 1
}
```

> [!DICA]
> Para valores `Copy` simples (números, bool), `Cell<T>` é mais leve que `RefCell`: em vez de emprestar, você copia o valor com `.get()` e substitui com `.set(novo)`.

## `Rc<RefCell<T>>`: vários donos que podem alterar

Combinando os dois, vários donos compartilham um valor **e** podem alterá-lo:

```rust
use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let placar = Rc::new(RefCell::new(0));
    let time_a = Rc::clone(&placar);
    let time_b = Rc::clone(&placar);

    *time_a.borrow_mut() += 3;
    *time_b.borrow_mut() += 1;
    println!("placar: {}", placar.borrow()); // 4
}
```

## Cuidado: ciclos vazam memória

Se `a` aponta para `b` e `b` aponta de volta para `a` com `Rc`, os contadores nunca chegam a zero: a memória **nunca é liberada**. Rust garante segurança de memória, mas não impede vazamentos causados por ciclos.

A solução é `Weak<T>`: uma referência que **não conta** como dono. Use `Rc` para relações de posse (pai → filhos) e `Weak` para "olhar para trás" (filho → pai):

```rust
use std::cell::RefCell;
use std::rc::{Rc, Weak};

#[derive(Debug)]
struct No {
    valor: i32,
    pai: RefCell<Weak<No>>,           // não é dono do pai
    filhos: RefCell<Vec<Rc<No>>>,     // é dono dos filhos
}

fn main() {
    let folha = Rc::new(No { valor: 3, pai: RefCell::new(Weak::new()), filhos: RefCell::new(vec![]) });

    let galho = Rc::new(No { valor: 5, pai: RefCell::new(Weak::new()), filhos: RefCell::new(vec![Rc::clone(&folha)]) });

    *folha.pai.borrow_mut() = Rc::downgrade(&galho);   // cria um Weak para o galho

    // upgrade() devolve Option<Rc<No>>: None se o pai já tiver sido liberado
    println!("pai da folha = {:?}", folha.pai.borrow().upgrade().map(|p| p.valor));
    println!("fortes: {}, fracas: {}", Rc::strong_count(&galho), Rc::weak_count(&galho)); // 1, 1
    println!("galho tem {} filho(s)", galho.filhos.borrow().len());
}
```

| Ferramenta | Conta como dono? | Acesso |
| --- | --- | --- |
| `Rc::clone(&rc)` | Sim (*strong*) | Direto |
| `Rc::downgrade(&rc)` → `Weak` | Não (*weak*) | `.upgrade()` devolve `Option<Rc<T>>` |

> [!RESUMO]
> - `Rc<T>`: vários donos, só leitura, uma thread. `Rc::clone` soma ao contador.
> - `RefCell<T>`: regras de empréstimo conferidas na execução; `borrow()` e `borrow_mut()`; violação causa pânico.
> - `Rc<RefCell<T>>`: vários donos com alteração.
> - Ciclos de `Rc` vazam memória; use `Weak` para referências que não são donas.

=== QUIZ ===

@@ O que `Rc::clone(&a)` faz?
- [ ] Copia profundamente os dados de `a`
- [x] Soma 1 ao contador de donos e devolve outro `Rc` apontando para os mesmos dados
- [ ] Move `a` para a nova variável
- [ ] Cria uma referência fraca
> É uma operação barata; os dados não são duplicados.

@@ O que imprime este programa?
```rust
use std::rc::Rc;
fn main() {
    let a = Rc::new(5);
    let _b = Rc::clone(&a);
    {
        let _c = Rc::clone(&a);
    }
    println!("{}", Rc::strong_count(&a));
}
```
- [ ] `1`
- [x] `2`
- [ ] `3`
- [ ] `0`
> `_c` sai de escopo e o contador volta para 2 (`a` e `_b`).

@@ O que acontece quando um `RefCell` recebe `borrow_mut()` enquanto existe um `borrow()` ativo?
- [ ] Erro de compilação
- [x] O programa entra em pânico na execução
- [ ] O empréstimo de leitura é cancelado
- [ ] Nada: `RefCell` não tem regras
> `RefCell` aplica a regra de ouro durante a execução; a violação vira pânico.

@@ Qual tipo cria uma referência que não impede o valor de ser liberado, útil para evitar ciclos?
= Weak | Weak<T> | std::rc::Weak
> `Weak<T>`, criado com `Rc::downgrade`. Para usar, chame `.upgrade()`, que devolve um `Option`.

@@ Qual combinação permite vários donos que também podem alterar o valor, numa única thread?
- [ ] `Box<Rc<T>>`
- [x] `Rc<RefCell<T>>`
- [ ] `RefCell<Box<T>>`
- [ ] `&mut Rc<T>`
> `Rc` dá a posse compartilhada; `RefCell` dá a mutabilidade interior.

@@ Rust garante que ciclos de `Rc` nunca vazam memória?
- [ ] Sim, o borrow checker detecta ciclos
- [x] Não: ciclos de `Rc` podem vazar memória; a garantia é de segurança, não de ausência de vazamentos
- [ ] Sim, o `Drop` quebra os ciclos automaticamente
> Vazamentos são considerados seguros em Rust. Evite ciclos usando `Weak`.

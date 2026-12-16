O compilador garante muita coisa: tipos certos, memória segura, nenhum caso esquecido no `match`. Mas ele não sabe se a sua função de desconto calcula **o valor certo**. Para isso existem os **testes automatizados**: pequenas funções que verificam se o código faz o que promete. Rust tem suporte a testes embutido na linguagem e no Cargo.

> [!ANALOGIA]
> Testes são um **robô inspetor** na linha de produção. Toda vez que você muda algo, ele confere, em segundos, se todas as peças continuam saindo certas.

## Anatomia de um teste

Crie uma biblioteca para praticar: `cargo new calculadora --lib`. O Cargo gera em `src/lib.rs`:

```rust,lib
pub fn somar(a: u64, b: u64) -> u64 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn soma_funciona() {
        let resultado = somar(2, 2);
        assert_eq!(resultado, 4);
    }
}
```

| Pedaço | Significado |
| --- | --- |
| `#[cfg(test)]` | Este módulo só é compilado quando rodamos os testes; não vai para o executável final |
| `mod tests` | Convenção: os testes ficam num módulo interno |
| `use super::*;` | Traz tudo do módulo pai (as funções a testar), inclusive as privadas |
| `#[test]` | Marca a função como teste |
| `assert_eq!(a, b)` | Falha se `a != b`, mostrando os dois valores |

Rode com:

```bash
cargo test
```

Saída resumida:

```text
running 1 test
test tests::soma_funciona ... ok

test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
```

Um teste **falha quando entra em pânico**. Cada teste roda numa thread separada; se ela entra em pânico, o teste é marcado como `FAILED`.

## As macros de verificação

```rust,lib
#[derive(Debug)]
pub struct Retangulo { pub largura: u32, pub altura: u32 }

impl Retangulo {
    pub fn cabe(&self, outro: &Retangulo) -> bool {
        self.largura > outro.largura && self.altura > outro.altura
    }
}

pub fn saudacao(nome: &str) -> String {
    format!("Olá, {nome}!")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maior_comporta_menor() {
        let grande = Retangulo { largura: 8, altura: 7 };
        let pequeno = Retangulo { largura: 5, altura: 1 };
        assert!(grande.cabe(&pequeno));          // passa se for true
        assert!(!pequeno.cabe(&grande));         // ! inverte
    }

    #[test]
    fn saudacao_tem_o_nome() {
        let r = saudacao("Ana");
        assert!(r.contains("Ana"), "A saudação não tinha o nome. Valor: `{r}`"); // mensagem personalizada
    }

    #[test]
    fn diferentes() {
        assert_ne!(saudacao("A"), saudacao("B"));   // passa se forem diferentes
    }
}
```

| Macro | Passa quando |
| --- | --- |
| `assert!(cond)` | `cond` é `true` |
| `assert_eq!(a, b)` | `a == b` (precisa de `PartialEq` e `Debug`) |
| `assert_ne!(a, b)` | `a != b` |

Todas aceitam, depois dos argumentos, uma mensagem com formatação no estilo `format!`.

## Testando pânicos: `#[should_panic]`

```rust,lib
pub struct Palpite { valor: i32 }

impl Palpite {
    pub fn new(valor: i32) -> Palpite {
        if valor < 1 || valor > 100 {
            panic!("O palpite deve estar entre 1 e 100, recebeu {valor}.");
        }
        Palpite { valor }
    }
    pub fn valor(&self) -> i32 { self.valor }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[should_panic(expected = "entre 1 e 100")]   // passa se entrar em pânico com esse trecho
    fn maior_que_100() {
        Palpite::new(200);
    }
}
```

Use `expected` para garantir que o pânico foi **pelo motivo certo**, e não por outro bug qualquer.

## Testes que devolvem `Result`

```rust,lib
#[cfg(test)]
mod tests {
    #[test]
    fn conversao() -> Result<(), String> {
        let n: i32 = "42".parse().map_err(|e| format!("{e}"))?;  // pode usar ?
        if n == 42 { Ok(()) } else { Err(String::from("valor errado")) }
    }
}
```

O teste falha se devolver `Err`. Isso permite usar `?` dentro do teste.

## Controlando a execução

| Comando | O que faz |
| --- | --- |
| `cargo test` | Roda todos os testes |
| `cargo test soma` | Roda só os testes cujo nome contém "soma" |
| `cargo test -- --test-threads=1` | Roda um de cada vez (útil se compartilham arquivos) |
| `cargo test -- --show-output` | Mostra os `println!` também dos testes que passaram |
| `cargo test -- --ignored` | Roda só os marcados com `#[ignore]` (por exemplo, os lentos) |

Os argumentos antes do `--` vão para o Cargo; os depois, para o programa de testes.

```rust,lib
#[cfg(test)]
mod tests {
    #[test]
    #[ignore]                    // não roda por padrão
    fn teste_demorado() {
        // ... algo que leva minutos
    }
}
```

## Organização: testes unitários e de integração

| Tipo | Onde fica | O que testa |
| --- | --- | --- |
| **Unitário** | No mesmo arquivo, em `mod tests` | Cada função isoladamente, inclusive as **privadas** |
| **De integração** | Na pasta `tests/`, ao lado de `src/` | A biblioteca como um usuário externo a vê: só o que é `pub` |
| **De documentação** | Nos comentários `///` | Que os exemplos da documentação continuam funcionando |

```text
calculadora/
├── Cargo.toml
├── src/
│   └── lib.rs
└── tests/
    ├── comum/
    │   └── mod.rs           ← código auxiliar compartilhado (não vira teste)
    └── integracao.rs
```

```rust,nocheck
// tests/integracao.rs
use calculadora::somar;      // usa a crate como uma dependência externa

mod comum;

#[test]
fn soma_grande() {
    comum::preparar();
    assert_eq!(somar(1_000, 2_000), 3_000);
}
```

Cada arquivo em `tests/` é uma crate separada, por isso não precisa de `#[cfg(test)]`. Crates **binárias** (só `main.rs`) não podem ser testadas assim; esse é mais um motivo para colocar a lógica em `lib.rs`.

### Exemplos da documentação viram testes

````rust,lib
/// Soma um ao número.
///
/// ```
/// let cinco = 5;
/// assert_eq!(6, calculadora::mais_um(cinco));
/// ```
pub fn mais_um(x: i32) -> i32 {
    x + 1
}
````

`cargo test` também roda esse exemplo. Se alguém mudar a função e esquecer a documentação, o teste falha.

> [!DICA]
> **Desenvolvimento guiado por testes (TDD):** 1) escreva um teste que falha, descrevendo o comportamento desejado; 2) escreva o mínimo de código para ele passar; 3) melhore o código mantendo os testes verdes. Você vai praticar isso no projeto da próxima lição.

> [!RESUMO]
> - `#[cfg(test)] mod tests` + `#[test]` em cada função de teste; `cargo test` roda tudo.
> - `assert!`, `assert_eq!`, `assert_ne!` (com mensagem opcional).
> - `#[should_panic(expected = "...")]` para pânicos esperados; testes podem devolver `Result`.
> - Unitários ficam junto do código; de integração, em `tests/`; exemplos `///` também são testados.

=== QUIZ ===

@@ O que faz `#[cfg(test)]` acima de `mod tests`?
- [ ] Marca cada função do módulo como teste
- [x] Compila o módulo só quando os testes são executados
- [ ] Torna os testes públicos
- [ ] Ignora os testes
> Assim o código de teste não entra no executável final. Cada função de teste ainda precisa de `#[test]`.

@@ Quando um teste é considerado como falho?
- [ ] Quando imprime algo na tela
- [x] Quando entra em pânico (ou devolve `Err`, se o teste devolve `Result`)
- [ ] Quando demora mais de 1 segundo
- [ ] Quando não tem `assert!`
> As macros `assert*!` entram em pânico quando a condição falha.

@@ Qual comando roda apenas os testes cujo nome contém `login`?
= cargo test login
> O filtro é o primeiro argumento do `cargo test`.

@@ Testes de integração (na pasta `tests/`) podem chamar funções privadas da biblioteca?
- [ ] Sim
- [x] Não: eles usam a biblioteca como um usuário externo, só com o que é `pub`
> Funções privadas são testadas pelos testes unitários, no mesmo arquivo, com `use super::*`.

@@ Para que serve `expected = "..."` em `#[should_panic]`?
- [ ] Para definir o valor de retorno esperado
- [x] Para garantir que o pânico aconteceu pelo motivo certo, conferindo um trecho da mensagem
- [ ] Para ignorar o teste
- [ ] Para mudar a mensagem do pânico
> Sem `expected`, um pânico causado por qualquer outro bug também faria o teste passar.

@@ Qual macro verifica que dois valores são diferentes?
- [ ] `assert_eq!`
- [x] `assert_ne!`
- [ ] `assert_diff!`
- [ ] `assert!(a = b)`
> `ne` = *not equal*.

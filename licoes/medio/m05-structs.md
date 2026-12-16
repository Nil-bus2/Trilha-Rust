Uma **struct** (estrutura) agrupa vários dados relacionados sob um único nome, com cada parte identificada por um **campo**. É a ferramenta básica para modelar coisas do seu programa: um usuário, um produto, um ponto no mapa.

> [!ANALOGIA]
> Uma struct é um **molde de ficha de cadastro**. Você desenha a ficha uma vez (nome, e-mail, idade) e depois preenche quantas fichas quiser. Diferente de uma tupla, cada campo tem **nome**, então ninguém precisa lembrar que "a posição 2 era a idade".

## Definindo e criando

```rust
struct Usuario {
    ativo: bool,
    nome: String,
    email: String,
    acessos: u64,
}

fn main() {
    let mut u1 = Usuario {
        email: String::from("ana@exemplo.com"),  // a ordem dos campos não importa
        nome: String::from("ana"),
        ativo: true,
        acessos: 1,
    };

    u1.email = String::from("ana@novo.com");      // altera um campo
    println!("{} <{}>", u1.nome, u1.email);
}
```

- O nome do tipo segue o estilo `CamelCase`; campos seguem `snake_case`.
- Ao criar, todos os campos precisam ser preenchidos.
- Para alterar **qualquer** campo, a variável **inteira** precisa ser `mut`. Rust não permite marcar só alguns campos como mutáveis.

## Atalho de inicialização

Quando a variável tem o mesmo nome do campo, basta escrever o nome uma vez:

```rust
struct Usuario { ativo: bool, nome: String, email: String, acessos: u64 }

fn novo_usuario(nome: String, email: String) -> Usuario {
    Usuario {
        nome,          // o mesmo que nome: nome
        email,         // o mesmo que email: email
        ativo: true,
        acessos: 1,
    }
}

fn main() {
    let u = novo_usuario(String::from("bia"), String::from("bia@x.com"));
    println!("{}", u.nome);
}
```

## Atualização a partir de outra struct

A sintaxe `..outra` copia os campos restantes de outra instância:

```rust
struct Usuario { ativo: bool, nome: String, email: String, acessos: u64 }

fn main() {
    let u1 = Usuario { ativo: true, nome: String::from("ana"), email: String::from("a@x.com"), acessos: 1 };
    let u2 = Usuario {
        email: String::from("outra@x.com"),
        ..u1               // o resto vem de u1
    };
    println!("{} {}", u2.nome, u2.email);
    // println!("{}", u1.nome);  // erro: u1.nome foi MOVIDO para u2
    println!("{}", u1.email);    // ok: o e-mail de u1 não foi usado
}
```

> [!ATENCAO]
> `..u1` funciona como atribuição: campos que não são `Copy` (como `String`) são **movidos**. Depois disso, `u1` fica parcialmente movida: você ainda pode usar os campos que não saíram (`u1.email`, `u1.ativo`), mas não `u1` inteira nem `u1.nome`.

## Structs de tupla e structs unitárias

```rust
struct Cor(u8, u8, u8);        // struct de tupla: campos sem nome
struct Ponto(i32, i32, i32);
struct SempreIgual;            // struct unitária: nenhum campo

fn main() {
    let preto = Cor(0, 0, 0);
    let origem = Ponto(0, 0, 0);
    println!("{} {}", preto.0, origem.2);
    let _marcador = SempreIgual;
}
```

`Cor` e `Ponto` têm os mesmos campos, mas são **tipos diferentes**: uma função que pede `Cor` não aceita `Ponto`. Isso evita trocas acidentais. Structs unitárias são úteis quando você precisa de um tipo para implementar um comportamento (trait) sem guardar dados.

## Exemplo completo: calculando áreas

Veja a evolução do mesmo programa até o jeito idiomático.

**Versão 1, com variáveis soltas:** nada diz que largura e altura andam juntas.

```rust
fn area(largura: u32, altura: u32) -> u32 { largura * altura }
fn main() { println!("{}", area(30, 50)); }
```

**Versão 2, com tupla:** agrupa, mas quem lembra se `.0` é largura ou altura?

```rust
fn area(dim: (u32, u32)) -> u32 { dim.0 * dim.1 }
fn main() { println!("{}", area((30, 50))); }
```

**Versão 3, com struct:** cada dado tem nome, e a função recebe um empréstimo.

```rust
struct Retangulo {
    largura: u32,
    altura: u32,
}

fn area(r: &Retangulo) -> u32 {
    r.largura * r.altura
}

fn main() {
    let r = Retangulo { largura: 30, altura: 50 };
    println!("Área: {}", area(&r));
    println!("Ainda posso usar r: {}", r.largura); // emprestamos, não movemos
}
```

## Imprimindo structs: `#[derive(Debug)]`

`println!("{}", r)` não compila: o Rust não sabe como você quer exibir um retângulo para o usuário. Para a versão de **depuração**, peça ao compilador que gere o código automaticamente:

```rust
#[derive(Debug)]
struct Retangulo {
    largura: u32,
    altura: u32,
}

fn main() {
    let escala = 2;
    let r = Retangulo { largura: dbg!(30 * escala), altura: 50 };
    println!("{:?}", r);   // Retangulo { largura: 60, altura: 50 }
    println!("{:#?}", r);  // um campo por linha
    dbg!(&r);              // mostra arquivo, linha e o valor
}
```

- `#[derive(Debug)]` é um **atributo** que gera a implementação do trait `Debug`.
- `dbg!` escreve na saída de erro, mostra a expressão e **devolve** o valor, por isso pode ficar no meio de uma expressão. Passe `&r` para não mover o valor.

> [!DICA]
> Outros `derive` muito usados: `Clone` (permite `.clone()`), `Copy` (cópia automática, só se todos os campos forem `Copy`), `PartialEq` (permite `==`), `Default` (valor padrão) e `Hash`. Você verá todos no nível Avançado.

## Structs e ownership

Uma struct é **dona** dos seus campos. No exemplo `Usuario`, usamos `String` e não `&str` de propósito: assim cada usuário é dono dos próprios dados, que vivem tanto quanto ele. Guardar referências em structs é possível, mas exige **lifetimes**, assunto do nível Avançado.

> [!RESUMO]
> - `struct Nome { campo: Tipo }` define; `Nome { campo: valor }` cria; `x.campo` acessa.
> - Para alterar campos, a variável inteira é `mut`.
> - Atalhos: `nome` em vez de `nome: nome`; `..outra` para copiar/mover os campos restantes.
> - Structs de tupla (`struct Cor(u8, u8, u8)`) criam tipos distintos; structs unitárias não têm campos.
> - `#[derive(Debug)]` + `{:?}` ou `dbg!` para inspecionar.

=== QUIZ ===

@@ Este programa compila?
```rust
struct Ponto { x: i32, y: i32 }

fn main() {
    let p = Ponto { x: 1, y: 2 };
    p.x = 10;
    println!("{}", p.x);
}
```
- [ ] Sim, imprime `10`
- [x] Não: `p` não é `mut`
- [ ] Não: falta o campo `z`
> Para alterar qualquer campo, a variável inteira precisa ser declarada com `let mut`.

@@ O que acontece com `u1` depois de `let u2 = Usuario { email: novo, ..u1 };`, se `nome: String` veio de `u1`?
- [ ] Nada, `u1` continua totalmente utilizável
- [x] `u1.nome` foi movido; `u1` não pode mais ser usada inteira, mas campos não movidos ainda podem
- [ ] `u1` é apagada da memória imediatamente
- [ ] O compilador clona `nome` automaticamente
> A sintaxe de atualização move os campos que não são `Copy`.

@@ Qual atributo permite imprimir uma struct com `{:?}`?
= #[derive(Debug)] | derive(Debug) | Debug
> `#[derive(Debug)]` gera automaticamente a implementação do trait `Debug`.

@@ Este programa compila?
```rust
struct Metros(f64);
struct Pes(f64);

fn mostrar(m: Metros) { println!("{}", m.0); }

fn main() {
    let p = Pes(3.0);
    mostrar(p);
}
```
- [ ] Sim, imprime `3`
- [x] Não: `Pes` e `Metros` são tipos diferentes
> Structs de tupla com os mesmos campos continuam sendo tipos distintos. Esse é o padrão *newtype*, que evita misturar unidades.

@@ O que imprime este programa?
```rust
struct R { l: u32, a: u32 }

fn main() {
    let l = 4;
    let r = R { l, a: 5 };
    println!("{}", r.l * r.a);
}
```
- [x] `20`
- [ ] Não compila: falta `l: l`
- [ ] `9`
> `R { l, a: 5 }` usa o atalho de inicialização: `l` equivale a `l: l`.

@@ Por que o exemplo `Usuario` usa `String` em vez de `&str` nos campos?
- [ ] Porque `&str` não pode ser impresso
- [x] Para que cada usuário seja dono dos próprios dados, sem precisar de lifetimes
- [ ] Porque `String` ocupa menos memória
- [ ] Porque structs não aceitam referências de forma alguma
> Com `String`, os dados vivem tanto quanto a struct. Referências em campos são permitidas, mas exigem anotações de lifetime.

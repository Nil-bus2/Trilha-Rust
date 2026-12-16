Texto parece simples até você precisar lidar com acentos, emojis e alfabetos diferentes. Rust leva isso a sério: toda `String` é **UTF-8 válido**, sempre. Isso traz algumas regras que surpreendem no começo, mas evitam bugs que em outras linguagens só aparecem em produção, quando um usuário digita "São João" ou "🦀".

## Os dois tipos de texto, de novo

| Tipo | Dono? | Cresce? | De onde vem |
| --- | --- | --- | --- |
| `String` | Sim | Sim | `String::new()`, `String::from`, `to_string()`, `format!` |
| `&str` | Não (empréstimo) | Não | Literais `"..."`, fatias `&s[..]` |

Na prática, `String` é um `Vec<u8>` com a garantia extra de que os bytes formam UTF-8 válido.

## Criando e aumentando

```rust
fn main() {
    let mut s = String::new();
    s.push_str("Olá");          // acrescenta um &str
    s.push(',');                // acrescenta um char
    s += " mundo";              // += também acrescenta um &str

    let a = "dado".to_string(); // &str -> String
    let b = String::from("🦀"); // outra forma
    println!("{s} {a} {b}");
}
```

## Juntando textos: `+` e `format!`

```rust
fn main() {
    let s1 = String::from("Olá, ");
    let s2 = String::from("mundo!");
    let s3 = s1 + &s2;   // s1 é MOVIDA; s2 só é emprestada
    println!("{s3}");
    // println!("{s1}"); // erro: s1 foi consumida pelo +
}
```

> [!PORQUE]
> **Por que `s1 + &s2` move `s1`?** O operador `+` chama um método com a assinatura `fn add(self, s: &str) -> String`. Ele **toma posse** de `s1`, acrescenta uma cópia de `s2` no fim e devolve a mesma `String`, agora maior. É eficiente, porque aproveita o espaço de `s1` em vez de criar tudo do zero. E `&s2` (um `&String`) vira `&str` automaticamente.

Para juntar vários pedaços, `format!` é mais legível e não move nada:

```rust
fn main() {
    let a = String::from("tic");
    let b = String::from("tac");
    let c = String::from("toe");
    let s = format!("{a}-{b}-{c}");
    println!("{s} (e ainda posso usar {a})");
}
```

## Por que `s[0]` não funciona?

```rust,erro
fn main() {
    let s = String::from("olá");
    let letra = s[0];
}
```

Erro: *the type `str` cannot be indexed by `{integer}`*. Três motivos:

1. **Letras têm tamanhos diferentes em UTF-8.** "a" ocupa 1 byte; "á", 2; "€", 3; "🦀", 4. O byte 0 nem sempre é uma letra inteira.
2. **O que é uma "letra" depende do idioma.** Em hindi, o que vemos como um caractere pode ser formado por vários valores Unicode.
3. **Indexar deveria ser rápido**, mas descobrir a n-ésima letra exige percorrer o texto desde o início.

Por isso Rust obriga você a dizer **o que** quer percorrer:

```rust
fn main() {
    let s = "São 🦀";
    println!("{} bytes", s.len());               // 9 bytes: S(1) ã(2) o(1) espaço(1) 🦀(4)
    println!("{} caracteres", s.chars().count()); // 5 caracteres

    for c in s.chars() {      // caracteres Unicode (char)
        print!("[{c}]");
    }
    println!();

    for b in "ão".bytes() {   // bytes brutos (u8)
        print!("{b} ");       // 195 163 111
    }
    println!();

    let primeira: Option<char> = s.chars().next();   // a forma segura de pegar a 1ª letra
    let terceira: Option<char> = s.chars().nth(2);   // 'o'
    println!("{:?} {:?}", primeira, terceira);
}
```

## Fatiando com cuidado

Fatias de texto contam **bytes**. Cortar no meio de uma letra causa pânico:

```rust,panic
fn main() {
    let s = String::from("ação");
    let ok = &s[0..1];        // "a"
    println!("{ok}");
    let ruim = &s[0..2];      // pânico: o byte 2 fica no meio do "ç"
    println!("{ruim}");
}
```

Para cortar com segurança por caracteres, use `chars()`:

```rust
fn main() {
    let s = "ação";
    let tres: String = s.chars().take(3).collect(); // "açã"
    println!("{tres}");
    println!("{}", s.is_char_boundary(2));          // false: 2 não é início de letra
}
```

## Métodos que você vai usar sempre

```rust
fn main() {
    let frase = "  Rust é rápido e seguro  ";
    println!("[{}]", frase.trim());                          // tira espaços das pontas
    println!("{}", frase.to_uppercase());                    // maiúsculas (entende acentos)
    println!("{}", frase.contains("rápido"));                // true
    println!("{}", frase.replace("rápido", "veloz"));        // troca trechos
    println!("{}", frase.trim().starts_with("Rust"));        // true
    for palavra in frase.split_whitespace() {                // divide por espaços
        print!("<{palavra}>");
    }
    println!();
    let partes: Vec<&str> = "a,b,,c".split(',').collect();  // ["a", "b", "", "c"]
    println!("{:?}", partes);
    println!("{:?}", "chave=valor".split_once('='));         // Some(("chave", "valor"))
    let n: i32 = " 42 ".trim().parse().unwrap();             // texto -> número
    println!("{}", n + 1);
}
```

> [!DICA]
> Se o seu texto é só ASCII (sem acentos), existem versões mais rápidas: `to_ascii_uppercase`, `eq_ignore_ascii_case`, `as_bytes()`. Para textos de usuários, prefira as versões Unicode.

> [!RESUMO]
> - `String` é dona e cresce; `&str` é emprestada. Sempre UTF-8 válido.
> - `s1 + &s2` move `s1`; `format!` junta sem mover.
> - Não existe `s[i]`: use `.chars()` (letras) ou `.bytes()` (bytes).
> - `len()` conta bytes; `chars().count()` conta caracteres.
> - Fatiar no meio de uma letra causa pânico.

=== QUIZ ===

@@ Qual é o valor de `"maçã".len()`?
- [ ] 4
- [x] 6
- [ ] 8
- [ ] Não compila
> `len` conta bytes: m(1) a(1) ç(2) ã(2) = 6.

@@ Este programa compila?
```rust
fn main() {
    let a = String::from("x");
    let b = String::from("y");
    let c = a + &b;
    println!("{a} {b} {c}");
}
```
- [ ] Sim, imprime `x y xy`
- [x] Não: `a` foi movida pelo operador `+`
> O `+` consome o operando da esquerda. Use `format!("{a}{b}")` se precisar manter os dois.

@@ Qual é a forma segura de obter o primeiro caractere de uma `String` `s`?
- [ ] `s[0]`
- [ ] `&s[0..1]`
- [x] `s.chars().next()`
- [ ] `s.first()`
> `chars().next()` devolve `Option<char>`, funciona com qualquer letra Unicode e com texto vazio. `&s[0..1]` entra em pânico se a primeira letra ocupar mais de um byte.

@@ O que este programa imprime?
```rust
fn main() {
    let s = "pé";
    println!("{}", s.chars().count());
}
```
- [x] `2`
- [ ] `3`
- [ ] `1`
- [ ] Entra em pânico
> São dois caracteres (`p` e `é`), embora ocupem 3 bytes.

@@ Por que Rust não permite indexar textos com `s[i]`?
- [ ] Porque textos são imutáveis
- [x] Porque em UTF-8 um caractere pode ocupar vários bytes, então o índice i nem sempre corresponde a uma letra
- [ ] Porque `String` fica no heap
- [ ] Porque é um recurso ainda não implementado
> Rust evita prometer acesso rápido a "letras" quando isso não é possível de forma correta.

@@ Qual método divide um texto pelos espaços em branco, ignorando espaços repetidos?
= split_whitespace | split_whitespace()
> `split_whitespace` devolve um iterador com cada palavra.

# Compila os blocos ```rust que têm fn main.
#  - No conteúdo: confere o selo (erro = deve falhar; sem selo/panic = deve compilar).
#  - No quiz: confere se a alternativa correta combina com o resultado
#    (correta começando com "Não" => não compila; caso contrário => compila),
#    e quando a correta é só um valor em `crases`, roda o programa e compara a saída.
import re, subprocess, sys, os, glob, tempfile
raiz = sys.argv[1] if len(sys.argv) > 1 else "."; filtro = sys.argv[2] if len(sys.argv) > 2 else ""
falhas = 0; n = 0; rodados = 0

def compila(code, td, lib=False, rodar=False):
    src = os.path.join(td, "x.rs"); open(src, "w").write(code)
    out = os.path.join(td, "bin")
    args = ["rustc", "--edition", "2024", "--crate-type", "lib" if lib else "bin", "-A", "warnings", "-o", out, src]
    if not rodar: args.insert(5, "--emit=metadata")
    r = subprocess.run(args, capture_output=True, text=True)
    saida = None
    if rodar and r.returncode == 0:
        p = subprocess.run([out], capture_output=True, text=True, timeout=10)
        saida = p.stdout
    return r, saida

for arq in sorted(glob.glob(os.path.join(raiz, "licoes/*/*.md")) + glob.glob(os.path.join(raiz, "licoes/*/projetos/*.md"))):
    nome = os.path.basename(arq)
    if filtro and not nome.startswith(filtro): continue
    txt = open(arq, encoding="utf8").read()
    pos_quiz = txt.find("=== QUIZ ===")
    for m in re.finditer(r"^```rust([^\n]*)\n(.*?)^```", txt, re.S | re.M):
        flags = [f.strip() for f in m.group(1).split(",") if f.strip()]
        code = m.group(2)
        if "externo" in flags or "nocheck" in flags: continue
        lib = not re.search(r"fn\s+main\s*\(", code)
        no_quiz = pos_quiz >= 0 and m.start() > pos_quiz
        linha = txt[:m.start()].count("\n") + 1
        if no_quiz:
            fim = txt.find("\n@@", m.end()); fim = len(txt) if fim < 0 else fim
            bloco = txt[m.end():fim]
            c = re.search(r"^- \[x\]\s+(.*)$", bloco, re.M)
            if not c or lib: continue
            correta = c.group(1)
            esperado = not (correta.strip().startswith("Não") or correta.strip().startswith("Porque"))
            so_valor = re.fullmatch(r"`([^`]*)`", correta.strip())
            n += 1
            with tempfile.TemporaryDirectory() as td:
                r, saida = compila(code, td, rodar=bool(so_valor) and esperado)
                if (r.returncode == 0) != esperado:
                    falhas += 1
                    print(f"--- QUIZ {nome}:{linha} correta='{correta}' mas {'compilou' if r.returncode==0 else 'falhou'}")
                    print("\n".join(r.stderr.splitlines()[:8]))
                elif saida is not None:
                    rodados += 1
                    if saida.strip() != so_valor.group(1).strip() and so_valor.group(1).strip() not in saida.split("\n"):
                        print(f"--- QUIZ {nome}:{linha} saída {saida.strip()!r} != correta {so_valor.group(1)!r}")
                        falhas += 1
            continue
        if lib and "erro" not in flags and "lib" not in flags: continue
        n += 1
        if "#[cfg(test)]" in code and "erro" not in flags:
            # roda também os testes do bloco
            with tempfile.TemporaryDirectory() as td:
                src = os.path.join(td, "t.rs"); open(src, "w").write(code)
                rt = subprocess.run(["rustc", "--edition", "2024", "--test", "-A", "warnings", "-o", os.path.join(td, "t"), src], capture_output=True, text=True)
                ok = rt.returncode == 0 and subprocess.run([os.path.join(td, "t"), "-q"], capture_output=True, text=True, timeout=60).returncode == 0
                if not ok:
                    falhas += 1
                    print(f"--- TESTES {nome}:{linha} falharam"); print(rt.stderr[:1500])
        with tempfile.TemporaryDirectory() as td:
            r, _ = compila(code, td, lib=lib)
            esperado = "erro" not in flags
            if (r.returncode == 0) != esperado:
                falhas += 1
                print(f"--- {nome}:{linha} esperado {'compilar' if esperado else 'ERRO'} mas {'compilou' if r.returncode==0 else 'falhou'}")
                if r.returncode: print("\n".join(r.stderr.splitlines()[:12]))
print(f"{n} blocos verificados ({rodados} executados), {falhas} problemas")

"""Testes de ponta a ponta do login e do histórico da Trilha Rust,
com um Supabase simulado (mock-supabase.js + um "servidor" em Python).

Como rodar (na pasta do projeto):
    pip install playwright && playwright install chromium
    python -m http.server 8765          # num terminal
    python ferramentas/testes/testar_conta.py   # em outro
"""
import asyncio, json, uuid, itertools, sys, os, tempfile
from datetime import datetime, timezone
from playwright.async_api import async_playwright

BASE = "http://localhost:8765/"
AQUI = os.path.dirname(os.path.abspath(__file__))
MOCK = open(os.path.join(AQUI, "mock-supabase.js"), encoding="utf-8").read()
FOTOS = tempfile.gettempdir()
CONFIG = 'window.TRILHA_CONFIG = { supabaseUrl: "https://teste.supabase.co", supabaseKey: "sb_publishable_teste" };'
TIPOS = {"licao_lida", "quiz", "licao_concluida", "passo", "projeto_concluido", "conquista", "revisao", "relampago"}

# ------------------------------------------------------------------ "servidor"
class Servidor:
    def __init__(self):
        self.usuarios = {}      # email -> dict
        self.tokens = {}        # token -> uid
        self.codigos = {}       # code -> (uid, tipo)
        self.progresso = {}     # uid -> dados
        self.historico = []     # dicts
        self.confirmar_email = False
        self.n = itertools.count(1)

    def _user(self, u):
        meta = {"nome": u["nome"]} if u["provider"] == "email" else {"user_name": u["nome"], "full_name": u["nome"].title(), "avatar_url": ""}
        return {"id": u["id"], "email": u["email"], "created_at": u["criado"], "user_metadata": meta, "app_metadata": {"provider": u["provider"]}, "identities": [{}]}

    def _sessao(self, u):
        t = "tok-" + uuid.uuid4().hex
        self.tokens[t] = u["id"]
        return {"access_token": t, "user": self._user(u)}

    def _uid(self, d):
        return self.tokens.get(d.get("token") or "")

    def tratar(self, op, d):
        if op == "cadastrar":
            if d["email"] in self.usuarios:
                return {"user": {"id": str(uuid.uuid4()), "identities": []}}  # como o real: sem erro, sem identidades
            if len(d["password"]) < 8:
                return {"erro": "Password should be at least 8 characters"}
            u = {"id": str(uuid.uuid4()), "email": d["email"], "pwd": d["password"], "nome": d["nome"], "provider": "email",
                 "criado": datetime.now(timezone.utc).isoformat(), "confirmado": not self.confirmar_email}
            self.usuarios[d["email"]] = u
            if self.confirmar_email:
                return {"user": self._user(u), "sessao": None}
            return {"user": self._user(u), "sessao": self._sessao(u)}
        if op == "entrar":
            u = self.usuarios.get(d["email"])
            if not u or u.get("pwd") != d["password"]:
                return {"erro": "Invalid login credentials"}
            if not u["confirmado"]:
                return {"erro": "Email not confirmed"}
            return {"sessao": self._sessao(u)}
        if op == "validarSessao":
            return {} if d["token"] in self.tokens else {"erro": "sessão inválida"}
        if op == "oauthIniciar":
            email = "octocat@github.test"
            u = self.usuarios.get(email) or {"id": str(uuid.uuid4()), "email": email, "pwd": None, "nome": "octocat", "provider": "github",
                                             "criado": datetime.now(timezone.utc).isoformat(), "confirmado": True}
            self.usuarios[email] = u
            code = f"gh{next(self.n)}"
            self.codigos[code] = (u["email"], "oauth")
            return {"code": code}
        if op == "recuperar":
            if d["email"] in self.usuarios:
                code = f"rec{next(self.n)}"
                self.codigos[code] = (d["email"], "recovery")
                self.ultimo_link = d["redirect"] + "?code=" + code
            return {}
        if op == "trocarCodigo":
            par = self.codigos.pop(d["code"], None)
            if not par:
                return {"erro": "código inválido"}
            u = self.usuarios[par[0]]
            u["confirmado"] = True
            return {"sessao": self._sessao(u), "tipo": par[1]}
        if op == "novaSenha":
            uid = self._uid(d)
            u = next(x for x in self.usuarios.values() if x["id"] == uid)
            u["pwd"] = d["password"]
            return {}
        if op == "rpc":
            uid = self._uid(d)
            if not uid:
                return {"erro": "permission denied"}
            email = next(e for e, x in self.usuarios.items() if x["id"] == uid)
            del self.usuarios[email]
            self.progresso.pop(uid, None)
            self.historico = [h for h in self.historico if h["user_id"] != uid]
            return {}
        if op == "query":
            uid = self._uid(d)
            if not uid:
                return {"erro": "permission denied for table " + d["tabela"]}
            if d["tabela"] == "progresso":
                if d["op"] == "select":
                    dados = self.progresso.get(uid)
                    return {"data": {"dados": dados} if dados is not None else None}
                if d["op"] == "upsert":
                    if d["linha"]["user_id"] != uid:
                        return {"erro": "new row violates row-level security policy"}
                    self.progresso[uid] = d["linha"]["dados"]
                    return {"data": None}
            if d["tabela"] == "historico":
                if d["op"] == "insert":
                    for l in d["linhas"]:
                        if l["tipo"] not in TIPOS or not (0 <= l["xp"] <= 2000):
                            return {"erro": "violates check constraint"}
                    for l in d["linhas"]:
                        self.historico.append(dict(l, user_id=uid))
                    return {"data": None}
                if d["op"] == "select":
                    meus = [ {k: v for k, v in h.items() if k != "user_id"} for h in self.historico if h["user_id"] == uid]
                    meus.sort(key=lambda h: h["criado_em"], reverse=True)
                    return {"data": meus[: d.get("limite") or 1000]}
        return {"erro": "operação desconhecida: " + op}

SRV = Servidor()
falhas = []

def checar(cond, msg):
    print(("  ✓ " if cond else "  ✗ ") + msg)
    if not cond:
        falhas.append(msg)

async def novo_contexto(browser, mobile=False):
    ctx = await browser.new_context(viewport={"width": 400, "height": 860} if mobile else {"width": 1100, "height": 900})
    await ctx.expose_binding("__srv", lambda src, op, d: SRV.tratar(op, d))
    await ctx.route("**/js/vendor/supabase.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
    await ctx.route("**/js/config.js", lambda r: r.fulfill(body=CONFIG, content_type="application/javascript"))
    await ctx.add_init_script("""if ('serviceWorker' in navigator) { navigator.serviceWorker.register = () => new Promise(() => {}); }""")
    pg = await ctx.new_page()
    pg.erros = []
    pg.on("pageerror", lambda e: pg.erros.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and pg.erros.append(m.text))
    return ctx, pg

async def ir(pg, hash_, espera=900):
    await pg.goto(BASE + hash_)
    await pg.wait_for_timeout(espera)

async def texto(pg, sel="#app"):
    return (await pg.locator(sel).inner_text()).replace("\n", " ")

async def responder_quiz(pg):
    """Responde todas as perguntas (alternativa A ou a 1ª resposta da lacuna) e devolve o placar."""
    for _ in range(30):
        if await pg.locator(".resultado").count():
            return await pg.locator(".placar").inner_text()
        if await pg.locator(".opcao").count():
            await pg.locator(".opcao").first.click()
        else:
            await pg.fill("#lacuna", "x")
        await pg.click("#btn-verificar")
        await pg.click("#btn-verificar")
        await pg.wait_for_timeout(60)
    return None

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()

        print("1) Visitante")
        ctx1, pg = await novo_contexto(b, mobile=True)
        await ir(pg, "#/")
        t = await texto(pg)
        checar("Modo visitante" in t and "Criar conta grátis" in t, "início mostra boas-vindas e convite para criar conta")
        checar(await pg.locator(".btn-entrar").count() == 1 and await pg.locator(".chip").count() == 0, "topo mostra 'Entrar' e esconde XP/sequência")
        checar(await pg.locator(".nivel-card.bloqueado").count() == 0, "visitante vê todos os níveis abertos para leitura")
        await pg.screenshot(path=os.path.join(FOTOS, "visitante-inicio.png"))
        await ir(pg, "#/nivel/expert")
        checar("Nível Expert" in await texto(pg), "visitante abre o nível Expert para ler")
        await ir(pg, "#/licao/e05")
        t = await texto(pg)
        checar(len(t) > 2000 and await pg.locator("#btn-quiz").count() == 0 and await pg.locator(".chamada-login").count() == 1,
               "lição: conteúdo completo, sem botão de quiz, com convite para entrar")
        await pg.locator(".chamada-login").scroll_into_view_if_needed()
        await pg.screenshot(path=os.path.join(FOTOS, "visitante-licao.png"))
        await ir(pg, "#/projeto/pf03", 1300)
        checar(await pg.locator(".passo-check").count() == 0 and await pg.locator(".chamada-login").count() == 2,
               "projeto: sem botões de passo, convite no topo e no fim")
        for rota, nome in [("#/revisao", "Caderno de erros"), ("#/relampago", "Desafio relâmpago"), ("#/conquistas", "Conquistas")]:
            await ir(pg, rota, 500)
            checar(await pg.locator(".chamada-login").count() == 1, f"{nome}: bloqueado para visitante")
        await ir(pg, "#/ajustes", 500)
        checar(await pg.locator("#seg-tema").count() == 1 and await pg.locator("#chk-livre").count() == 0 and await pg.locator("#btn-exportar").count() == 0,
               "ajustes: visitante só muda o tema")
        await ir(pg, "#/quiz/b01", 700)
        checar(pg.url.endswith("#/entrar"), "abrir um quiz sem login leva para a tela de entrar")

        print("2) Cadastro com e-mail e volta para o quiz")
        await pg.click("text=Criar conta")
        await pg.wait_for_timeout(300)
        await pg.fill("input[name=nome]", "Ana Souza")
        await pg.fill("input[name=email]", "ana@exemplo.com")
        await pg.fill("input[name=senha]", "senha123")
        await pg.fill("input[name=senha2]", "senha124")
        await pg.click("#btn-enviar")
        checar("não são iguais" in await pg.inner_text("#auth-msg"), "valida senhas diferentes antes de enviar")
        await pg.fill("input[name=senha2]", "senha123")
        await pg.screenshot(path=os.path.join(FOTOS, "cadastro.png"))
        await pg.click("#btn-enviar")
        await pg.wait_for_timeout(1500)
        checar("#/quiz/b01" in pg.url and await pg.locator(".quiz").count() == 1, "depois do cadastro, volta direto para o quiz pedido")
        placar = await responder_quiz(pg)
        await pg.wait_for_timeout(2200)
        checar(placar is not None, f"quiz respondido até o fim ({placar})")
        uid_ana = SRV.usuarios["ana@exemplo.com"]["id"]
        checar(any(h["tipo"] == "quiz" and h["user_id"] == uid_ana for h in SRV.historico), "evento 'quiz' gravado no histórico do servidor")
        checar(uid_ana in SRV.progresso and SRV.progresso[uid_ana]["licoes"].get("b01", {}).get("tentativas") == 1,
               "progresso sincronizado com o servidor")

        print("3) Lição lida, passos de projeto e conquistas")
        await ir(pg, "#/licao/b02", 1000)
        await pg.click("#btn-quiz")
        await pg.wait_for_timeout(500)
        await responder_quiz(pg)
        await ir(pg, "#/projeto/pb01", 1300)
        n_passos = await pg.locator(".passo-check").count()
        for i in range(n_passos):
            await pg.locator(".passo-check").nth(i).click()
            await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(2200)
        tipos = [h["tipo"] for h in SRV.historico if h["user_id"] == uid_ana]
        checar(tipos.count("passo") == n_passos and "projeto_concluido" in tipos and "licao_lida" in tipos and "conquista" in tipos,
               f"histórico tem lição lida, {n_passos} passos, projeto concluído e conquistas ({len(tipos)} eventos: {sorted(set(tipos))}, passos={tipos.count('passo')})")
        xp_ana = SRV.progresso[uid_ana]["xp"]
        checar(xp_ana > 0, f"XP salvo no servidor: {xp_ana}")

        print("4) Minha conta e histórico")
        await ir(pg, "#/conta", 1500)
        t = await texto(pg)
        checar("Ana Souza" in t and "ana@exemplo.com" in t and "Hoje" in t and "Concluiu o projeto" in t and "Quiz da lição" in t,
               "conta mostra perfil e histórico agrupado por dia")
        checar(await pg.locator(".gx-col").count() == 14, "gráfico de XP dos últimos 14 dias")
        checar("salvo na nuvem" in await pg.inner_text("#sync-status"), "status de sincronização visível")
        await pg.screenshot(path=os.path.join(FOTOS, "conta.png"), full_page=True)

        print("5) Outro aparelho: mesmo progresso")
        ctx2, pg2 = await novo_contexto(b)
        await ir(pg2, "#/entrar", 800)
        await pg2.fill("input[name=email]", "ana@exemplo.com")
        await pg2.fill("input[name=senha]", "errada99")
        await pg2.click("#btn-enviar")
        await pg2.wait_for_timeout(600)
        checar("incorretos" in await pg2.inner_text("#auth-msg"), "senha errada mostra mensagem em português")
        await pg2.fill("input[name=senha]", "senha123")
        await pg2.click("#btn-enviar")
        await pg2.wait_for_timeout(2000)
        xp_topo = await pg2.locator(".chip").nth(1).inner_text()
        checar(str(xp_ana) in xp_topo, f"aparelho 2 recebe o XP da conta ({xp_topo.strip()})")
        await ir(pg2, "#/licao/b03", 1000)
        await pg2.click("#btn-quiz")
        await pg2.wait_for_timeout(400)
        await responder_quiz(pg2)
        await pg2.wait_for_timeout(2200)
        xp_novo = SRV.progresso[uid_ana]["xp"]
        await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        await pg.wait_for_timeout(1500)
        xp_topo1 = await pg.locator(".chip").nth(1).inner_text()
        checar(xp_novo > xp_ana and str(xp_novo) in xp_topo1, f"aparelho 1 recebe o XP feito no aparelho 2 ({xp_ana} → {xp_novo})")
        lic1 = SRV.progresso[uid_ana]["licoes"]
        checar(all(k in lic1 for k in ["b01", "b02", "b03"]), "lições dos dois aparelhos juntas no servidor")

        print("6) Sair")
        await ir(pg2, "#/conta", 1200)
        await pg2.click("#btn-sair")
        await pg2.wait_for_timeout(1000)
        checar(await pg2.locator(".boas-vindas").count() == 1 and await pg2.locator(".btn-entrar").count() == 1, "depois de sair, volta ao modo visitante")
        await ir(pg2, "#/licao/b01", 900)
        checar(await pg2.locator("#btn-quiz").count() == 0, "sem login de novo: lição só para leitura")

        print("7) Offline: atividades na fila e envio ao reconectar")
        await pg.goto(BASE + "#/projeto/pb02")
        await pg.wait_for_timeout(1300)
        await ctx1.set_offline(True)
        await pg.evaluate("window.dispatchEvent(new Event('offline'))")
        antes = len([h for h in SRV.historico if h["user_id"] == uid_ana])
        await pg.locator(".passo-check").first.click()
        await pg.wait_for_timeout(2000)
        pend = await pg.evaluate("Conta.pendentes()")
        checar(pend >= 1 and len([h for h in SRV.historico if h["user_id"] == uid_ana]) == antes, f"sem internet: {pend} atividade(s) na fila, nada perdido")
        await ctx1.set_offline(False)
        await pg.evaluate("window.dispatchEvent(new Event('online'))")
        await pg.wait_for_timeout(2500)
        depois = len([h for h in SRV.historico if h["user_id"] == uid_ana])
        checar(depois > antes and await pg.evaluate("Conta.pendentes()") == 0, "ao voltar a internet, a fila é enviada")

        print("8) Progresso antigo (antes do login) vai para a conta")
        ctx3, pg3 = await novo_contexto(b)
        await pg3.goto(BASE)
        await pg3.evaluate("""localStorage.setItem('trilha-rust-v1', JSON.stringify({xp: 340, licoes: {'b05': {lida: true, concluida: true, melhor: 0.9, tentativas: 2}}, conquistas: {primeira_licao: '2026-12-10'}, ajustes: {tema: 'escuro'}}))""")
        await ir(pg3, "#/entrar/cadastro", 700)
        await pg3.fill("input[name=nome]", "Bia")
        await pg3.fill("input[name=email]", "bia@exemplo.com")
        await pg3.fill("input[name=senha]", "rust2026!")
        await pg3.fill("input[name=senha2]", "rust2026!")
        await pg3.click("#btn-enviar")
        await pg3.wait_for_timeout(2300)
        uid_bia = SRV.usuarios["bia@exemplo.com"]["id"]
        dados_bia = SRV.progresso.get(uid_bia, {})
        checar(dados_bia.get("xp") == 340 and "b05" in dados_bia.get("licoes", {}), "XP e lições antigos migrados para a conta nova")
        checar(await pg3.evaluate("localStorage.getItem('trilha-rust-v1')") is None, "cópia antiga sai da chave sem dono (não vaza para outra conta)")

        print("9) Login com o GitHub (retorno com ?code=)")
        ctx4, pg4 = await novo_contexto(b)
        await ir(pg4, "#/entrar", 700)
        await pg4.click("#btn-github")
        await pg4.wait_for_timeout(2500)
        checar("code=" not in pg4.url, "o ?code= some da barra de endereço")
        checar(await pg4.locator(".avatar").count() == 1 and "octocat" in (await pg4.locator(".avatar").get_attribute("title")).lower(), "logado como o usuário do GitHub")

        print("10) Esqueci a senha")
        ctx5, pg5 = await novo_contexto(b)
        await ir(pg5, "#/entrar/senha", 600)
        await pg5.fill("input[name=email]", "ana@exemplo.com")
        await pg5.click("#btn-enviar")
        await pg5.wait_for_timeout(600)
        checar("link" in await pg5.inner_text("#auth-msg"), "confirmação de envio do link")
        await pg5.goto(SRV.ultimo_link)
        await pg5.wait_for_timeout(1800)
        ok_rec = pg5.url.endswith("#/nova-senha")
        if not ok_rec:
            print("    url:", pg5.url, "| tela:", (await texto(pg5))[:120], "| erros:", pg5.erros)
        checar(ok_rec, "o link de recuperação abre a tela de nova senha")
        await pg5.fill("input[name=senha]", "novaSenha1")
        await pg5.fill("input[name=senha2]", "novaSenha1")
        await pg5.click("form button")
        await pg5.wait_for_timeout(800)
        checar(SRV.usuarios["ana@exemplo.com"]["pwd"] == "novaSenha1", "senha alterada no servidor")

        print("11) Cadastro com confirmação de e-mail obrigatória")
        SRV.confirmar_email = True
        ctx6, pg6 = await novo_contexto(b)
        await ir(pg6, "#/entrar/cadastro", 600)
        await pg6.fill("input[name=nome]", "Caio")
        await pg6.fill("input[name=email]", "caio@exemplo.com")
        await pg6.fill("input[name=senha]", "caio2026x")
        await pg6.fill("input[name=senha2]", "caio2026x")
        await pg6.click("#btn-enviar")
        await pg6.wait_for_timeout(800)
        checar("link de confirmação" in await pg6.inner_text("#auth-msg"), "pede para confirmar o e-mail")
        await ir(pg6, "#/entrar", 500)
        await pg6.fill("input[name=email]", "caio@exemplo.com")
        await pg6.fill("input[name=senha]", "caio2026x")
        await pg6.click("#btn-enviar")
        await pg6.wait_for_timeout(600)
        checar("Confirme seu e-mail" in await pg6.inner_text("#auth-msg"), "sem confirmar, o login explica o motivo")
        await ir(pg6, "#/entrar/cadastro", 500)
        await pg6.fill("input[name=nome]", "Ana 2")
        await pg6.fill("input[name=email]", "ana@exemplo.com")
        await pg6.fill("input[name=senha]", "qualquer123")
        await pg6.fill("input[name=senha2]", "qualquer123")
        await pg6.click("#btn-enviar")
        await pg6.wait_for_timeout(600)
        checar("já tem conta" in await pg6.inner_text("#auth-msg"), "e-mail já cadastrado é avisado")

        print("12) Excluir conta")
        await ir(pg3, "#/conta", 1200)
        await pg3.click(".zona-perigo summary")
        await pg3.fill("#inp-excluir", "EXCLUIR")
        await pg3.click("#btn-excluir")
        await pg3.wait_for_timeout(1200)
        checar("bia@exemplo.com" not in SRV.usuarios and uid_bia not in SRV.progresso, "conta e progresso apagados no servidor")
        checar(await pg3.locator(".boas-vindas").count() == 1, "volta ao modo visitante")

        todos = [x for pgx in [pg, pg2, pg3, pg4, pg5, pg6] for x in pgx.erros]
        checar(not todos, "nenhum erro de JavaScript em nenhuma aba" + (": " + " | ".join(todos[:3]) if todos else ""))
        await b.close()

    print(f"\n{'TUDO CERTO' if not falhas else str(len(falhas)) + ' FALHA(S)'}")
    sys.exit(1 if falhas else 0)

asyncio.run(main())

// Como rodar: cd ferramentas/testes && npm install @electric-sql/pglite && node testar_banco.mjs
// Simula o ambiente do Supabase (schema auth, papéis anon/authenticated, auth.uid())
// e testa o schema.sql da Trilha Rust, inclusive as regras de RLS.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const SCHEMA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "supabase", "schema.sql");
const db = new PGlite();
const q = (sql, p) => db.query(sql, p);
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- o Supabase dá estes grants padrão em public; o schema.sql precisa funcionar com eles
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);
await db.exec(fs.readFileSync(SCHEMA, "utf8"));
await db.exec(fs.readFileSync(SCHEMA, "utf8")); // idempotente?
console.log("schema aplicado 2x sem erro ✓");

const ana = (await q(`insert into auth.users (email, raw_user_meta_data) values ('ana@x.com', '{"nome":"Ana Souza"}') returning id`)).rows[0].id;
const bia = (await q(`insert into auth.users (email, raw_user_meta_data) values ('bia@x.com', '{"user_name":"bia-dev","avatar_url":"https://avatars.githubusercontent.com/u/1"}') returning id`)).rows[0].id;
const perfis = (await q(`select nome, avatar_url from public.perfis order by nome`)).rows;
console.log("perfis criados pelo gatilho:", JSON.stringify(perfis));

async function como(uid, fn) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid || ""}', false);`);
  await db.exec(uid ? "set role authenticated" : "set role anon");
  try { return await fn(); } finally { await db.exec("reset role"); }
}
async function espera_erro(rotulo, fn) {
  try { await fn(); console.log("✗ deveria falhar:", rotulo); process.exitCode = 1; }
  catch (e) { console.log("✓ bloqueado:", rotulo, "→", e.message.split("\n")[0]); }
}

await como(ana, async () => {
  await q(`insert into public.progresso (user_id, dados) values ($1, '{"xp": 135, "licoes": {"b01": {"concluida": true}}}')`, [ana]);
  await q(`update public.progresso set dados = '{"xp": 160}' where user_id = $1`, [ana]);
  await q(`insert into public.historico (tipo, referencia, xp, detalhes) values ('quiz', 'b01', 125, '{"certas": 8, "total": 10}')`);
  const r = (await q(`select xp from public.progresso`)).rows;
  console.log("ana vê o próprio progresso, xp sincronizado pelo gatilho:", JSON.stringify(r));
});
await como(bia, async () => {
  console.log("bia vê progresso de outros:", (await q(`select * from public.progresso`)).rows.length, "linhas");
  console.log("bia vê histórico de outros:", (await q(`select * from public.historico`)).rows.length, "linhas");
  const u = await q(`update public.progresso set dados = '{"xp": 0}' where user_id = $1`, [ana]);
  console.log("bia tenta zerar o XP da ana: linhas afetadas =", u.affectedRows);
  await espera_erro("bia grava progresso em nome da ana", () => q(`insert into public.progresso (user_id, dados) values ($1, '{}')`, [ana]));
  await espera_erro("bia insere histórico em nome da ana", () => q(`insert into public.historico (user_id, tipo) values ($1, 'quiz')`, [ana]));
});
await como(ana, async () => {
  await espera_erro("ana apaga o próprio histórico", async () => {
    await q(`delete from public.historico`);
  });
  await espera_erro("tipo de evento inválido", () => q(`insert into public.historico (tipo) values ('hackear')`));
  await espera_erro("XP absurdo num evento", () => q(`insert into public.historico (tipo, xp) values ('quiz', 999999)`));
  await espera_erro("dados que não são objeto", () => q(`update public.progresso set dados = '[1,2]' where user_id = $1`, [ana]));
});
await como(null, async () => {
  await espera_erro("visitante lê progresso", () => q(`select * from public.progresso`));
  await espera_erro("visitante chama excluir_minha_conta", () => q(`select public.excluir_minha_conta()`));
});
await como(ana, async () => { await q(`select public.excluir_minha_conta()`); });
const resto = (await q(`select (select count(*) from auth.users) u, (select count(*) from public.progresso) p, (select count(*) from public.historico) h, (select count(*) from public.perfis) pf`)).rows[0];
console.log("depois de ana excluir a conta → usuários:", resto.u, "progresso:", resto.p, "histórico:", resto.h, "perfis:", resto.pf);

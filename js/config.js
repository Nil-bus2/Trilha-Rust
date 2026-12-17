// =====================================================================
// config.js — ligação do app com o seu projeto no Supabase.
//
// Preencha os dois valores com os dados de Supabase › Project Settings › API Keys
// (o passo a passo completo está em SUPABASE.md).
//
// A chave publicável (sb_publishable_...) PODE ficar no código do site:
// ela só identifica o projeto. Quem protege os dados de cada aluno são as
// políticas de Row Level Security do arquivo supabase/schema.sql.
// NUNCA coloque aqui a chave secreta (sb_secret_...) nem a service_role.
// =====================================================================
window.TRILHA_CONFIG = {
  supabaseUrl: "https://yeickdadbepfueipgcak.supabase.co/rest/v1/",   // ex.: "https://abcdefghijklmnop.supabase.co"
  supabaseKey: "sb_publishable_ovf4r9ptt9y6pZ48doaTGw_85CKHJp7"    // ex.: "sb_publishable_xxxxxxxxxxxxxxxx"
};

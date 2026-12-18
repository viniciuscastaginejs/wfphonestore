// =====================================================================
//  WF PHONE STORE — CONFIGURAÇÃO
//  Cole aqui a URL e a chave pública (anon / publishable) do Supabase.
//  Supabase > Project Settings > API.
//  Chave pública (publishable): pode ficar no site, quem protege os dados
//  são as regras do banco (RLS). Se apagar URL/chave, volta ao modo demonstração.
// =====================================================================
window.WF_CONFIG = {
  SUPABASE_URL: "https://rjaslmmvrijdtelinmnm.supabase.co",
  SUPABASE_KEY: "sb_publishable_g6XgcGvD-ZvVhWnfdP0DxQ_CHEnkUhA",

  // WhatsApp da loja (todos os botões do site chamam esse número).
  // Se o dono colocar outro número no /admin > Conta, vale o do painel.
  WHATSAPP_PADRAO: "5516993993254",
  // Senha do /admin no modo demonstração
  SENHA_DEMO: "wf2026"
};

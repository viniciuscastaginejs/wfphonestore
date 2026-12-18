// =====================================================================
//  WF PHONE STORE — CONFIGURAÇÃO
//  Cole aqui a URL e a chave pública (anon / publishable) do Supabase.
//  Supabase > Project Settings > API.
//  Enquanto ficar vazio, o site roda em MODO DEMONSTRAÇÃO (dados salvos
//  só no navegador de quem está mexendo).
// =====================================================================
window.WF_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_KEY: "",

  // WhatsApp da loja (todos os botões do site chamam esse número).
  // Se o dono colocar outro número no /admin > Conta, vale o do painel.
  WHATSAPP_PADRAO: "5516993993254",
  // Senha do /admin no modo demonstração
  SENHA_DEMO: "wf2026"
};

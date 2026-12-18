/* WF Phone Store — camada de dados (Supabase ou modo demonstração) */
(function () {
  const CFG = window.WF_CONFIG || {};
  const URL_SB = (CFG.SUPABASE_URL || "").replace(/\/+$/, ""), KEY = CFG.SUPABASE_KEY || "";
  const REAL = !!(URL_SB && KEY);
  // o catálogo não carrega a biblioteca do Supabase (fica mais rápido); o painel carrega
  // link de convite / redefinição do Supabase (#...type=invite|recovery) — lido antes do cliente limpar a URL
  const LINK_SENHA = (() => { const h = location.hash || "", t = h.match(/type=(invite|recovery|signup)/), e = h.match(/error_description=([^&]+)/); return t ? t[1] : e ? "erro:" + decodeURIComponent(e[1].replace(/\+/g, " ")) : null; })();
  const sb = REAL && window.supabase ? window.supabase.createClient(URL_SB, KEY) : null;

  const LS_P = "wf_demo_produtos_v4", LS_C = "wf_demo_config", LS_S = "wf_demo_sessao_v2", LS_E = "wf_demo_equipe";

  const GARANTIA_SEMINOVO = "6 meses de garantia da loja";
  const SEED = [
    { marca: "Apple", modelo: "iPhone 16", armazenamento: "128GB", cor: "Preto", condicao: "Seminovo", bateria: 100, fotos: ["assets/img/iphone16-preto.webp"], destaque: true, ordem: 1 },
    { marca: "Apple", modelo: "iPhone 16", armazenamento: "128GB", cor: "Branco", condicao: "Seminovo", bateria: 100, fotos: ["assets/img/iphone16-branco.webp"], destaque: true, ordem: 2 },
    { marca: "Xiaomi", modelo: "Xiaomi 15", armazenamento: "256GB", cor: "Rosa", condicao: "Novo", bateria: null, fotos: ["assets/img/xiaomi15-rosa.webp"], destaque: false, ordem: 3, garantia: "Garantia de fábrica" },
    { marca: "Xiaomi", modelo: "Redmi 15C", armazenamento: "256GB", cor: "Azul", condicao: "Novo", bateria: null, fotos: ["assets/img/redmi-azul.webp"], destaque: false, ordem: 4, garantia: "Garantia de fábrica" },
    // exemplos de acessórios (só no modo demonstração)
    { categoria: "acessorio", tipo: "Carregador", marca: "Apple", modelo: "Carregador 20W USB-C", compativel: "iPhone 8 ao 16", cor: "Branco", condicao: "Novo", fotos: [], ordem: 10, quantidade: 5 },
    { categoria: "acessorio", tipo: "Caixa de som", marca: "JBL", modelo: "JBL Go 4", compativel: "Bluetooth", cor: "Preto", condicao: "Novo", fotos: [], ordem: 11 }
  ].map(p => ({ categoria: "celular", tipo: null, compativel: null, armazenamento: null, bateria: null, preco: null, preco_antigo: null, parcelas: 12, garantia: p.condicao === "Seminovo" ? GARANTIA_SEMINOVO : null, descricao: "", status: "disponivel", quantidade: 1, ...p }));
  const CONFIG_PADRAO = { whatsapp: CFG.WHATSAPP_PADRAO || "", instagram: "wfphonestore", endereco: "Sertãozinho - SP",
    aviso: "Aparelhos revisados, com garantia e procedência." };
  const EQUIPE_DEMO = [{ email: "dono@wfphonestore.com", nome: "Dono da loja", papel: "dono", senha: CFG.SENHA_DEMO || "wf2026" }];

  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  function demoProdutos() {
    let p = ls.get(LS_P, null);
    if (!p) { const now = Date.now(); p = SEED.map((s, i) => ({ ...s, id: uid(), criado_em: new Date(now - i * 1000).toISOString() })); ls.set(LS_P, p); }
    return p;
  }
  function salvarDemo(p) {
    if (!ls.set(LS_P, p)) throw new Error("O navegador ficou sem espaço para fotos no modo demonstração. Conecte o Supabase para usar de verdade.");
  }
  const demoEquipe = () => ls.get(LS_E, null) || EQUIPE_DEMO;
  const ordenar = (a, b) => (b.destaque - a.destaque) || ((a.ordem || 0) - (b.ordem || 0)) || String(b.criado_em).localeCompare(String(a.criado_em));

  /* leitura pública direto na API (sem biblioteca) */
  async function rest(caminho) {
    const h = { apikey: KEY };
    if (KEY.startsWith("eyJ")) h.Authorization = "Bearer " + KEY;
    const r = await fetch(URL_SB + "/rest/v1/" + caminho, { headers: h });
    if (!r.ok) throw new Error("Erro " + r.status + " ao ler o estoque");
    return r.json();
  }
  const exigeSb = () => { if (!sb) throw new Error("Biblioteca do Supabase não carregou. Recarregue a página."); };

  const Store = {
    real: REAL,
    linkSenha: LINK_SENHA,
    sessaoAtual: null,

    async listar({ todos = false } = {}) {
      if (REAL) {
        if (todos) {
          exigeSb();
          const { data, error } = await sb.from("produtos").select("*").order("destaque", { ascending: false }).order("ordem").order("criado_em", { ascending: false });
          if (error) throw error; return data;
        }
        return rest("produtos?select=*&status=neq.vendido&order=destaque.desc,ordem.asc,criado_em.desc");
      }
      return demoProdutos().filter(p => todos || p.status !== "vendido").sort(ordenar);
    },

    async salvar(prod) {
      const dados = { ...prod }; delete dados.criado_em; delete dados.atualizado_em; delete dados.atualizado_por;
      if (REAL) {
        exigeSb();
        if (dados.id) {
          const id = dados.id; delete dados.id;
          const { data, error } = await sb.from("produtos").update(dados).eq("id", id).select().single();
          if (error) throw error; return data;
        }
        delete dados.id;
        const { data, error } = await sb.from("produtos").insert(dados).select().single();
        if (error) throw error; return data;
      }
      const lista = demoProdutos(), quem = (Store.sessaoAtual || {}).email || null;
      if (dados.id) {
        const i = lista.findIndex(p => p.id === dados.id);
        lista[i] = { ...lista[i], ...dados, atualizado_por: quem, atualizado_em: new Date().toISOString() }; salvarDemo(lista); return lista[i];
      }
      const novo = { ...dados, id: uid(), criado_em: new Date().toISOString(), atualizado_por: quem };
      lista.unshift(novo); salvarDemo(lista); return novo;
    },

    async atualizar(id, campos) { return Store.salvar({ id, ...campos }); },

    async excluir(id) {
      if (REAL) { exigeSb(); const { error } = await sb.from("produtos").delete().eq("id", id); if (error) throw error; return; }
      salvarDemo(demoProdutos().filter(p => p.id !== id));
    },

    async config() {
      if (REAL) {
        const d = await rest("config?select=*&id=eq.1");
        const c = { ...CONFIG_PADRAO, ...(d[0] || {}) };
        if (!c.whatsapp) c.whatsapp = CONFIG_PADRAO.whatsapp;
        return c;
      }
      return { ...CONFIG_PADRAO, ...ls.get(LS_C, {}) };
    },

    async salvarConfig(c) {
      const dados = { whatsapp: c.whatsapp, instagram: c.instagram, endereco: c.endereco, aviso: c.aviso };
      if (REAL) { exigeSb(); const { data, error } = await sb.from("config").update(dados).eq("id", 1).select(); if (error) throw error; if (!data.length) throw new Error("Só o dono pode alterar os dados da loja."); return; }
      ls.set(LS_C, dados);
    },

    /* ---------- fotos: versão grande + miniatura leve ---------- */
    async redimensionar(file, max, qualidade) {
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => err(new Error("Arquivo de imagem inválido")); i.src = url; });
        const esc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        let blob = await new Promise(ok => c.toBlob(ok, "image/webp", qualidade));
        if (!blob || blob.type !== "image/webp") blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", qualidade));
        return blob;
      } finally { URL.revokeObjectURL(url); }
    },

    async enviarFoto(file) {
      const [grande, mini] = await Promise.all([Store.redimensionar(file, 1200, 0.8), Store.redimensionar(file, 520, 0.74)]);
      if (REAL) {
        exigeSb();
        const ext = grande.type === "image/webp" ? "webp" : "jpg";
        const base = `produtos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const op = { cacheControl: "31536000", upsert: false };
        const [a, b] = await Promise.all([
          sb.storage.from("fotos").upload(`${base}.${ext}`, grande, { ...op, contentType: grande.type }),
          sb.storage.from("fotos").upload(`${base}-p.${ext}`, mini, { ...op, contentType: mini.type })
        ]);
        if (a.error) throw a.error; if (b.error) console.warn(b.error);
        return sb.storage.from("fotos").getPublicUrl(`${base}.${ext}`).data.publicUrl;
      }
      // modo demonstração: guarda só a versão leve no navegador
      return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(mini); });
    },

    async removerFoto(url) {
      if (!REAL || !sb || !url || !url.includes("/storage/v1/object/public/fotos/")) return;
      const caminho = decodeURIComponent(url.split("/storage/v1/object/public/fotos/")[1].split("?")[0]);
      await sb.storage.from("fotos").remove([caminho, caminho.replace(/\.(webp|jpg)$/, "-p.$1")]);
    },

    /* ---------- login e equipe ---------- */
    async perfil() {
      if (REAL) {
        exigeSb();
        const { data: s } = await sb.auth.getSession(); if (!s.session) return null;
        const { data, error } = await sb.rpc("meu_papel"); if (error) throw error;
        return data ? { ...data, email: s.session.user.email } : { email: s.session.user.email, papel: null };
      }
      const s = ls.get(LS_S, null); if (!s) return null;
      const m = demoEquipe().find(e => e.email === s.email);
      return m ? { email: m.email, nome: m.nome, papel: m.papel } : null;
    },

    async entrar(email, senha) {
      email = String(email || "").trim().toLowerCase();
      if (REAL) {
        exigeSb();
        const { error } = await sb.auth.signInWithPassword({ email, password: senha });
        if (error) throw new Error(/invalid login/i.test(error.message) ? "E-mail ou senha incorretos." : /not confirmed/i.test(error.message) ? "Confirme seu e-mail pelo link que chegou na sua caixa de entrada." : error.message);
        const p = await Store.perfil();
        if (!p || !p.papel) { await sb.auth.signOut(); throw new Error("Esse e-mail não está liberado. Peça para o dono da loja te adicionar na Equipe."); }
        return p;
      }
      const m = demoEquipe().find(e => e.email === email);
      if (!m) throw new Error("Esse e-mail não está na equipe (modo demonstração).");
      if (!m.senha) throw new Error("Essa pessoa ainda não criou senha. Use \"Primeiro acesso\".");
      if (m.senha !== senha) throw new Error("Senha incorreta.");
      ls.set(LS_S, { email }); return { email, nome: m.nome, papel: m.papel };
    },

    /* primeiro acesso: a pessoa liberada pelo dono cria a própria senha */
    async criarConta(email, senha) {
      email = String(email || "").trim().toLowerCase();
      if (senha.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
      if (REAL) {
        exigeSb();
        const { data, error } = await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: location.href.split("#")[0] } });
        if (error) throw new Error(/already registered/i.test(error.message) ? "Esse e-mail já tem conta. Use Entrar (ou Esqueci minha senha)." : error.message);
        if (!data.session) return { confirmar: true };
        const p = await Store.perfil();
        if (!p || !p.papel) { await sb.auth.signOut(); throw new Error("Conta criada, mas esse e-mail ainda não foi liberado. Peça para o dono da loja te adicionar na Equipe."); }
        return p;
      }
      const eq = demoEquipe(), m = eq.find(e => e.email === email);
      if (!m) throw new Error("Esse e-mail não foi liberado pelo dono (modo demonstração).");
      if (m.senha) throw new Error("Esse e-mail já tem senha. Use Entrar.");
      m.senha = senha; ls.set(LS_E, eq); ls.set(LS_S, { email });
      return { email, nome: m.nome, papel: m.papel };
    },

    async sair() { if (REAL && sb) await sb.auth.signOut(); else ls.del(LS_S); },

    async trocarSenha(nova) {
      if (nova.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
      if (REAL) { exigeSb(); const { error } = await sb.auth.updateUser({ password: nova }); if (error) throw error; return; }
      const eq = demoEquipe(), m = eq.find(e => e.email === (Store.sessaoAtual || {}).email); if (m) { m.senha = nova; ls.set(LS_E, eq); }
    },
    async esqueciSenha(email) {
      if (!REAL) throw new Error("Disponível só com o Supabase conectado.");
      exigeSb();
      const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: location.href.split("#")[0] });
      if (error) throw error;
    },

    async equipe() {
      if (REAL) { exigeSb(); const { data, error } = await sb.from("equipe").select("*").order("papel").order("nome"); if (error) throw error; return data; }
      return demoEquipe().map(({ senha, ...e }) => ({ ...e, tem_senha: !!senha }));
    },

    /* dono adiciona alguém; com senha, a conta já fica pronta para usar */
    async adicionarPessoa({ nome, email, papel, senha }) {
      email = String(email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("E-mail inválido.");
      if (!senha || senha.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
      if (REAL) {
        exigeSb();
        const { error } = await sb.from("equipe").insert({ email, nome, papel, criado_por: (Store.sessaoAtual || {}).email });
        if (error) throw new Error(/duplicate/i.test(error.message) ? "Esse e-mail já está na equipe." : /row-level/i.test(error.message) ? "Só o dono pode adicionar pessoas." : error.message);
        if (senha) {
          // cliente separado para não deslogar o dono
          const aux = window.supabase.createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "wf-aux" } });
          const { data, error: e2 } = await aux.auth.signUp({ email, password: senha });
          if (e2) {
            if (/already registered/i.test(e2.message)) return { aviso: "Essa pessoa já tinha conta: ela entra com a senha que já usa." };
            await sb.from("equipe").delete().eq("email", email);
            throw new Error("A conta não foi criada: " + e2.message);
          }
          if (data && data.user && !data.session) return { aviso: "Conta criada. Ela precisa confirmar pelo link que chegou no e-mail antes do primeiro login." };
        }
        return {};
      }
      const eq = demoEquipe();
      if (eq.some(e => e.email === email)) throw new Error("Esse e-mail já está na equipe.");
      eq.push({ email, nome, papel, senha: senha || null }); ls.set(LS_E, eq); return {};
    },

    async alterarPapel(email, papel) {
      if (REAL) { exigeSb(); const { data, error } = await sb.from("equipe").update({ papel }).eq("email", email).select(); if (error) throw error; if (!data.length) throw new Error("Não foi possível alterar."); return; }
      const eq = demoEquipe(), m = eq.find(e => e.email === email); m.papel = papel; ls.set(LS_E, eq);
    },

    async removerPessoa(email) {
      if (REAL) { exigeSb(); const { data, error } = await sb.from("equipe").delete().eq("email", email).select(); if (error) throw error; if (!data.length) throw new Error("Não foi possível remover."); return; }
      ls.set(LS_E, demoEquipe().filter(e => e.email !== email));
    }
  };

  /* ---------- utilidades compartilhadas ---------- */
  Store.GARANTIA_SEMINOVO = GARANTIA_SEMINOVO;
  Store.util = {
    brl(v) { return v == null || v === "" ? "" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); },
    foto(src, base = "") { if (!src) return ""; return /^(https?:|data:|blob:)/.test(src) ? src : base + src; },
    // miniatura leve (cards e listas); cai na foto grande se não existir
    mini(src, base = "") {
      if (!src || /^(data:|blob:)/.test(src)) return Store.util.foto(src, base);
      if (/^https?:/.test(src) && !src.includes("/storage/v1/object/public/fotos/")) return src;
      return Store.util.foto(src.replace(/\.(webp|jpg|jpeg|png)(\?.*)?$/i, "-p.$1$2"), base);
    },
    nome(p) { return [p.modelo, p.armazenamento].filter(Boolean).join(" "); },
    esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
    zap(numero) { const d = String(numero || "").replace(/\D/g, ""); if (!d) return ""; return d.length <= 11 ? "55" + d : d; }
  };

  window.WFStore = Store;
})();

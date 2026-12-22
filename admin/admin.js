(function () {
  const S = window.WFStore, U = S.util, BASE = "../";
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  let produtos = [], equipe = [], eu = null, filtro = { st: "", mc: "", busca: "" }, editando = null, fotos = [], enviando = 0, modo = "entrar";

  const MODELOS = {
    Apple: ["iPhone 11","iPhone 11 Pro","iPhone 11 Pro Max","iPhone SE (3ª geração)","iPhone 12","iPhone 12 mini","iPhone 12 Pro","iPhone 12 Pro Max",
      "iPhone 13","iPhone 13 mini","iPhone 13 Pro","iPhone 13 Pro Max","iPhone 14","iPhone 14 Plus","iPhone 14 Pro","iPhone 14 Pro Max",
      "iPhone 15","iPhone 15 Plus","iPhone 15 Pro","iPhone 15 Pro Max","iPhone 16e","iPhone 16","iPhone 16 Plus","iPhone 16 Pro","iPhone 16 Pro Max",
      "iPhone 17","iPhone Air","iPhone 17 Pro","iPhone 17 Pro Max"],
    Xiaomi: ["Redmi A5","Redmi 14C","Redmi 15C","Redmi 15","Redmi Note 13","Redmi Note 13 Pro","Redmi Note 14","Redmi Note 14 Pro","Redmi Note 14 Pro+",
      "Redmi Note 15","Redmi Note 15 Pro","Redmi Note 15 Pro+","POCO C75","POCO M7","POCO X6 Pro","POCO X7","POCO X7 Pro","POCO F7","POCO F7 Pro",
      "Xiaomi 14T","Xiaomi 14T Pro","Xiaomi 15","Xiaomi 15 Ultra","Xiaomi 15T","Xiaomi 15T Pro"]
  };
  const SUGESTOES_ACE = {
    "Fone": ["AirPods 4","AirPods Pro 2","EarPods USB-C","EarPods Lightning","Redmi Buds 6","Redmi Buds 6 Play","JBL Tune 520BT","Fone Bluetooth"],
    "Carregador": ["Carregador 20W USB-C","Carregador 35W USB-C duplo","Carregador Xiaomi 33W","Carregador Xiaomi 67W","Carregador MagSafe","Carregador veicular USB-C"],
    "Cabo": ["Cabo USB-C para Lightning 1m","Cabo USB-C para USB-C 1m","Cabo USB-C para USB-C 2m","Cabo USB para Lightning","Cabo USB para USB-C"],
    "Cases": ["Case transparente","Case de silicone","Case anti-impacto","Case colorida","Case carteira"],
    "Cases Premium": ["Case MagSafe transparente","Case MagSafe de silicone","Case de couro","Case anti-impacto premium","Case com proteção de câmera"],
    "Película": ["Película 3D","Película de privacidade","Película de câmera"],
    "Caixa de som": ["JBL Go 4","JBL Clip 5","JBL Flip 6","JBL Charge 5","Xiaomi Sound Pocket"],
    "Microfone": ["Microfone de lapela sem fio","Microfone de lapela USB-C","Microfone de lapela Lightning"],
    "Smartwatch": ["Apple Watch SE","Apple Watch Series 10","Redmi Watch 5","Xiaomi Smart Band 9"],
    "Power bank": ["Power bank 10.000mAh","Power bank 20.000mAh","Bateria MagSafe"],
    "Suporte": ["Suporte veicular","Suporte de mesa","Tripé com controle"],
    "Outro": []
  };
  const CORES = ["Preto","Branco","Azul","Rosa","Verde","Amarelo","Roxo","Vermelho","Cinza","Prateado","Dourado","Lilás","Meia-noite","Estelar","Grafite",
    "Titânio Natural","Titânio Preto","Titânio Branco","Titânio Azul","Titânio Deserto","Ultramarino","Laranja Cósmico","Azul Névoa","Azul Profundo"];

  /* ---------- utilidades ---------- */
  // cases ficam no banco como acessório (tipo "Cases" / "Cases Premium"), mas têm aba própria
  const grupo = p => p.categoria !== "acessorio" ? "celular" : /^Cases/.test(p.tipo || "") ? "case" : "acessorio";
  function toast(msg, erro) {
    const t = $("#toast"); t.textContent = msg; t.className = "toast" + (erro ? " erro" : ""); t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, erro ? 5000 : 2600);
  }
  const num = v => { if (v == null || String(v).trim() === "") return null; const n = Number(String(v).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isNaN(n) ? null : n; };
  const int = v => { const n = parseInt(v, 10); return isNaN(n) ? null : n; };
  const msgErro = e => (e && e.message) || "Algo deu errado. Tente de novo.";
  const ehDono = () => eu && eu.papel === "dono";
  const nomeDe = email => { const m = equipe.find(e => e.email === email); return m ? (m.nome || m.email) : email; };
  function confirmar(titulo, texto, botao = "Confirmar") {
    return new Promise(ok => {
      const d = $("#dlgConfirma");
      d.querySelector("h3").textContent = titulo; d.querySelector("p").textContent = texto || ""; d.querySelector('[data-r="1"]').textContent = botao;
      d.hidden = false;
      d.onclick = e => { const b = e.target.closest("[data-r]"); const fim = v => { d.hidden = true; d.onclick = null; ok(v); }; if (b) fim(b.dataset.r === "1"); else if (e.target === d) fim(false); };
    });
  }

  /* ---------- login (contas são criadas pelo dono na aba Equipe) ---------- */
  $("#fLogin").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = $("#lBotao");
    $("#erroLogin").hidden = true; $("#okLogin").hidden = true;
    btn.disabled = true; btn.textContent = "Entrando…";
    try { const r = await S.entrar($("#lEmail").value, $("#lSenha").value); e.target.reset(); entrarNoPainel(r); }
    catch (err) { $("#erroLogin").textContent = msgErro(err); $("#erroLogin").hidden = false; }
    finally { btn.disabled = false; btn.textContent = "Entrar"; }
  });
  $("#btnSair").addEventListener("click", async () => { await S.sair(); location.reload(); });

  async function iniciar() {
    if (!S.real) { $("#avisoDemo").hidden = false; $("#faixaDemo").hidden = false; $("#senhaDemo").textContent = (window.WF_CONFIG || {}).SENHA_DEMO || "wf2026"; }
    let p = null;
    try { p = await S.perfil(); } catch (e) { console.warn(e); }
    const link = S.linkSenha;
    if (link && link.startsWith("erro:")) {
      $("#telaLogin").hidden = false;
      $("#erroLogin").textContent = "O link do e-mail expirou ou já foi usado. Peça ao dono da loja um novo convite.";
      $("#erroLogin").hidden = false; return;
    }
    // veio pelo link do e-mail (convite ou redefinição): primeiro cria a senha
    if (link && p && p.papel) {
      $("#telaSenha").hidden = false;
      $("#nsSub").textContent = `Olá${p.nome ? ", " + p.nome.split(" ")[0] : ""}! Crie a senha que você vai usar para entrar no painel (${p.email}).`;
      $("#fNovaSenha").onsubmit = async e => {
        e.preventDefault();
        const a = $("#nsSenha").value, b = $("#nsSenha2").value, btn = $("#nsBotao");
        $("#nsErro").hidden = true;
        if (a !== b) { $("#nsErro").textContent = "As senhas não são iguais."; $("#nsErro").hidden = false; return; }
        btn.disabled = true; btn.textContent = "Salvando…";
        try { await S.trocarSenha(a); $("#telaSenha").hidden = true; try { history.replaceState(null, "", location.pathname); } catch (x) {} toast("Senha criada!"); entrarNoPainel(p); }
        catch (err) { $("#nsErro").textContent = msgErro(err); $("#nsErro").hidden = false; }
        finally { btn.disabled = false; btn.textContent = "Salvar senha e entrar"; }
      };
      return;
    }
    if (p && p.papel) entrarNoPainel(p);
    else { if (p && S.real) await S.sair(); $("#telaLogin").hidden = false; }
  }

  async function entrarNoPainel(perfil) {
    eu = perfil; S.sessaoAtual = perfil;
    $("#telaLogin").hidden = true; $("#telaPainel").hidden = false;
    $$(".so-dono").forEach(el => el.hidden = !ehDono());
    $("#quem").innerHTML = `<b>${U.esc((perfil.nome || perfil.email).split(" ")[0])}</b><span class="papel ${perfil.papel}">${perfil.papel === "dono" ? "Dono" : "Funcionário"}</span>`;
    $("#minhaConta").textContent = `${perfil.nome ? perfil.nome + " · " : ""}${perfil.email} · ${perfil.papel === "dono" ? "Dono" : "Funcionário"}`;
    await Promise.all([carregarEquipe(), carregar()]);
    if (ehDono()) carregarConfig();
  }

  /* ---------- abas ---------- */
  $$(".aba").forEach(b => b.addEventListener("click", () => {
    $$(".aba").forEach(x => x.classList.toggle("ativo", x === b));
    $("#abaEstoque").hidden = b.dataset.aba !== "estoque";
    $("#abaEquipe").hidden = b.dataset.aba !== "equipe";
    $("#abaConfig").hidden = b.dataset.aba !== "config";
    window.scrollTo(0, 0);
  }));

  /* ---------- estoque ---------- */
  async function carregar() {
    try { produtos = await S.listar({ todos: true }); render(); }
    catch (e) { toast("Erro ao carregar: " + msgErro(e), true); }
  }

  function render() {
    const conta = st => produtos.filter(p => p.status === st).reduce((s, p) => s + (p.quantidade || 1), 0);
    $("#stDisp").textContent = conta("disponivel");
    $("#stRes").textContent = conta("reservado");
    $("#stVend").textContent = conta("vendido");
    const valor = produtos.filter(p => p.status !== "vendido").reduce((s, p) => s + (+p.preco || 0) * (p.quantidade || 1), 0);
    $("#stValor").textContent = U.brl(valor).replace(",00", "");

    const q = filtro.busca.toLowerCase().trim();
    const l = produtos.filter(p => (!filtro.st || p.status === filtro.st) && (!filtro.mc || (filtro.mc === "acessorio" || filtro.mc === "case" ? grupo(p) === filtro.mc : grupo(p) === "celular" && (p.marca || "Apple") === filtro.mc)) &&
      (!q || [p.marca, p.modelo, p.tipo, p.compativel, p.armazenamento, p.cor, p.condicao].join(" ").toLowerCase().includes(q)));
    $("#listaVazia").hidden = l.length > 0;
    $("#lista").innerHTML = l.map(p => {
      const f = (p.fotos || [])[0];
      return `<div class="item ${p.status}" data-id="${p.id}">
        ${f ? `<img class="item-foto" data-acao="editar" src="${U.esc(U.mini(f, BASE))}" data-full="${U.esc(U.foto(f, BASE))}" alt="" loading="lazy" decoding="async" width="64" height="64">` : `<div class="item-foto" data-acao="editar"></div>`}
        <div class="item-info" data-acao="editar">
          <h3>${p.destaque ? `<svg class="estrela" viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="m12 2 3 6.6 7 .7-5.3 4.8 1.6 7L12 17.4 5.7 21.1l1.6-7L2 9.3l7-.7z"/></svg>` : ""}${U.esc(U.nome(p))}${p.categoria === "acessorio" ? `<span class="tag-ace">${U.esc(p.tipo || "Acessório")}</span>` : ""}</h3>
          <p>${U.esc([p.categoria === "acessorio" ? p.marca : "", p.cor, p.condicao, p.bateria != null && p.bateria !== "" ? "bateria " + p.bateria + "%" : "", p.quantidade > 1 ? p.quantidade + " un." : ""].filter(Boolean).join(" · "))}</p>
          <div class="item-preco">${p.preco ? U.brl(p.preco) : "Consulte"}</div>
          ${p.atualizado_por ? `<div class="quem-mexeu">por ${U.esc(nomeDe(p.atualizado_por))}</div>` : ""}
        </div>
        <div class="item-dir">
          <select class="st-sel ${p.status}" aria-label="Status">
            <option value="disponivel" ${p.status === "disponivel" ? "selected" : ""}>Disponível</option>
            <option value="reservado" ${p.status === "reservado" ? "selected" : ""}>Reservado</option>
            <option value="vendido" ${p.status === "vendido" ? "selected" : ""}>Vendido</option>
          </select>
          <span>
            <button class="ic" data-acao="duplicar" title="Duplicar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg></button>
            <button class="ic" data-acao="editar" title="Editar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m14 6 4 4"/></svg></button>
            <button class="ic" data-acao="excluir" title="Excluir"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
          </span>
        </div>
      </div>`;
    }).join("");
    $$("#lista img[data-full]").forEach(im => im.addEventListener("error", () => { if (im.src !== im.dataset.full) im.src = im.dataset.full; }, { once: true }));
  }

  $("#lista").addEventListener("click", e => {
    const el = e.target.closest("[data-acao]"); if (!el) return;
    const p = produtos.find(x => String(x.id) === el.closest(".item").dataset.id);
    if (el.dataset.acao === "editar") abrirForm(p);
    if (el.dataset.acao === "excluir") excluir(p);
    if (el.dataset.acao === "duplicar") {
      const copia = { ...p }; delete copia.id; delete copia.criado_em; delete copia.atualizado_por; copia.status = "disponivel"; copia.fotos = [...(p.fotos || [])];
      abrirForm(copia, true);
    }
  });
  $("#lista").addEventListener("change", async e => {
    if (!e.target.matches(".st-sel")) return;
    const id = e.target.closest(".item").dataset.id, st = e.target.value;
    try {
      const novo = await S.atualizar(id, { status: st });
      const i = produtos.findIndex(x => String(x.id) === id); produtos[i] = { ...produtos[i], ...novo, status: st }; render();
      toast(st === "vendido" ? "Vendido — saiu do catálogo" : st === "reservado" ? "Marcado como reservado" : "Disponível no catálogo");
    } catch (err) { toast(msgErro(err), true); carregar(); }
  });

  $("#aStatus").addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    if ("st" in b.dataset) { filtro.st = b.dataset.st; $$("#aStatus [data-st]").forEach(c => c.classList.toggle("ativo", c === b)); }
    else { filtro.mc = filtro.mc === b.dataset.mc ? "" : b.dataset.mc; $$("#aStatus [data-mc]").forEach(c => c.classList.toggle("ativo", c.dataset.mc === filtro.mc)); }
    render();
  });
  $("#aBusca").addEventListener("input", e => { filtro.busca = e.target.value; render(); });
  $("#btnNovo").addEventListener("click", () => abrirForm(null));

  async function excluir(p) {
    if (!(await confirmar(`Excluir "${U.nome(p)} ${p.cor || ""}"?`, "Se foi vendido, é melhor marcar como Vendido para manter o histórico.", "Excluir"))) return;
    try {
      await S.excluir(p.id);
      (p.fotos || []).forEach(u => S.removerFoto(u).catch(() => {}));
      if (!$("#gaveta").hidden) fecharForm(true);
      toast("Aparelho excluído"); carregar();
    } catch (err) { toast(msgErro(err), true); }
  }

  /* ---------- formulário ---------- */
  function setSeg(campo, valor) { $$(`.seg[data-campo="${campo}"] button`).forEach(b => b.classList.toggle("ativo", b.dataset.v === valor)); }
  function getSeg(campo) { const b = $(`.seg[data-campo="${campo}"] button.ativo`); return b ? b.dataset.v : null; }
  function listaModelos(marca) { $("#dlModelos").innerHTML = (MODELOS[marca] || []).map(m => `<option value="${m}">`).join(""); $("#gModelo").placeholder = marca === "Xiaomi" ? "Redmi Note 14 Pro" : "iPhone 15 Pro Max"; }
  function listaAce(tipo) { const l = SUGESTOES_ACE[tipo] || []; $("#dlModelos").innerHTML = l.map(m => `<option value="${m}">`).join(""); $("#gModelo").placeholder = l[0] || "Nome do produto"; }
  // celular x acessório: troca os campos do formulário
  function aplicarCategoria(cat) {
    $("#gaveta").dataset.cat = cat;
    $("#gModeloLbl").textContent = cat === "acessorio" ? "Nome do produto *" : cat === "case" ? "Nome da case *" : "Modelo *";
    $("#gCompatLbl").textContent = cat === "case" ? "Para qual celular" : "Compatível com";
    $("#gCompat").placeholder = cat === "case" ? "iPhone 16 Pro" : "iPhone 15 / USB-C…";
    if (cat === "acessorio") listaAce(getSeg("tipo")); else if (cat === "case") listaAce(getSeg("linha") || "Cases"); else listaModelos(getSeg("marca") || "Apple");
  }
  $$(".seg[data-campo]").forEach(seg => seg.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (seg.dataset.campo === "armazenamento" && b.classList.contains("ativo")) { b.classList.remove("ativo"); return; }
    setSeg(seg.dataset.campo, b.dataset.v);
    if (seg.dataset.campo === "marca") listaModelos(b.dataset.v);
    if (seg.dataset.campo === "tipo" || seg.dataset.campo === "linha") listaAce(b.dataset.v);
    if (seg.dataset.campo === "categoria") {
      if (b.dataset.v === "case" && !getSeg("linha")) setSeg("linha", "Cases");
      aplicarCategoria(b.dataset.v); garantiaPadrao(getSeg("condicao"));
      if (b.dataset.v !== "celular" && !editando) setSeg("condicao", "Novo"), garantiaPadrao("Novo");
    }
    if (seg.dataset.campo === "condicao") garantiaPadrao(b.dataset.v);
  }));

  // seminovo já vem com 6 meses de garantia da loja (dá para mudar)
  function garantiaPadrao(cond) {
    const g = $("#gGar"), G = S.GARANTIA_SEMINOVO, atual = g.value.trim();
    if (getSeg("categoria") !== "celular") { if (atual === G) g.value = ""; return; }
    if (cond === "Seminovo" && (!atual || atual === "3 meses de garantia da loja")) g.value = G;
    else if (cond !== "Seminovo" && atual === G) g.value = "";
  }

  function abrirForm(p, duplicando) {
    editando = p && !duplicando ? p : null;
    $("#fProd").reset();
    const novoAce = !p && (filtro.mc === "acessorio" || filtro.mc === "case");
    const d = p || (novoAce
      ? { categoria: "acessorio", tipo: filtro.mc === "case" ? "Cases" : null, marca: "", condicao: "Novo", status: "disponivel", parcelas: 12, quantidade: 1, fotos: [] }
      : { categoria: "celular", marca: filtro.mc || "Apple", condicao: "Seminovo", garantia: S.GARANTIA_SEMINOVO, status: "disponivel", parcelas: 12, quantidade: 1, fotos: [] });
    const cat = grupo(d);
    $("#gModelo").value = d.modelo || ""; $("#gCor").value = d.cor || "";
    $("#gPreco").value = d.preco != null ? String(d.preco).replace(".", ",") : "";
    $("#gPrecoDe").value = d.preco_antigo != null ? String(d.preco_antigo).replace(".", ",") : "";
    $("#gBat").value = d.bateria ?? ""; $("#gParc").value = d.parcelas ?? ""; $("#gGar").value = d.garantia || "";
    $("#gQtd").value = d.quantidade ?? 1; $("#gDesc").value = d.descricao || ""; $("#gDest").checked = !!d.destaque;
    setSeg("categoria", cat); setSeg("tipo", cat === "acessorio" ? (d.tipo || "") : ""); setSeg("linha", cat === "case" ? d.tipo : "Cases");
    setSeg("marca", cat === "celular" ? (d.marca || "Apple") : "Apple");
    $("#gMarcaAce").value = cat !== "celular" ? (d.marca || "") : ""; $("#gCompat").value = d.compativel || "";
    setSeg("armazenamento", d.armazenamento || ""); setSeg("condicao", d.condicao || "Seminovo"); setSeg("status", d.status || "disponivel");
    aplicarCategoria(cat);
    fotos = [...(d.fotos || [])]; renderFotos();
    $("#gTitulo").textContent = editando ? "Editar" : duplicando ? "Duplicar" : "Cadastrar";
    $("#gExcluir").hidden = !editando;
    $("#gQuem").textContent = editando && editando.atualizado_por ? "Última alteração por " + nomeDe(editando.atualizado_por) + (editando.atualizado_em ? " em " + new Date(editando.atualizado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "") : "";
    $("#gaveta").hidden = false; document.body.classList.add("travado");
    $(".gaveta-corpo").scrollTop = 0;
  }
  function fecharForm(forcar) { if (enviando && !forcar) { toast("Aguarde as fotos terminarem de enviar"); return; } $("#gaveta").hidden = true; document.body.classList.remove("travado"); }
  $$("#gaveta [data-fechar]").forEach(el => el.addEventListener("click", () => fecharForm()));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#gaveta").hidden) fecharForm(); });

  function renderFotos() {
    $("#gFotos").innerHTML = fotos.map((f, i) => {
      const env = f.startsWith("enviando:");
      return `<div class="foto-mini ${i === 0 ? "capa" : ""} ${env ? "enviando" : ""}" data-i="${i}">
        <img src="${U.esc(env ? f.slice(9) : U.mini(f, BASE))}" data-full="${U.esc(env ? "" : U.foto(f, BASE))}" alt="" decoding="async">
        ${i === 0 ? `<span class="tag-capa">CAPA</span>` : ""}
        <div class="fm-acoes">
          ${i > 0 ? `<button type="button" data-f="capa" title="Usar como capa"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="m12 2 3 6.6 7 .7-5.3 4.8 1.6 7L12 17.4 5.7 21.1l1.6-7L2 9.3l7-.7z"/></svg></button>` : ""}
          <button type="button" data-f="remover" title="Remover"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
      </div>`;
    }).join("");
    $$("#gFotos img[data-full]").forEach(im => im.addEventListener("error", () => { if (im.dataset.full && im.src !== im.dataset.full) im.src = im.dataset.full; }, { once: true }));
  }
  $("#gFotos").addEventListener("click", e => {
    const b = e.target.closest("[data-f]"); if (!b) return;
    const i = +b.closest(".foto-mini").dataset.i;
    if (fotos[i].startsWith("enviando:")) return;
    if (b.dataset.f === "remover") fotos.splice(i, 1);
    if (b.dataset.f === "capa") fotos.unshift(fotos.splice(i, 1)[0]);
    renderFotos();
  });
  $("#gArquivo").addEventListener("change", async e => {
    const arquivos = [...e.target.files]; e.target.value = "";
    await Promise.all(arquivos.map(async arq => {
      const previa = "enviando:" + URL.createObjectURL(arq);
      fotos.push(previa); renderFotos(); enviando++;
      try { const url = await S.enviarFoto(arq); fotos[fotos.indexOf(previa)] = url; }
      catch (err) { fotos.splice(fotos.indexOf(previa), 1); toast("Foto não enviada: " + msgErro(err), true); }
      finally { enviando--; URL.revokeObjectURL(previa.slice(9)); renderFotos(); }
    }));
  });

  $("#fProd").addEventListener("submit", async e => {
    e.preventDefault();
    if (enviando) { toast("Aguarde as fotos terminarem de enviar"); return; }
    const cat = getSeg("categoria") || "celular", ace = cat !== "celular";
    if (cat === "acessorio" && !getSeg("tipo")) { toast("Escolha o tipo de acessório", true); return; }
    const tipo = cat === "case" ? (getSeg("linha") || "Cases") : cat === "acessorio" ? getSeg("tipo") : null;
    if (!$("#gModelo").value.trim()) { toast(ace ? "Preencha o nome do produto" : "Preencha o modelo", true); $("#gModelo").focus(); return; }
    const bat = ace ? null : int($("#gBat").value);
    if (bat != null && (bat < 0 || bat > 100)) { toast("Bateria deve ser entre 0 e 100", true); return; }
    const dados = {
      categoria: ace ? "acessorio" : "celular", tipo, compativel: ace ? ($("#gCompat").value.trim() || null) : null,
      marca: ace ? $("#gMarcaAce").value.trim() : (getSeg("marca") || "Apple"), modelo: $("#gModelo").value.trim(),
      armazenamento: ace ? null : getSeg("armazenamento"), cor: $("#gCor").value.trim() || null,
      condicao: getSeg("condicao") || "Seminovo", status: getSeg("status") || "disponivel",
      preco: num($("#gPreco").value), preco_antigo: num($("#gPrecoDe").value), bateria: bat,
      parcelas: int($("#gParc").value), garantia: $("#gGar").value.trim() || null,
      quantidade: int($("#gQtd").value) ?? 1, descricao: $("#gDesc").value.trim() || null,
      destaque: $("#gDest").checked, fotos: fotos.filter(x => !x.startsWith("enviando:"))
    };
    if (editando) dados.id = editando.id;
    const btn = $("#gSalvar"); btn.disabled = true; btn.textContent = "Salvando…";
    try {
      const antigas = editando ? (editando.fotos || []).filter(x => !dados.fotos.includes(x)) : [];
      await S.salvar(dados);
      antigas.forEach(u => S.removerFoto(u).catch(() => {}));
      fecharForm(true);
      toast(editando ? "Atualizado" : cat === "case" ? "Case cadastrada" : ace ? "Acessório cadastrado" : "Aparelho cadastrado");
      await carregar();
    } catch (err) { toast("Não salvou: " + msgErro(err), true); }
    finally { btn.disabled = false; btn.textContent = "Salvar"; }
  });
  $("#gExcluir").addEventListener("click", () => editando && excluir(editando));

  /* ---------- equipe ---------- */
  async function carregarEquipe() {
    try { equipe = await S.equipe(); } catch (e) { equipe = []; console.warn(e); }
    renderEquipe();
  }
  function renderEquipe() {
    const ord = [...equipe].sort((a, b) => (a.papel === "dono" ? 0 : 1) - (b.papel === "dono" ? 0 : 1) || (a.nome || "").localeCompare(b.nome || ""));
    $("#listaEquipe").innerHTML = ord.map(p => {
      const sou = eu && p.email === eu.email.toLowerCase();
      return `<div class="pessoa" data-email="${U.esc(p.email)}">
        <div class="avatar">${U.esc((p.nome || p.email).trim().charAt(0).toUpperCase())}</div>
        <div class="pessoa-info">
          <b>${U.esc(p.nome || "Sem nome")}${sou ? ' <span class="papel">você</span>' : ""}</b>
          <span>${U.esc(p.email)}</span>
          ${p.tem_senha === false ? "<small>Ainda não criou a senha</small>" : ""}
        </div>
        ${sou ? `<span class="papel ${p.papel}">${p.papel === "dono" ? "Dono" : "Funcionário"}</span>` : `
        <select data-papel aria-label="Acesso">
          <option value="funcionario" ${p.papel === "funcionario" ? "selected" : ""}>Funcionário</option>
          <option value="dono" ${p.papel === "dono" ? "selected" : ""}>Dono</option>
        </select>
        <button class="ic" data-remover title="Remover da equipe"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>`}
      </div>`;
    }).join("") || `<p class="ajuda">Ninguém ainda.</p>`;
  }
  $("#listaEquipe").addEventListener("change", async e => {
    if (!e.target.matches("[data-papel]")) return;
    const email = e.target.closest(".pessoa").dataset.email;
    try { await S.alterarPapel(email, e.target.value); toast("Acesso alterado"); carregarEquipe(); }
    catch (err) { toast(msgErro(err), true); carregarEquipe(); }
  });
  $("#listaEquipe").addEventListener("click", async e => {
    const b = e.target.closest("[data-remover]"); if (!b) return;
    const email = b.closest(".pessoa").dataset.email, p = equipe.find(x => x.email === email);
    if (!(await confirmar(`Remover ${p.nome || email}?`, "A pessoa perde o acesso ao painel na hora. Os aparelhos que ela cadastrou continuam.", "Remover"))) return;
    try { await S.removerPessoa(email); toast("Removido da equipe"); carregarEquipe(); } catch (err) { toast(msgErro(err), true); }
  });
  $("#pPapel").addEventListener("click", e => { const b = e.target.closest("button"); if (b) $$("#pPapel button").forEach(x => x.classList.toggle("ativo", x === b)); });

  $("#fPessoa").addEventListener("submit", async e => {
    e.preventDefault();
    const nome = $("#pNome").value.trim(), email = $("#pEmail").value.trim().toLowerCase(), senha = $("#pSenha").value.trim();
    const papel = ($("#pPapel button.ativo") || {}).dataset?.v || "funcionario";
    if (!nome) { toast("Coloque o nome", true); return; }
    if (senha.length < 6) { toast("A senha precisa ter pelo menos 6 caracteres", true); $("#pSenha").focus(); return; }
    const btn = $("#pBotao"); btn.disabled = true; btn.textContent = "Adicionando…";
    try {
      const r = await S.adicionarPessoa({ nome, email, papel, senha });
      const link = location.href.split("#")[0];
      const texto = `Olá, ${nome}! Seu acesso ao painel da WF Phone Store:\n\nLink: ${link}\nE-mail: ${email}\nSenha: ${senha}\n\nDepois de entrar, troque a senha em Conta.`;
      $("#acessoTexto").textContent = texto;
      $("#btnZapAcesso").href = "https://wa.me/?text=" + encodeURIComponent(texto);
      $("#acessoPronto").hidden = false;
      e.target.reset(); $$("#pPapel button").forEach(x => x.classList.toggle("ativo", x.dataset.v === "funcionario"));
      toast(r.aviso || (papel === "dono" ? "Dono adicionado" : "Funcionário adicionado"), !!r.aviso && /não foi/.test(r.aviso));
      carregarEquipe();
    } catch (err) { toast(msgErro(err), true); }
    finally { btn.disabled = false; btn.textContent = "Adicionar à equipe"; }
  });
  $("#btnCopiar").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#acessoTexto").textContent); toast("Acesso copiado"); }
    catch (e) { toast("Não deu para copiar — selecione o texto e copie", true); }
  });

  /* ---------- conta e loja ---------- */
  async function carregarConfig() {
    try { const c = await S.config(); $("#cZap").value = c.whatsapp || ""; $("#cInsta").value = c.instagram || ""; $("#cEnd").value = c.endereco || ""; $("#cAviso").value = c.aviso || ""; }
    catch (e) { console.warn(e); }
  }
  $("#fConfig").addEventListener("submit", async e => {
    e.preventDefault();
    try {
      await S.salvarConfig({ whatsapp: $("#cZap").value.trim(), instagram: $("#cInsta").value.trim().replace("@", ""), endereco: $("#cEnd").value.trim(), aviso: $("#cAviso").value.trim() });
      toast("Dados da loja salvos");
    } catch (err) { toast(msgErro(err), true); }
  });
  $("#fSenha").addEventListener("submit", async e => {
    e.preventDefault();
    try { await S.trocarSenha($("#novaSenha").value); e.target.reset(); toast("Senha alterada"); }
    catch (err) { toast(msgErro(err), true); }
  });

  iniciar();
})();

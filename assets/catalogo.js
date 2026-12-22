(function () {
  const S = window.WFStore, U = S.util;
  const $ = s => document.querySelector(s);
  let produtos = [], config = {}, filtro = { cat: "celular", tipo: "", marca: "", cond: "", busca: "", modelo: "", ordem: "", bateria: 0 };
  const ehAce = p => p.categoria === "acessorio";
  // cases ficam no banco como acessório (tipo "Cases" / "Cases Premium"), mas têm aba própria
  const grupo = p => !ehAce(p) ? "celular" : /^Cases/.test(p.tipo || "") ? "case" : "acessorio";
  const daCat = () => produtos.filter(p => grupo(p) === filtro.cat);
  // ordem em que os tipos de acessório aparecem nos filtros
  const TIPOS = ["Cases", "Cases Premium", "Fone", "Carregador", "Cabo", "Capinha", "Película", "Caixa de som", "Microfone", "Smartwatch", "Power bank", "Suporte", "Outro"];
  const plural = { "Cases": "Cases", "Cases Premium": "Cases Premium", "Fone": "Fones", "Carregador": "Carregadores", "Cabo": "Cabos", "Capinha": "Capinhas", "Película": "Películas", "Caixa de som": "Caixas de som", "Microfone": "Microfones", "Smartwatch": "Smartwatches", "Power bank": "Power banks", "Suporte": "Suportes", "Outro": "Outros" };
  // aparelho novo sem % informada conta como 100%
  const bat = p => (p.bateria != null && p.bateria !== "") ? +p.bateria : (p.condicao === "Novo" ? 100 : null);

  const BAT_COR = b => b >= 90 ? "var(--ok)" : b >= 80 ? "var(--alerta)" : "var(--erro)";

  function linkZap(msg) {
    const n = U.zap(config.whatsapp);
    if (!n) return "https://instagram.com/" + (config.instagram || "wfphonestore").replace("@", "");
    return "https://wa.me/" + n + "?text=" + encodeURIComponent(msg || "Olá! Vi o catálogo da WF Phone Store e queria tirar uma dúvida.");
  }
  function msgProduto(p) {
    const partes = [p.modelo, p.armazenamento, p.cor].filter(Boolean).join(" ");
    let m = `Olá! Vi no catálogo da WF e quero o *${partes}* (${p.condicao}`;
    if (p.bateria != null && p.bateria !== "") m += `, bateria ${p.bateria}%`;
    m += ")";
    if (p.preco) m += ` por ${U.brl(p.preco)}`;
    m += ". Ainda está disponível?";
    try { m += "\n\n" + location.href.split("#")[0].split("?")[0] + "#p-" + p.id; } catch (e) {}
    return m;
  }

  const msgReservado = p => msgProduto(p).replace("Ainda está disponível?", "Vi que está reservado — me avisa se liberar?");

  function precoHTML(p) {
    if (!p.preco) return `<div class="consulte">Consulte o valor</div>`;
    return (p.preco_antigo && +p.preco_antigo > +p.preco ? `<div class="de">${U.brl(p.preco_antigo)}</div>` : "") +
      `<div class="por">${U.brl(p.preco)}</div>` +
      (p.parcelas > 1 ? `<div class="parc">ou em até ${p.parcelas}x no cartão</div>` : "");
  }
  function badgesHTML(p) {
    const b = [`<span class="badge ${p.condicao === "Novo" ? "novo" : ""}">${U.esc(p.condicao)}</span>`];
    if (p.tipo === "Cases Premium") b.push(`<span class="badge premium">Premium</span>`);
    if (p.status === "reservado") b.push(`<span class="badge reservado">Reservado</span>`);
    else if (p.preco_antigo && p.preco && +p.preco_antigo > +p.preco) b.push(`<span class="badge oferta">Oferta</span>`);
    return b.join("");
  }
  function batHTML(b) {
    if (b == null || b === "") return "";
    return `<span class="bat"><i><b style="width:calc(${Math.max(8, b)}% - 2px);background:${BAT_COR(b)}"></b></i>Bateria ${b}%</span>`;
  }

  function garHTML(p) {
    const g = p.garantia || (p.condicao === "Seminovo" ? S.GARANTIA_SEMINOVO : "");
    if (!g) return "";
    return `<span class="gar"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v6c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>${U.esc(g.replace(/ da loja$/i, ""))}</span>`;
  }

  function filtrados() {
    const q = filtro.busca.trim().toLowerCase();
    const ace = filtro.cat !== "celular";
    let l = daCat().filter(p =>
      (ace ? (!filtro.tipo || p.tipo === filtro.tipo) && (filtro.cat !== "case" || !filtro.modelo || p.compativel === filtro.modelo) :
        (!filtro.marca || (p.marca || "Apple") === filtro.marca) &&
        (!filtro.cond || p.condicao === filtro.cond) &&
        (!filtro.modelo || p.modelo === filtro.modelo) &&
        (!filtro.bateria || (bat(p) != null && bat(p) >= filtro.bateria))) &&
      (!q || [p.marca, p.modelo, p.tipo, p.compativel, p.armazenamento, p.cor, p.condicao, p.descricao].join(" ").toLowerCase().includes(q)));
    if (filtro.ordem === "menor") l.sort((a, b) => (a.preco == null ? Infinity : +a.preco) - (b.preco == null ? Infinity : +b.preco));
    if (filtro.ordem === "maior") l.sort((a, b) => (b.preco == null ? -1 : +b.preco) - (a.preco == null ? -1 : +a.preco));
    if (filtro.ordem === "bateria") l.sort((a, b) => (bat(b) ?? -1) - (bat(a) ?? -1));
    if (filtro.ordem === "recentes") l.sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
    return l;
  }

  function preencherModelos() {
    const ehCase = filtro.cat === "case";
    const base = daCat().filter(p => ehCase || !filtro.marca || (p.marca || "Apple") === filtro.marca);
    const modelos = [...new Set(base.map(p => ehCase ? p.compativel : p.modelo).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    if (filtro.modelo && !modelos.includes(filtro.modelo)) filtro.modelo = "";
    $("#fModelo").hidden = !modelos.length;
    $("#fModelo").innerHTML = `<option value="">${ehCase ? "Para qual celular" : "Modelos"}</option>` + modelos.map(m => `<option ${m === filtro.modelo ? "selected" : ""}>${U.esc(m)}</option>`).join("");
  }

  function render() {
    const l = filtrados();
    const base = daCat(), cat = filtro.cat;
    const disp = base.filter(p => p.status === "disponivel").length;
    const T = {
      celular: ["celular disponível", "celulares disponíveis", "Estoque sendo atualizado", "Nenhum aparelho com esse filtro agora.", ""],
      case: ["case disponível", "cases disponíveis", "Cases sendo cadastradas", "Nenhuma case com esse filtro agora.", "As cases ainda estão sendo cadastradas. Pergunta no WhatsApp qual tem para o seu celular."],
      acessorio: ["acessório disponível", "acessórios disponíveis", "Acessórios sendo cadastrados", "Nenhum acessório com esse filtro agora.", "Os acessórios ainda estão sendo cadastrados. Pergunta no WhatsApp o que tem na loja."]
    }[cat];
    $("#contagem").textContent = base.length ? `${disp} ${disp === 1 ? T[0] : T[1]}` + (l.length !== base.length ? ` · mostrando ${l.length}` : "") : T[2];
    $("#vazioTxt").textContent = !base.length && T[4] ? T[4] : T[3];
    $("#vazio").hidden = l.length > 0;
    $("#grade").innerHTML = l.map((p, i) => {
      const f = (p.fotos || [])[0];
      const img = f
        ? `<img src="${U.esc(U.mini(f))}" data-full="${U.esc(U.foto(f))}" alt="${U.esc(U.nome(p) + " " + (p.cor || ""))}" width="520" height="520" decoding="async" ${i < 4 ? `fetchpriority="${i < 2 ? "high" : "auto"}"` : `loading="lazy"`}>`
        : `<div class="sem-foto"><img class="ok" src="assets/logo-mark.webp" alt="" style="width:40%;height:auto;opacity:.25;object-fit:contain"></div>`;
      return `<div class="card ${p.status}" data-id="${p.id}" role="button" tabindex="0" aria-label="Ver ${U.esc(U.nome(p))}">
        <div class="card-foto">${img}<div class="badges">${badgesHTML(p)}</div></div>
        <div class="card-info">
          <h3>${U.esc(U.nome(p))}</h3>
          <div class="sub">${U.esc(ehAce(p) ? [p.tipo, p.marca === "Outra" ? "" : p.marca, p.cor].filter(Boolean).join(" · ") : (p.cor || ""))}</div>
          ${ehAce(p) && p.compativel ? `<div class="sub-tipo">${grupo(p) === "case" ? "Para" : "Compatível:"} ${U.esc(p.compativel)}</div>` : ""}
          ${batHTML(p.bateria)}
          ${garHTML(p)}
          <div class="card-preco">${precoHTML(p)}</div>
          <a class="card-zap" href="${U.esc(linkZap(p.status === "reservado" ? msgReservado(p) : msgProduto(p)))}" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
            ${p.status === "reservado" ? "Avise-me" : "Quero esse"}
          </a>
        </div>
      </div>`;
    }).join("");
    // aparece suave quando carrega; se a miniatura não existir, usa a foto grande
    document.querySelectorAll("#grade .card-foto img[data-full]").forEach(im => {
      const ok = () => im.classList.add("ok");
      if (im.complete && im.naturalWidth) ok(); else im.addEventListener("load", ok, { once: true });
      im.addEventListener("error", () => { if (im.src !== im.dataset.full) im.src = im.dataset.full; else ok(); });
    });
  }

  /* pré-carrega a foto grande quando a pessoa encosta no card */
  const preCarregadas = new Set();
  function preCarregar(id) {
    const p = produtos.find(x => String(x.id) === String(id)); if (!p) return;
    (p.fotos || []).slice(0, 2).forEach(f => { const u = U.foto(f); if (!preCarregadas.has(u)) { preCarregadas.add(u); const i = new Image(); i.decoding = "async"; i.src = u; } });
  }

  function abrir(id) {
    const p = produtos.find(x => String(x.id) === String(id)); if (!p) return;
    const fotos = (p.fotos || []);
    $("#mFotos").innerHTML = fotos.length
      ? fotos.map((f, i) => `<img src="${U.esc(U.foto(f))}" style="background:#1b1b1f url('${U.esc(U.mini(f))}') center/cover" alt="${U.esc(U.nome(p))}" decoding="async" ${i ? 'loading="lazy"' : ""}>`).join("")
      : `<img src="assets/logo-mark.webp" alt="" style="object-fit:contain;padding:25%;opacity:.25">`;
    $("#mPontos").innerHTML = fotos.length > 1 ? fotos.map((_, i) => `<span class="${i ? "" : "ativo"}"></span>`).join("") : "";
    $("#mBadges").innerHTML = badgesHTML(p);
    $("#mTitulo").textContent = U.nome(p);
    $("#mSub").textContent = ehAce(p) ? [p.tipo, p.cor].filter(Boolean).join(" · ") : [p.marca === "Apple" ? "" : p.marca, p.cor].filter(Boolean).join(" · ");
    $("#mPreco").innerHTML = precoHTML(p);
    const ficha = [
      ["Tipo", ehAce(p) ? p.tipo : ""],
      ["Marca", p.marca === "Outra" ? "" : p.marca],
      [grupo(p) === "case" ? "Para o celular" : "Compatível com", ehAce(p) ? p.compativel : ""],
      ["Condição", p.condicao],
      ["Armazenamento", p.armazenamento],
      ["Cor", p.cor],
      ["Saúde da bateria", p.bateria != null && p.bateria !== "" ? p.bateria + "%" : ""],
      ["Garantia", p.garantia || (p.condicao === "Seminovo" ? S.GARANTIA_SEMINOVO : "")],
      ["Disponibilidade", p.status === "reservado" ? "Reservado" : (p.quantidade > 1 ? `${p.quantidade} unidades` : "Pronta entrega")]
    ].filter(x => x[1]);
    $("#mFicha").innerHTML = ficha.map(([k, v]) => `<li><span>${k}</span><span>${U.esc(v)}</span></li>`).join("");
    $("#mDesc").textContent = p.descricao || "";
    const z = $("#mZap");
    z.href = linkZap(p.status === "reservado" ? msgReservado(p) : msgProduto(p));
    z.lastChild.textContent = p.status === "reservado" ? " Me avise se liberar" : " Quero esse";
    $("#modal").hidden = false; document.body.classList.add("travado");
    $("#mFotos").scrollLeft = 0;
    try { history.replaceState(null, "", "#p-" + p.id); } catch (e) {}
  }
  function fechar() { $("#modal").hidden = true; document.body.classList.remove("travado"); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }

  function aplicarConfig() {
    if (config.aviso) $("#aviso").textContent = config.aviso;
    if (config.endereco) $("#endereco").textContent = config.endereco;
    const insta = (config.instagram || "wfphonestore").replace("@", "");
    ["#lnkInsta", "#lnkInsta2"].forEach(s => $(s).href = "https://instagram.com/" + insta);
    $("#lnkInsta2").textContent = "@" + insta;
    document.querySelectorAll("[data-zap]").forEach(a => { a.href = linkZap(a.dataset.msg); a.target = "_blank"; a.rel = "noopener"; });
  }

  /* eventos */
  const grade = $("#grade");
  grade.addEventListener("click", e => { if (e.target.closest(".card-zap")) return; const c = e.target.closest(".card[data-id]"); if (c) abrir(c.dataset.id); });
  grade.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".card[data-id]")) { e.preventDefault(); abrir(e.target.dataset.id); } });
  ["pointerenter", "touchstart", "focusin"].forEach(ev => grade.addEventListener(ev, e => { const c = e.target.closest && e.target.closest(".card[data-id]"); if (c) preCarregar(c.dataset.id); }, { passive: true, capture: true }));
  document.querySelectorAll("[data-fechar]").forEach(el => el.addEventListener("click", fechar));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) fechar(); });
  $("#mFotos").addEventListener("scroll", e => {
    const i = Math.round(e.target.scrollLeft / e.target.clientWidth);
    document.querySelectorAll("#mPontos span").forEach((s, j) => s.classList.toggle("ativo", i === j));
  }, { passive: true });
  $("#chips").addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    if ("tipo" in b.dataset) {
      filtro.tipo = b.dataset.tipo;
      document.querySelectorAll("#chipsAce .chip").forEach(c => c.classList.toggle("ativo", c === b));
    } else if ("marca" in b.dataset) {
      filtro.marca = b.dataset.marca;
      document.querySelectorAll("#chips [data-marca]").forEach(c => c.classList.toggle("ativo", c === b));
      preencherModelos();
    } else {
      filtro.cond = filtro.cond === b.dataset.cond ? "" : b.dataset.cond;
      document.querySelectorAll("#chips [data-cond]").forEach(c => c.classList.toggle("ativo", c.dataset.cond === filtro.cond));
    }
    render();
  });
  $("#busca").addEventListener("input", e => { filtro.busca = e.target.value; render(); });
  $("#fModelo").addEventListener("change", e => { filtro.modelo = e.target.value; render(); });
  $("#fOrdem").addEventListener("change", e => { filtro.ordem = e.target.value; render(); });
  $("#fBateria").addEventListener("change", e => { filtro.bateria = +e.target.value || 0; e.target.classList.toggle("ativo", !!filtro.bateria); render(); });

  /* troca entre Celulares e Acessórios */
  function montarFiltros() {
    const ace = filtro.cat !== "celular", ehCase = filtro.cat === "case", base = daCat();
    document.querySelectorAll("#cats .cat").forEach(c => c.classList.toggle("ativo", c.dataset.cat === filtro.cat));
    $("#chipsCel").hidden = ace; $("#chipsAce").hidden = !ace;
    $("#fModelo").hidden = ace && !ehCase;
    // condição e marca: só mostra o que existe no estoque
    document.querySelectorAll("#chipsCel [data-cond]").forEach(c => c.hidden = !base.some(p => p.condicao === c.dataset.cond));
    const marcas = new Set(base.map(p => p.marca || "Apple"));
    document.querySelectorAll("#chipsCel [data-marca]").forEach(c => { if (c.dataset.marca) c.hidden = !marcas.has(c.dataset.marca); });
    // tipos de acessório que existem no estoque
    const tipos = [...new Set(base.map(p => p.tipo).filter(Boolean))].sort((a, b) => (TIPOS.indexOf(a) + 1 || 99) - (TIPOS.indexOf(b) + 1 || 99));
    const rot = t => ehCase ? (t === "Cases Premium" ? "✦ Premium" : "Normais") : (plural[t] || t);
    $("#chipsAce").innerHTML = tipos.length ? `<button class="chip ${filtro.tipo ? "" : "ativo"}" data-tipo="">${ehCase ? "Todas" : "Todos"}</button>` + tipos.map(t => `<button class="chip ${filtro.tipo === t ? "ativo" : ""} ${t === "Cases Premium" ? "chip-premium" : ""}" data-tipo="${U.esc(t)}">${U.esc(rot(t))}</button>`).join("") : "";
    // bateria só para celulares que tenham a % informada
    const temBat = !ace && base.some(p => p.bateria != null && p.bateria !== "");
    $("#fBateria").hidden = !temBat;
    const ord = [["", "Ordenar"], ["menor", "Menor preço"], ["maior", "Maior preço"], ["recentes", "Chegaram agora"]];
    if (temBat) ord.push(["bateria", "Bateria ↓"]);
    if (!ord.some(o => o[0] === filtro.ordem)) filtro.ordem = "";
    $("#fOrdem").innerHTML = ord.map(([v, t]) => `<option value="${v}" ${v === filtro.ordem ? "selected" : ""}>${t}</option>`).join("");
    if (!ace || ehCase) preencherModelos();
  }
  $("#cats").addEventListener("click", e => {
    const b = e.target.closest(".cat"); if (!b || b.dataset.cat === filtro.cat) return;
    filtro = { ...filtro, cat: b.dataset.cat, tipo: "", marca: "", cond: "", modelo: "", bateria: 0 };
    document.querySelectorAll("#chipsCel .chip").forEach(c => c.classList.toggle("ativo", c.dataset.marca === ""));
    $("#fBateria").value = ""; $("#fBateria").classList.remove("ativo");
    montarFiltros(); render();
  });

  async function iniciar() {
    const [rc, rp] = await Promise.allSettled([S.config(), S.listar()]);
    config = rc.status === "fulfilled" ? rc.value : {}; aplicarConfig();
    if (rp.status !== "fulfilled") { console.error(rp.reason); $("#contagem").textContent = "Não foi possível carregar o estoque agora."; $("#grade").innerHTML = ""; return; }
    produtos = rp.value;
    // link de um produto (#p-...) ou #acessorios abre direto na aba certa
    const m = location.hash.match(/^#p-(.+)$/);
    const alvo = m && produtos.find(x => String(x.id) === m[1]);
    if (alvo) filtro.cat = grupo(alvo);
    else if (location.hash === "#acessorios") filtro.cat = "acessorio";
    else if (location.hash === "#cases") filtro.cat = "case";
    montarFiltros(); render();
    if (alvo) abrir(alvo.id);
  }
  iniciar();
})();

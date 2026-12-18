(function () {
  const S = window.WFStore, U = S.util;
  const $ = s => document.querySelector(s);
  let produtos = [], config = {}, filtro = { marca: "", cond: "", busca: "", modelo: "", ordem: "", bateria: 0 };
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
    let m = `Olá! Vi no catálogo o *${partes}* (${p.condicao})`;
    if (p.preco) m += ` por ${U.brl(p.preco)}`;
    return m + ". Ainda está disponível?";
  }

  function precoHTML(p) {
    if (!p.preco) return `<div class="consulte">Consulte o valor</div>`;
    return (p.preco_antigo && +p.preco_antigo > +p.preco ? `<div class="de">${U.brl(p.preco_antigo)}</div>` : "") +
      `<div class="por">${U.brl(p.preco)}</div>` +
      (p.parcelas > 1 ? `<div class="parc">ou em até ${p.parcelas}x no cartão</div>` : "");
  }
  function badgesHTML(p) {
    const b = [`<span class="badge ${p.condicao === "Novo" ? "novo" : ""}">${U.esc(p.condicao)}</span>`];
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
    let l = produtos.filter(p =>
      (!filtro.marca || (p.marca || "Apple") === filtro.marca) &&
      (!filtro.cond || p.condicao === filtro.cond) &&
      (!filtro.modelo || p.modelo === filtro.modelo) &&
      (!filtro.bateria || (bat(p) != null && bat(p) >= filtro.bateria)) &&
      (!q || [p.marca, p.modelo, p.armazenamento, p.cor, p.condicao, p.descricao].join(" ").toLowerCase().includes(q)));
    if (filtro.ordem === "menor") l.sort((a, b) => (a.preco == null ? Infinity : +a.preco) - (b.preco == null ? Infinity : +b.preco));
    if (filtro.ordem === "maior") l.sort((a, b) => (b.preco == null ? -1 : +b.preco) - (a.preco == null ? -1 : +a.preco));
    if (filtro.ordem === "bateria") l.sort((a, b) => (bat(b) ?? -1) - (bat(a) ?? -1));
    if (filtro.ordem === "recentes") l.sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)));
    return l;
  }

  function preencherModelos() {
    const base = produtos.filter(p => !filtro.marca || (p.marca || "Apple") === filtro.marca);
    const modelos = [...new Set(base.map(p => p.modelo))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    if (filtro.modelo && !modelos.includes(filtro.modelo)) filtro.modelo = "";
    $("#fModelo").innerHTML = `<option value="">Modelos</option>` + modelos.map(m => `<option ${m === filtro.modelo ? "selected" : ""}>${U.esc(m)}</option>`).join("");
  }

  function render() {
    const l = filtrados();
    const disp = produtos.filter(p => p.status === "disponivel").length;
    $("#contagem").textContent = produtos.length
      ? `${disp} ${disp === 1 ? "aparelho disponível" : "aparelhos disponíveis"}` + (l.length !== produtos.length ? ` · mostrando ${l.length}` : "")
      : "Estoque sendo atualizado";
    $("#vazio").hidden = l.length > 0;
    $("#grade").innerHTML = l.map((p, i) => {
      const f = (p.fotos || [])[0];
      const img = f
        ? `<img src="${U.esc(U.mini(f))}" data-full="${U.esc(U.foto(f))}" alt="${U.esc(U.nome(p) + " " + (p.cor || ""))}" width="520" height="520" decoding="async" ${i < 4 ? `fetchpriority="${i < 2 ? "high" : "auto"}"` : `loading="lazy"`}>`
        : `<div class="sem-foto"><img class="ok" src="assets/logo-mark.webp" alt="" style="width:40%;height:auto;opacity:.25;object-fit:contain"></div>`;
      return `<button class="card ${p.status}" data-id="${p.id}">
        <div class="card-foto">${img}<div class="badges">${badgesHTML(p)}</div></div>
        <div class="card-info">
          <h3>${U.esc(U.nome(p))}</h3>
          <div class="sub">${U.esc(p.cor || "")}</div>
          ${batHTML(p.bateria)}
          ${garHTML(p)}
          <div class="card-preco">${precoHTML(p)}</div>
        </div>
      </button>`;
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
    $("#mSub").textContent = [p.marca === "Apple" ? "" : p.marca, p.cor].filter(Boolean).join(" · ");
    $("#mPreco").innerHTML = precoHTML(p);
    const ficha = [
      ["Marca", p.marca],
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
    z.href = linkZap(p.status === "reservado" ? msgProduto(p).replace("Ainda está disponível?", "Vi que está reservado — me avisa se liberar?") : msgProduto(p));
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
  grade.addEventListener("click", e => { const c = e.target.closest(".card[data-id]"); if (c) abrir(c.dataset.id); });
  ["pointerenter", "touchstart", "focusin"].forEach(ev => grade.addEventListener(ev, e => { const c = e.target.closest && e.target.closest(".card[data-id]"); if (c) preCarregar(c.dataset.id); }, { passive: true, capture: true }));
  document.querySelectorAll("[data-fechar]").forEach(el => el.addEventListener("click", fechar));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#modal").hidden) fechar(); });
  $("#mFotos").addEventListener("scroll", e => {
    const i = Math.round(e.target.scrollLeft / e.target.clientWidth);
    document.querySelectorAll("#mPontos span").forEach((s, j) => s.classList.toggle("ativo", i === j));
  }, { passive: true });
  $("#chips").addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    if ("marca" in b.dataset) {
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

  async function iniciar() {
    const [rc, rp] = await Promise.allSettled([S.config(), S.listar()]);
    config = rc.status === "fulfilled" ? rc.value : {}; aplicarConfig();
    if (rp.status !== "fulfilled") { console.error(rp.reason); $("#contagem").textContent = "Não foi possível carregar o estoque agora."; $("#grade").innerHTML = ""; return; }
    produtos = rp.value;
    // esconde filtros que não existem no estoque
    document.querySelectorAll("#chips [data-cond]").forEach(c => c.hidden = !produtos.some(p => p.condicao === c.dataset.cond));
    const marcas = new Set(produtos.map(p => p.marca || "Apple"));
    document.querySelectorAll("#chips [data-marca]").forEach(c => { if (c.dataset.marca) c.hidden = !marcas.has(c.dataset.marca); });
    // filtro de bateria só aparece se algum aparelho tiver a % informada
    const temBat = produtos.some(p => p.bateria != null && p.bateria !== "");
    $("#fBateria").hidden = !temBat;
    if (!temBat) $("#fOrdem").querySelector('[value="bateria"]').remove();
    preencherModelos(); render();
    const m = location.hash.match(/^#p-(.+)$/); if (m) abrir(m[1]);
  }
  iniciar();
})();

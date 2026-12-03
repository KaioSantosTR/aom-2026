window.startApp = function (D) {
  "use strict";
  var STATUS = ["A fazer", "Em andamento", "Feito", "Decidir"];
  var NEXT = { "A fazer": "Em andamento", "Em andamento": "Feito", "Feito": "A fazer", "Decidir": "Feito" };
  var CLS = { "A fazer": "fazer", "Em andamento": "and", "Feito": "feito", "Decidir": "dec" };
  var LS = (function () {
    var mem = {};
    try {
      var s = window.localStorage; s.setItem("aom-t", "1"); s.removeItem("aom-t");
      return s;
    } catch (e) {
      return { getItem: function (k) { return mem[k] === undefined ? null : mem[k]; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };
    }
  })();
  var SS = (function () {
    var mem = {};
    try {
      var s = window.sessionStorage; s.setItem("aom-t", "1"); s.removeItem("aom-t");
      return s;
    } catch (e) {
      return { getItem: function (k) { return mem[k] === undefined ? null : mem[k]; }, setItem: function (k, v) { mem[k] = String(v); }, removeItem: function (k) { delete mem[k]; } };
    }
  })();
  var ICON = {
    inicio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    tarefas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/></svg>',
    equipe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14.2c2.3.3 4 2.1 4 4.8"/></svg>',
    cron: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    camisas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5 3.5 6.5 2 11l3.2 1.4L7 11v9.5h10V11l1.8 1.4L22 11l-1.5-4.5L15 3.5c-.6 1.6-1.6 2.5-3 2.5s-2.4-.9-3-2.5z"/></svg>',
    avisos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4a1 1 0 0 0 1 1h2l8 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M18.5 9a4 4 0 0 1 0 6"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

  var state = {
    view: "inicio", filtro: "pend", abertos: {},
    me: LS.getItem("aom-me") || "",
    tasks: [], momentos: D.momentos.slice(),
    modo: D.sync && D.sync.url ? "sync" : "local",
    ultimaSync: null, erroSync: false,
    salvos: {}, pend: {}, flashSalvo: 0
  };

  var byNome = {}, byRotulo = {};
  state.cont = {};
  function equipeAtual() {
    var ov = state.cont.equipe;
    if (!ov) return D.equipe;
    var bn = {}; D.equipe.forEach(function (p) { bn[p.nome] = p; });
    return ov.map(function (p) {
      var b = bn[p.nome] || {};
      return { nome: p.nome, rotulo: p.rotulo, completo: b.completo || p.rotulo, papel: p.papel || "", email: b.email || "", tel: b.tel || "", resp: p.resp || [] };
    });
  }
  function reindexar() {
    byNome = {}; byRotulo = {};
    equipeAtual().forEach(function (p) { byNome[p.nome] = p; byRotulo[p.rotulo] = p; });
  }
  function C(sec) {
    if (state.cont[sec] !== undefined) return state.cont[sec];
    return sec === "avisosFixos" ? (D.avisos || []) : D[sec];
  }
  function setCont(obj) {
    var ok = {};
    Object.keys(obj || {}).forEach(function (k) {
      var v = obj[k];
      if (k === "roteiro") { if (v && Array.isArray(v.fases)) ok[k] = v; }
      else if (k === "programa") { if (v && Array.isArray(v.itens)) ok[k] = v; }
      else if (k === "equipe" || k === "dias" || k === "regras" || k === "links" || k === "avisosFixos") { if (Array.isArray(v)) ok[k] = v; }
    });
    state.cont = ok; reindexar();
  }
  if (state.modo === "local") { try { setCont(JSON.parse(LS.getItem("aom-cont") || "{}")); } catch (e) {} }
  reindexar();
  state.pin = LS.getItem("aom-pin") || "";

  function $(id) { return document.getElementById(id); }
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function icon(name) { var s = h("span", { "class": "ic" }); s.innerHTML = ICON[name]; return s; }

  function toLabels(arr) { return arr.map(function (n) { return n === "Todos" ? "Todos" : (byNome[n] ? byNome[n].rotulo : n); }).join("; "); }
  function fromLabels(s) {
    return String(s || "").split(/[;,]/).map(function (x) { return x.trim(); }).filter(Boolean)
      .map(function (l) { return l === "Todos" ? "Todos" : (byRotulo[l] ? byRotulo[l].nome : l); });
  }
  function eu() { return state.me && state.me !== "_" && byNome[state.me] ? byNome[state.me] : null; }
  function nomeAdmin() { var e = eu(); return !!e && (D.admins || []).indexOf(e.nome) >= 0; }
  function admin() { return nomeAdmin() && (state.modo === "local" || !!state.pin); }
  function agoraTxt() {
    return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date());
  }

  function momentoPorRotulo(txt) {
    var t = String(txt || "").trim().toLowerCase();
    for (var i = 0; i < state.momentos.length; i++) {
      var m = state.momentos[i];
      if (m.rotulo.toLowerCase() === t || m.id === t) return m.id;
    }
    if (!t) return "antes";
    var novo = { id: "x" + state.momentos.length, rotulo: String(txt).trim(), curto: String(txt).trim() };
    state.momentos.splice(state.momentos.length - 1, 0, novo);
    return novo.id;
  }
  function rotuloMomento(id) {
    for (var i = 0; i < state.momentos.length; i++) if (state.momentos[i].id === id) return state.momentos[i].rotulo;
    return id;
  }

  function carregarBase() {
    state.avisos = [];
    if (state.modo === "local") { try { state.avisos = JSON.parse(LS.getItem("aom-avisos") || "[]"); } catch (e) {} }
    var over = {}, novas = [];
    var apagadas = [];
    try { var st = JSON.parse(LS.getItem("aom-local") || "{}"); over = st.over || {}; novas = st.novas || []; apagadas = st.apagadas || []; } catch (e) {}
    state.tasks = D.tarefas.filter(function (t) { return apagadas.indexOf(t.id) < 0; }).map(function (t) {
      var o = over[t.id] || {};
      return { id: t.id, quando: o.quando || t.quando, titulo: o.titulo || t.titulo, desc: o.desc !== undefined ? o.desc : t.desc, status: o.status || t.status,
        resp: o.resp || t.resp.slice(), sug: t.sug.slice(), res: o.res || [], adm: false, obs: o.obs || "", por: o.por || "", em: o.em || "" };
    }).concat(novas);
  }
  function salvarLocal(t) {
    var st = {};
    try { st = JSON.parse(LS.getItem("aom-local") || "{}"); } catch (e) {}
    st.over = st.over || {}; st.novas = st.novas || [];
    var idx = -1;
    st.novas.forEach(function (n, i) { if (n.id === t.id) idx = i; });
    if (idx >= 0) st.novas[idx] = t;
    else st.over[t.id] = { status: t.status, resp: t.resp, obs: t.obs, por: t.por, em: t.em, titulo: t.titulo, desc: t.desc, quando: t.quando };
    LS.setItem("aom-local", JSON.stringify(st));
  }

  function apagar(t) {
    if (state.modo === "local") {
      var st = {};
      try { st = JSON.parse(LS.getItem("aom-local") || "{}"); } catch (e) {}
      st.apagadas = (st.apagadas || []).concat([t.id]);
      st.novas = (st.novas || []).filter(function (n) { return n.id !== t.id; });
      LS.setItem("aom-local", JSON.stringify(st));
      state.tasks = state.tasks.filter(function (x) { return x !== t; });
      render(); toast("Tarefa apagada neste aparelho"); return;
    }
    enviar({ id: t.id, apagar: true, por: eu() ? eu().rotulo : "" }).then(function (r) {
      if (!r || !r.ok) throw new Error(r && r.erro || "falha");
      state.tasks = state.tasks.filter(function (x) { return x !== t; });
      render(); toast("Tarefa apagada");
    }).catch(function () { toast("Não consegui apagar. Tente de novo.", true); });
  }
  function usaPin() { return nomeAdmin() && !!state.pin; }
  function api(metodo, corpo) {
    var url = D.sync.url;
    if (metodo === "GET" && !usaPin()) return fetch(url + (url.indexOf("?") >= 0 ? "&" : "?") + "k=" + encodeURIComponent(D.sync.key)).then(function (r) { return r.json(); });
    corpo = corpo || {};
    if (metodo === "GET") corpo.ler = true;
    corpo.k = D.sync.key;
    if (usaPin()) corpo.pin = state.pin;
    return fetch(url, { method: "POST", body: JSON.stringify(corpo) }).then(function (r) { return r.json(); });
  }
  function status_(s) { return STATUS.indexOf(s) >= 0 ? s : "A fazer"; }
  function deLinhas(linhas) {
    return linhas.filter(function (r) { return r.titulo; }).map(function (r) {
      return { id: r.id, quando: momentoPorRotulo(r.quando), titulo: r.titulo, desc: r.desc || "", status: status_(r.status),
        resp: fromLabels(r.resp), sug: fromLabels(r.sug), res: fromLabels(r.res), adm: !!r.adm, obs: r.obs || "", por: r.por || "", em: r.em || "" };
    });
  }
  var sincronizando = false;
  state.salvando = 0; state.mudancas = 0; state.versaoScript = null;
  var VERSAO_SCRIPT = 9;
  function enviar(corpo) {
    state.salvando++; state.mudancas++; renderConn();
    var fim = function (ok) { state.salvando--; if (ok) marcarSalvo(); renderConn(); if (!state.salvando) setTimeout(sincronizar, 400); };
    return api("POST", corpo).then(function (r) { fim(r && r.ok); return r; }, function (e) { fim(false); throw e; });
  }
  function marcarSalvo() {
    state.flashSalvo = Date.now();
    setTimeout(renderConn, 4100);
  }
  function chaveTarefa(t) { return [t.status, t.resp.join(";"), t.res.join(";"), t.obs, t.titulo, t.desc, t.quando].join("|"); }
  function chaveCache() { return usaPin() ? "aom-cache-adm" : "aom-cache"; }
  function aplicarDados(r) {
    setCont(r.conteudo || {});
    state.tasks = deLinhas(r.linhas || []);
    state.avisos = (r.avisos || []).map(function (x) { x.custom = true; return x; });
    state.cam = r.camisetas || {};
    decifrarNovas();
  }
  function carregarCache() {
    try { var c = JSON.parse(SS.getItem(chaveCache()) || "null"); if (c && c.linhas) { aplicarDados(c); return true; } } catch (e) {}
    return false;
  }
  function tarefaPorId(id) { for (var i = 0; i < state.tasks.length; i++) if (state.tasks[i].id === id) return state.tasks[i]; return null; }
  function sincronizar() {
    if (state.modo !== "sync" || sincronizando) return Promise.resolve();
    sincronizando = true;
    var marca = state.mudancas;
    return api("GET").then(function (r) {
      if (r && r.erro === "pin") { state.pin = ""; LS.removeItem("aom-pin"); SS.removeItem("aom-cache-adm"); sincronizando = false; return sincronizar(); }
      if (!r || !r.ok) throw new Error("falha");
      state.versaoScript = r.versao || 0;
      if (state.salvando || marca !== state.mudancas) return;
      var antes = null, chave = chaveCache();
      if (state.dadosPlanilha && state.chaveDados === chave) {
        antes = {}; state.tasks.forEach(function (t) { antes[t.id] = chaveTarefa(t); });
      }
      aplicarDados(r);
      if (antes) state.tasks.forEach(function (t) {
        if (antes[t.id] !== chaveTarefa(t) && !state.pend[t.id]) state.salvos[t.id] = { em: Date.now(), por: t.por, meu: !!eu() && t.por === eu().rotulo };
      });
      state.dadosPlanilha = true; state.chaveDados = chave;
      try { SS.setItem(chaveCache(), JSON.stringify({ linhas: r.linhas, avisos: r.avisos || [], conteudo: r.conteudo || {}, camisetas: r.camisetas || {} })); } catch (e) {}
      state.ultimaSync = new Date(); state.erroSync = false;
      if (!sheetAberto() && !digitando()) render(); else renderBanner();
    }).catch(function () { state.erroSync = true; renderBanner(); renderConn(); })
      .then(function () { sincronizando = false; });
  }

  var toastT;
  function toast(msg, erro) {
    var t = $("toast"); t.textContent = msg; t.className = "toast" + (erro ? " erro" : ""); t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }

  function salvar(t, patch) {
    var antes = JSON.parse(JSON.stringify(t));
    Object.keys(patch).forEach(function (k) { t[k] = patch[k]; });
    var quem = eu() ? eu().rotulo : "";
    t.por = quem; t.em = agoraTxt();
    render();
    if (state.modo === "local") { salvarLocal(t); toast("Salvo neste aparelho"); return; }
    var corpo = { id: t.id, por: quem };
    if (patch.status !== undefined) corpo.status = patch.status;
    if (patch.resp !== undefined) corpo.resp = toLabels(patch.resp);
    if (patch.res !== undefined) corpo.res = toLabels(patch.res);
    if (patch.obs !== undefined) corpo.obs = patch.obs;
    if (patch.titulo !== undefined) corpo.titulo = patch.titulo;
    if (patch.desc !== undefined) corpo.desc = patch.desc;
    if (patch.quando !== undefined) corpo.quando = rotuloMomento(patch.quando);
    toast("Salvando...");
    state.pend[t.id] = true; delete state.salvos[t.id];
    enviar(corpo).then(function (r) {
      if (!r || !r.ok) { var er = new Error(r && r.erro || "falha"); er.r = r; throw er; }
      delete state.pend[t.id];
      state.salvos[t.id] = { em: Date.now(), por: quem, meu: true };
      if (r.linha) {
        var novo = deLinhas([r.linha])[0], alvo = tarefaPorId(t.id) || t;
        if (novo) Object.keys(novo).forEach(function (k) { alvo[k] = novo[k]; });
      }
      if (!sheetAberto()) render();
      toast("Salvo na planilha");
    }).catch(function (err) {
      delete state.pend[t.id];
      var alvo = tarefaPorId(t.id) || t;
      Object.keys(antes).forEach(function (k) { alvo[k] = antes[k]; });
      render();
      var m = err && err.message, r = err && err.r;
      if (m === "pin") { state.pin = ""; LS.removeItem("aom-pin"); render(); toast("O PIN de administrador não foi aceito. Entre de novo.", true); }
      else if (m === "permissao") toast("Só quem é responsável pela tarefa ou administrador pode fazer isso.", true);
      else if (m === "nao_gravou") toast("A planilha não gravou: " + ((r && r.campos) || []).join(", ") + ". Avise o Kaio.", true);
      else if (m === "excecao") toast("Erro na planilha: " + (r && r.detalhe || "desconhecido"), true);
      else toast("Não consegui salvar. Confira a internet e tente de novo.", true);
    });
  }

  function exigirNome(depois) {
    if (eu()) { depois(); return; }
    abrirNome(depois);
  }
  function ciclo(t) {
    exigirNome(function () {
      if (admin() || (meu(t) && !protegida(t) && t.status !== "Decidir")) salvar(t, { status: NEXT[t.status] });
      else { toast(protegida(t) ? "Tarefa de administrador." : t.status === "Decidir" ? "Esse ponto ainda precisa de decisão." : "Assuma a tarefa para atualizar o status."); abrirTarefa(t); }
    });
  }

  /* ---------- sheet (janela inferior) ---------- */
  function sheetAberto() { return !$("sheet").hidden; }
  function digitando() { var a = document.activeElement; return !!(a && a.tagName === "INPUT" && a.type === "search" && a.value); }
  function fecharSheet() { var s = $("sheet"); s.hidden = true; s.textContent = ""; document.body.classList.remove("noscroll"); }
  function abrirSheet(titulo, sub, corpo) {
    var s = $("sheet"); s.textContent = "";
    var box = h("div", { "class": "sheet-box", role: "dialog", "aria-modal": "true", "aria-label": titulo }, [
      h("div", { "class": "sheet-head" }, [
        h("div", null, [h("h2", { text: titulo }), sub ? h("p", { "class": "sheet-sub", text: sub }) : null]),
        h("button", { "class": "x", type: "button", "aria-label": "Fechar", text: "\u00d7", onclick: fecharSheet })
      ]),
      corpo
    ]);
    s.appendChild(box); s.hidden = false; document.body.classList.add("noscroll");
    s.onclick = function (e) { if (e.target === s) fecharSheet(); };
    box.scrollTop = 0;
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheetAberto()) fecharSheet(); });

  function abrirNome(depois) {
    var lista = h("div", { "class": "pick" });
    equipeAtual().forEach(function (p) {
      lista.appendChild(h("button", { type: "button", "class": "pick-item", onclick: function () {
        state.me = p.nome; LS.setItem("aom-me", p.nome); fecharSheet(); render();
        if (nomeAdmin() && state.modo === "sync" && !state.pin) { abrirPin(depois); return; }
        if (depois) depois(); else toast("Olá, " + p.nome + ".");
      } }, [h("b", { text: p.nome }), h("span", { text: p.papel })]));
    });
    lista.appendChild(h("button", { type: "button", "class": "pick-item ghost", onclick: function () {
      state.me = "_"; LS.setItem("aom-me", "_"); fecharSheet(); render(); toast("Modo só leitura. Escolha seu nome para editar.");
    } }, [h("b", { text: "Só quero ver" }), h("span", { text: "Sem editar nada" })]));
    abrirSheet("Quem é você?", "Assim a equipe sabe quem atualizou cada tarefa.", lista);
  }

  function abrirPin(depois, soAdmin) {
    var corpo = h("form", { "class": "form", autocomplete: "off" });
    corpo.appendChild(h("p", { "class": "muted", text: "Administradores criam e editam tarefas. Os demais só assumem tarefas e atualizam as suas." }));
    var pin = h("input", { type: "password", id: "f-pin", inputmode: "numeric", autocomplete: "off", placeholder: "PIN de administrador", "aria-label": "PIN de administrador" });
    var msg = h("p", { "class": "meta", role: "alert" });
    corpo.appendChild(pin); corpo.appendChild(msg);
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Agora não", onclick: function () { fecharSheet(); if (depois && !soAdmin) depois(); } }),
      h("button", { type: "submit", "class": "btn", text: "Entrar" })
    ]));
    corpo.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = pin.value.trim();
      if (!v) return;
      msg.textContent = "Verificando...";
      var antes = state.pin; state.pin = v;
      api("POST", { por: eu() ? eu().rotulo : "", ping: true }).then(function (r) {
        if (!r || !r.ok) throw new Error("pin");
        LS.setItem("aom-pin", v); fecharSheet(); render(); toast("Acesso de administrador liberado");
        if (depois) depois();
      }).catch(function () { state.pin = antes; msg.textContent = "PIN incorreto ou sem conexão. Tente de novo."; });
    });
    abrirSheet("Acesso de administrador", eu() ? eu().nome : null, corpo);
    setTimeout(function () { pin.focus(); }, 50);
  }

  function chipsResp(sel, semTodos) {
    var wrap = h("div", { "class": "chips" });
    function desenhar() {
      wrap.textContent = "";
      var nomes = equipeAtual().map(function (p) { return p.nome; });
      sel.forEach(function (n) { if (nomes.indexOf(n) < 0 && n !== "Todos") nomes.push(n); });
      if (!semTodos) nomes.push("Todos");
      nomes.forEach(function (n) {
        var on = sel.indexOf(n) >= 0;
        wrap.appendChild(h("button", { type: "button", "class": "chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", text: n, onclick: function () {
          var i = sel.indexOf(n); if (i >= 0) sel.splice(i, 1); else sel.push(n); desenhar();
        } }));
      });
    }
    desenhar();
    return wrap;
  }

  function abrirTarefa(t) {
    var adm = admin(), e = eu(), minha = meu(t);
    var prot = protegida(t);
    var pode = adm || (minha && !prot && t.status !== "Decidir");
    var draft = { status: t.status, resp: t.resp.slice(), res: t.res.slice() };
    var corpo = h("div", { "class": "form" });
    var tit, desc, quando;
    if (adm) {
      corpo.appendChild(h("label", { "class": "lbl", "for": "f-tit", text: "Tarefa" }));
      tit = h("input", { id: "f-tit", type: "text", maxlength: "120" }); tit.value = t.titulo; corpo.appendChild(tit);
      corpo.appendChild(h("label", { "class": "lbl", "for": "f-desc", text: "Descrição" }));
      desc = h("textarea", { id: "f-desc", rows: "3", maxlength: "300" }); desc.value = t.desc || ""; corpo.appendChild(desc);
      corpo.appendChild(h("label", { "class": "lbl", "for": "f-q", text: "Quando" }));
      quando = h("select", { id: "f-q" });
      state.momentos.forEach(function (m) { quando.appendChild(h("option", { value: m.id, text: m.rotulo })); });
      quando.value = t.quando; corpo.appendChild(quando);
    } else if (t.desc) corpo.appendChild(h("p", { "class": "desc", text: t.desc }));

    corpo.appendChild(h("label", { "class": "lbl", text: "Status" }));
    var seg = h("div", { "class": "seg" });
    function desenharSeg() {
      seg.textContent = "";
      STATUS.forEach(function (s) {
        if (!adm && s === "Decidir") return;
        seg.appendChild(h("button", { type: "button", "class": "seg-b s-" + CLS[s] + (draft.status === s ? " on" : ""), "aria-pressed": draft.status === s ? "true" : "false", text: s, onclick: function () { draft.status = s; desenharSeg(); } }));
      });
    }
    if (pode) { desenharSeg(); corpo.appendChild(seg); }
    else corpo.appendChild(h("p", { "class": "desc", text: t.status + (prot ? ". Só os administradores atualizam esta tarefa." : t.status === "Decidir" ? ". Esse ponto ainda precisa de uma decisão." : ". Para atualizar, assuma a tarefa.") }));

    corpo.appendChild(h("label", { "class": "lbl", text: "Responsável" }));
    var acoes = h("div", { "class": "mini" });
    if (adm) {
      var chips = chipsResp(draft.resp);
      corpo.appendChild(chips);
      if (!t.resp.length && t.sug.length) acoes.appendChild(h("button", { type: "button", "class": "link", text: "Usar a sugestão: " + t.sug.join(", "), onclick: function () {
        draft.resp.length = 0; t.sug.forEach(function (n) { draft.resp.push(n); });
        var novo = chipsResp(draft.resp); chips.replaceWith(novo); chips = novo;
      } }));
    } else {
      corpo.appendChild(h("p", { "class": "desc", text: t.resp.length ? t.resp.join(", ") : "Ninguém assumiu ainda." }));
      if (prot) acoes.appendChild(h("p", { "class": "meta", text: "Só os administradores alteram ou delegam esta tarefa." }));
      else if (!e) acoes.appendChild(h("button", { type: "button", "class": "btn", text: "Escolher meu nome para assumir", onclick: function () { abrirNome(function () { abrirTarefa(t); }); } }));
      else if (t.resp.indexOf("Todos") >= 0) { /* tarefa de todos */ }
      else if (t.resp.indexOf(e.nome) >= 0) acoes.appendChild(h("button", { type: "button", "class": "link", text: "Largar esta tarefa", onclick: function () {
        fecharSheet(); salvar(t, { resp: t.resp.filter(function (n) { return n !== e.nome; }) });
      } }));
      else if (!t.resp.length) acoes.appendChild(h("button", { type: "button", "class": "btn", text: "Assumir esta tarefa", onclick: function () {
        fecharSheet(); salvar(t, { resp: [e.nome] });
      } }));
      else {
        acoes.appendChild(h("button", { type: "button", "class": "btn", text: "Assumir junto com " + t.resp.join(", "), onclick: function () {
          fecharSheet(); salvar(t, { resp: t.resp.concat([e.nome]), res: t.res.filter(function (n) { return n !== e.nome; }) });
        } }));
        acoes.appendChild(h("button", { type: "button", "class": "link", text: "Assumir no lugar de " + t.resp.join(", "), onclick: function () {
          var res = t.resp.concat(t.res.filter(function (n) { return t.resp.indexOf(n) < 0; })).filter(function (n) { return n !== e.nome; });
          fecharSheet(); salvar(t, { resp: [e.nome], res: res });
        } }));
      }
    }
    corpo.appendChild(acoes);
    if (adm) {
      corpo.appendChild(h("label", { "class": "lbl", text: "Reserva (assume se o responsável não puder)" }));
      corpo.appendChild(chipsResp(draft.res, true));
    } else if (t.res.length) {
      corpo.appendChild(h("label", { "class": "lbl", text: "Reserva" }));
      corpo.appendChild(h("p", { "class": "desc", text: t.res.join(", ") + (e && t.res.indexOf(e.nome) >= 0 ? ". Você é a reserva: se o responsável não puder, assuma o posto." : "") }));
    }

    var obs;
    if (pode) {
      corpo.appendChild(h("label", { "class": "lbl", "for": "f-obs", text: "Observação" }));
      obs = h("textarea", { id: "f-obs", rows: "2", maxlength: "200", placeholder: "Opcional" }); obs.value = t.obs || "";
      corpo.appendChild(obs);
    } else if (t.obs) {
      corpo.appendChild(h("label", { "class": "lbl", text: "Observação" }));
      corpo.appendChild(h("p", { "class": "desc", text: t.obs }));
    }

    if (t.por) corpo.appendChild(h("p", { "class": "meta", text: "Última alteração: " + t.por + (t.em ? ", " + t.em : "") }));
    var botoes = [h("button", { type: "button", "class": "btn ghost", text: pode ? "Cancelar" : "Fechar", onclick: fecharSheet })];
    if (pode) botoes.push(h("button", { type: "button", "class": "btn", text: "Salvar", onclick: function () { salvarForm(false); } }));
    function salvarForm(seguir) {
      exigirNome(function () {
        var patch = {};
        if (draft.status !== t.status) patch.status = draft.status;
        if (adm) {
          if (draft.resp.join("|") !== t.resp.join("|")) patch.resp = draft.resp.slice();
          if (draft.res.join("|") !== t.res.join("|")) patch.res = draft.res.slice();
          var nt = tit.value.trim();
          if (!nt) { tit.focus(); toast("A tarefa precisa de um título.", true); return; }
          if (nt !== t.titulo) patch.titulo = nt;
          if (desc.value.trim() !== (t.desc || "")) patch.desc = desc.value.trim();
          if (quando.value !== t.quando) patch.quando = quando.value;
        }
        if (obs.value.trim() !== (t.obs || "")) patch.obs = obs.value.trim();
        fecharSheet();
        if (Object.keys(patch).length) salvar(t, patch);
        if (seguir) {
          var prox = proximaSemDono(t);
          if (prox) abrirTarefa(prox); else toast("Todas as tarefas pendentes já têm responsável.");
        }
      });
    }
    corpo.appendChild(h("div", { "class": "btns" }, botoes));
    if (adm && proximaSemDono(t)) corpo.appendChild(h("button", { type: "button", "class": "link big", text: "Salvar e abrir a próxima sem responsável", onclick: function () { salvarForm(true); } }));
    if (adm) {
      var zona = h("div", { "class": "apagar" });
      var desenharApagar = function (confirmando) {
        zona.textContent = "";
        if (!confirmando) zona.appendChild(h("button", { type: "button", "class": "link danger", text: "Apagar esta tarefa", onclick: function () { desenharApagar(true); } }));
        else {
          zona.appendChild(h("p", { "class": "meta", text: "Apagar \"" + t.titulo + "\" para todos? Isso não dá para desfazer." }));
          zona.appendChild(h("div", { "class": "btns" }, [
            h("button", { type: "button", "class": "btn ghost", text: "Não apagar", onclick: function () { desenharApagar(false); } }),
            h("button", { type: "button", "class": "btn danger", text: "Sim, apagar", onclick: function () { fecharSheet(); apagar(t); } })
          ]));
        }
      };
      desenharApagar(false);
      corpo.appendChild(zona);
    }
    abrirSheet(adm ? "Editar tarefa" : t.titulo, rotuloMomento(t.quando), corpo);
  }

  function abrirNova() {
    if (!eu()) { exigirNome(abrirNova); return; }
    var adm = admin();
    var draft = { resp: adm ? [] : [eu().nome] };
    var corpo = h("div", { "class": "form" });
    corpo.appendChild(h("label", { "class": "lbl", "for": "n-t", text: "Título da tarefa" }));
    var tit = h("input", { id: "n-t", type: "text", maxlength: "120", placeholder: "Ex.: Levar extensões para a sala" });
    corpo.appendChild(tit);
    corpo.appendChild(h("label", { "class": "lbl", "for": "n-d", text: "Descrição" }));
    var desc = h("textarea", { id: "n-d", rows: "3", maxlength: "300", placeholder: "O que precisa ser feito, onde e qualquer detalhe importante" });
    corpo.appendChild(desc);
    corpo.appendChild(h("label", { "class": "lbl", "for": "n-q", text: "Quando" }));
    var q = h("select", { id: "n-q" });
    state.momentos.forEach(function (m) { if (m.id !== "prep" || adm) q.appendChild(h("option", { value: m.id, text: m.rotulo })); });
    q.value = momentoAtual();
    corpo.appendChild(q);
    corpo.appendChild(h("label", { "class": "lbl", text: "Responsável" }));
    var privada = null;
    if (adm) {
      corpo.appendChild(chipsResp(draft.resp));
      privada = h("input", { type: "checkbox", id: "n-priv" });
      corpo.appendChild(h("label", { "class": "chk", "for": "n-priv" }, [privada, h("span", { text: "Só os administradores enxergam esta tarefa" })]));
    } else {
      corpo.appendChild(h("p", { "class": "desc", text: "Você (" + eu().nome + ")" }));
      corpo.appendChild(h("p", { "class": "meta", text: "A tarefa fica no seu nome. Para dar uma tarefa a outra pessoa, fale com um administrador (Kaio, Vini ou um coordenador)." }));
    }
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: "Criar tarefa", onclick: function () {
        var titulo = tit.value.trim(), descricao = desc.value.trim();
        if (!titulo) { tit.focus(); toast("Escreva o título da tarefa.", true); return; }
        if (!descricao) { desc.focus(); toast("Escreva uma descrição para a tarefa.", true); return; }
        var quem = eu().rotulo, quando = q.value;
        fecharSheet();
        if (state.modo === "local") {
          var t = { id: "N-" + Date.now().toString(36), quando: quando, titulo: titulo, desc: descricao, status: "A fazer", resp: draft.resp.slice(), sug: [], res: [], obs: "", por: quem, em: agoraTxt() };
          state.tasks.push(t); salvarLocal(t); render(); toast("Tarefa criada neste aparelho");
          return;
        }
        toast("Salvando...");
        enviar({ por: quem, novo: { titulo: titulo, desc: descricao, quando: rotuloMomento(quando), resp: toLabels(draft.resp), restrita: !!(privada && privada.checked) } })
          .then(function (r) {
            if (!r || !r.ok) throw new Error(r && r.erro || "falha");
            if (r.id) state.salvos[r.id] = { em: Date.now(), por: quem, meu: true };
            toast("Tarefa criada e salva na planilha"); return sincronizar();
          })
          .catch(function (e) {
            var m = e && e.message;
            if (m === "permissao") toast("Atualize o script da planilha para liberar a criação de tarefas para a equipe.", true);
            else if (m === "desc") toast("A tarefa precisa de uma descrição.", true);
            else toast("Não consegui criar a tarefa. Confira a internet e tente de novo.", true);
          });
      } })
    ]));
    abrirSheet("Nova tarefa", adm ? null : "Crie uma tarefa para você mesmo.", corpo);
  }

  /* ---------- consultas ---------- */
  function momentoAtual() {
    var d = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    if (d <= "2026-11-29") return "antes";
    if (d === "2026-11-30") return "seg";
    if (d === "2026-12-01") return "ter";
    return "evento";
  }
  function feito(t) { return t.status === "Feito"; }
  function meu(t) { var e = eu(); return !!e && (t.resp.indexOf(e.nome) >= 0 || t.resp.indexOf("Todos") >= 0); }
  function protegida(t) { return !!t.adm || t.resp.some(function (n) { return (D.gestores || D.admins || []).indexOf(n) >= 0; }); }
  var FILTROS = [
    ["pend", "Pendentes", function (t) { return !feito(t); }],
    ["minhas", "Minhas", function (t) { return !feito(t) && meu(t); }],
    ["sem", "Sem dono", function (t) { return !feito(t) && !t.resp.length; }],
    ["dec", "Decidir", function (t) { return t.status === "Decidir"; }],
    ["feitas", "Feitas", feito],
    ["todas", "Todas", function () { return true; }]
  ];
  function filtroFn(id) { for (var i = 0; i < FILTROS.length; i++) if (FILTROS[i][0] === id) return FILTROS[i][2]; return FILTROS[0][2]; }
  function operacionais() { return state.tasks.filter(function (t) { return t.quando !== "prep"; }); }
  function proximaSemDono(atual) {
    var ordem = state.momentos.map(function (m) { return m.id; });
    var lista = operacionais().filter(function (t) { return t.id !== atual.id && !feito(t) && !t.resp.length; });
    lista.sort(function (a, b) { return ordem.indexOf(a.quando) - ordem.indexOf(b.quando); });
    return lista[0] || null;
  }

  function irPara(view, filtro, abrir) {
    state.view = view; if (filtro) state.filtro = filtro;
    if (abrir) state.abertos["m-" + abrir] = true;
    render(); window.scrollTo(0, 0);
  }

  /* ---------- componentes ---------- */
  var SALVO_MS = 5 * 60000;
  function marcaSalvo(t) {
    if (state.pend[t.id]) return h("span", { "class": "tag salvando", text: "Salvando..." });
    var s = state.salvos[t.id];
    if (!s || Date.now() - s.em > SALVO_MS) return null;
    var quem = s.meu ? "" : (byRotulo[s.por] ? byRotulo[s.por].nome : s.por);
    return h("span", { "class": "tag salvo", title: "Gravado na planilha" }, [icon("ok"), quem ? "Atualizado por " + quem : "Salvo"]);
  }
  function linha(t) {
    var meta = h("span", { "class": "row-meta" });
    var ms = marcaSalvo(t);
    if (ms) meta.appendChild(ms);
    if (t.status === "Decidir") meta.appendChild(h("span", { "class": "tag dec", text: "Decidir" }));
    if (protegida(t)) meta.appendChild(h("span", { "class": "tag adm", text: t.adm ? "Só admins" : "Admins" }));
    if (t.resp.length) meta.appendChild(h("span", { "class": "who-txt", text: t.resp.join(", ") }));
    else if (t.sug.length) meta.appendChild(h("span", { "class": "who-txt sug", text: "Sem dono. Sugestão: " + t.sug.join(", ") }));
    else meta.appendChild(h("span", { "class": "who-txt sem", text: "Sem responsável" }));
    var corpo = h("button", { type: "button", "class": "row-body", onclick: function () { abrirTarefa(t); } }, [
      h("span", { "class": "row-title", text: t.titulo }), meta,
      t.obs ? h("span", { "class": "row-obs", text: t.obs }) : null
    ]);
    var st = h("button", { type: "button", "class": "st-btn s-" + CLS[t.status], "aria-label": t.status + ". Toque para mudar o status.", onclick: function (e) { e.stopPropagation(); ciclo(t); } });
    return h("div", { "class": "row" }, [st, corpo]);
  }
  function cartao(titulo, sub, kids, extra) {
    return h("section", { "class": "card" + (extra ? " " + extra : "") }, [h("h2", { text: titulo }), sub ? h("p", { "class": "muted", text: sub }) : null].concat(kids));
  }
  function botaoLink(txt, fn) { return h("button", { type: "button", "class": "link big", text: txt, onclick: fn }); }
  function progresso(feitas, total) {
    var p = h("div", { "class": "prog", role: "img", "aria-label": feitas + " de " + total + " feitas" }, [h("i")]);
    p.firstChild.style.width = (total ? Math.round(feitas / total * 100) : 0) + "%";
    return p;
  }

  /* ---------- telas ---------- */
  function telaInicio() {
    var w = h("div", { "class": "home" }), main = h("div", { "class": "home-main" }), side = h("div", { "class": "home-side" });
    var ops = operacionais(), pend = ops.filter(function (t) { return !feito(t); });
    var e = eu();
    if (!state.me) {
      side.appendChild(h("section", { "class": "card hello o1" }, [
        h("h2", { text: "Quem é você?" }),
        h("p", { "class": "muted", text: "Escolha seu nome para marcar tarefas e ver as suas." }),
        h("button", { type: "button", "class": "btn", text: "Escolher meu nome", onclick: function () { abrirNome(); } })
      ]));
    } else if (e) {
      var minhas = pend.filter(meu);
      side.appendChild(h("section", { "class": "card hello o1" }, [
        h("h2", { text: "Olá, " + e.nome + "." }),
        h("p", { "class": "muted", text: minhas.length ? "Você tem " + minhas.length + (minhas.length === 1 ? " tarefa pendente." : " tarefas pendentes.") : "Nenhuma tarefa pendente com o seu nome." }),
        minhas.length ? botaoLink("Ver as minhas tarefas", function () { irPara("tarefas", "minhas"); }) : null,
        nomeAdmin() && !admin() ? botaoLink("Entrar como administrador", function () { abrirPin(); }) : null
      ]));
    }

    main.appendChild(cardVivo(true));
    var mid = momentoAtual();
    var doMom = ops.filter(function (t) { return t.quando === mid; });
    var pendMom = doMom.filter(function (t) { return !feito(t); });
    var feitasMom = doMom.length - pendMom.length;
    var kids = [progresso(feitasMom, doMom.length), h("p", { "class": "muted", text: feitasMom + " de " + doMom.length + " feitas" })];
    pendMom.slice(0, 5).forEach(function (t) { kids.push(linha(t)); });
    if (!pendMom.length) kids.push(h("p", { "class": "empty", text: "Tudo certo por aqui." }));
    else if (pendMom.length > 5) kids.push(botaoLink("Ver as outras " + (pendMom.length - 5), function () { irPara("tarefas", "pend", mid); }));
    main.appendChild(cartao("Agora: " + rotuloMomento(mid), null, kids, "focus o2"));

    var dec = state.tasks.filter(function (t) { return t.status === "Decidir"; });
    var dk = [];
    dec.slice(0, 4).forEach(function (t) { dk.push(linha(t)); });
    if (!dec.length) dk.push(h("p", { "class": "empty", text: "Nenhuma decisão em aberto." }));
    if (dec.length > 4) dk.push(botaoLink("Ver as " + dec.length + " decisões", function () { irPara("tarefas", "dec"); }));
    side.appendChild(cartao("Falta decidir (" + dec.length + ")", "Pontos da reunião que ainda precisam de uma resposta.", dk, "o3"));

    var sem = pend.filter(function (t) { return !t.resp.length; });
    side.appendChild(cartao("Sem responsável", null, [
      h("p", { "class": "big-n", text: String(sem.length) }),
      h("p", { "class": "muted", text: sem.length === 1 ? "tarefa ainda sem dono" : "tarefas ainda sem dono" }),
      sem.length ? botaoLink("Ver quais são", function () { irPara("tarefas", "sem"); }) : null
    ], "o4"));

    var chips = h("div", { "class": "mom-strip" });
    state.momentos.forEach(function (m) {
      if (m.id === "prep") return;
      var ts = ops.filter(function (t) { return t.quando === m.id; });
      var f = ts.filter(feito).length;
      chips.appendChild(h("button", { type: "button", "class": "mom" + (m.id === mid ? " on" : ""), onclick: function () { irPara("tarefas", "pend", m.id); } }, [
        h("b", { text: m.curto }), h("span", { text: f + "/" + ts.length })
      ]));
    });
    main.appendChild(cartao("Por momento", null, [chips], "o5"));
    w.appendChild(main); w.appendChild(side);
    return w;
  }

  function telaTarefas() {
    var w = h("div", { "class": "stack" });
    var barra = h("div", { "class": "filters", role: "tablist" });
    FILTROS.forEach(function (f) {
      var n = state.tasks.filter(f[2]).length;
      barra.appendChild(h("button", { type: "button", "class": "fchip" + (state.filtro === f[0] ? " on" : ""), role: "tab", "aria-selected": state.filtro === f[0] ? "true" : "false", onclick: function () { state.filtro = f[0]; render(); } }, [f[1], h("span", { text: String(n) })]));
    });
    w.appendChild(barra);
    w.appendChild(h("p", { "class": "legenda" }, [
      "Toque no círculo para avançar: ",
      h("span", { "class": "lg s-fazer", text: "A fazer" }), h("span", { "class": "lg s-and", text: "Em andamento" }),
      h("span", { "class": "lg s-feito", text: "Feito" }), h("span", { "class": "lg s-dec", text: "Decidir" })
    ]));
    var fn = filtroFn(state.filtro), mid = momentoAtual(), algum = false;
    state.momentos.forEach(function (m) {
      var todas = state.tasks.filter(function (t) { return t.quando === m.id; });
      var itens = todas.filter(fn);
      if (!itens.length) return;
      algum = true;
      var chave = "m-" + m.id;
      var aberto = state.abertos[chave] !== undefined ? state.abertos[chave] : (state.filtro !== "pend" || m.id === mid) && m.id !== "prep";
      if (m.id === "prep" && state.abertos[chave] === undefined) aberto = false;
      var f = todas.filter(feito).length;
      var cab = h("button", { type: "button", "class": "grp-head", "aria-expanded": aberto ? "true" : "false", onclick: function () { state.abertos[chave] = !aberto; render(); } }, [
        h("span", { "class": "grp-t", text: m.rotulo }),
        h("span", { "class": "grp-n", text: f + "/" + todas.length }),
        h("span", { "class": "chev" + (aberto ? " up" : ""), "aria-hidden": "true" })
      ]);
      var g = h("section", { "class": "grp" }, [cab]);
      if (aberto) { var lista = h("div", { "class": "rows" }); itens.forEach(function (t) { lista.appendChild(linha(t)); }); g.appendChild(lista); }
      w.appendChild(g);
    });
    if (!algum) w.appendChild(h("p", { "class": "empty pad", text: state.filtro === "dec" ? "Nenhuma decisão em aberto." : "Nada por aqui. Bom sinal." }));
    return w;
  }

  function contato(p) {
    var d = p.tel ? p.tel.replace(/\D/g, "") : "";
    var bs = h("div", { "class": "contact" });
    if (d) {
      bs.appendChild(h("a", { "class": "cbtn", href: "tel:+55" + d, text: "Ligar" }));
      bs.appendChild(h("a", { "class": "cbtn", href: "https://wa.me/55" + d, target: "_blank", rel: "noopener", text: "WhatsApp" }));
    }
    if (p.email) bs.appendChild(h("a", { "class": "cbtn", href: "mailto:" + p.email, text: "E-mail" }));
    return bs;
  }

  function telaEquipe() {
    var w = h("div", { "class": "stack" });
    var ul = h("ul", { "class": "bul" }); C("regras").forEach(function (r) { ul.appendChild(h("li", { text: r })); });
    var z = h("div", { "class": "contact" });
    C("links").filter(function (l) { return /^https:\/\//i.test(l.url || ""); }).forEach(function (l) { z.appendChild(h("a", { "class": "cbtn", href: l.url, target: "_blank", rel: "noopener", text: l.nome })); });
    w.appendChild(cartao("Regras da equipe", null, [ul, h("h3", { text: "Zello" }), h("p", { "class": "muted", text: "Instale antes do evento. Uso de fones é essencial." }), z, nomeAdmin() ? botaoLink("Editar regras e links", function () { comAdmin(abrirRegras); }) : null], "full"));

    var lista = h("div", { "class": "people" });
    equipeAtual().forEach(function (p) {
      var minhas = state.tasks.filter(function (t) { return !feito(t) && (t.resp.indexOf(p.nome) >= 0 || t.resp.indexOf("Todos") >= 0); });
      var chave = "p-" + p.nome, aberto = !!state.abertos[chave];
      var ini = p.rotulo.split(" ").map(function (x) { return x.charAt(0); }).join("");
      var cab = h("button", { type: "button", "class": "grp-head person-head", "aria-expanded": aberto ? "true" : "false", onclick: function () { state.abertos[chave] = !aberto; render(); } }, [
        h("span", { "class": "avatar", text: ini }),
        h("span", { "class": "p-t" }, [h("b", { text: p.nome }), h("small", { text: p.papel })]),
        minhas.length ? h("span", { "class": "grp-n", text: String(minhas.length) }) : null,
        h("span", { "class": "chev" + (aberto ? " up" : ""), "aria-hidden": "true" })
      ]);
      var card = h("section", { "class": "grp person" }, [cab]);
      if (aberto) {
        var b = h("div", { "class": "p-body" });
        var u = h("ul", { "class": "bul" }); p.resp.forEach(function (r) { u.appendChild(h("li", { text: r })); });
        b.appendChild(u);
        b.appendChild(h("p", { "class": "meta", text: p.completo }));
        b.appendChild(contato(p));
        if (nomeAdmin()) b.appendChild(botaoLink("Editar ou remover " + p.nome, function () { comAdmin(function () { abrirPessoa(p); }); }));
        if (minhas.length) { var rows = h("div", { "class": "rows" }); minhas.forEach(function (t) { rows.appendChild(linha(t)); }); b.appendChild(h("h3", { text: "Pendências" })); b.appendChild(rows); }
        card.appendChild(b);
      }
      lista.appendChild(card);
    });
    w.appendChild(h("h2", { "class": "sec", text: "Quem é quem" }));
    if (nomeAdmin()) w.appendChild(h("button", { type: "button", "class": "btn novo-aviso", text: "Adicionar pessoa", onclick: function () { comAdmin(function () { abrirPessoa(null); }); } }));
    w.appendChild(lista);
    if (admin()) { var rs = botaoRestaurar(["equipe", "regras", "links"], "equipe, regras e links"); if (rs) w.appendChild(rs); }
    return w;
  }

  function acordeao(chave, titulo, kids, sub) {
    var det = h("details", { "class": "acc", open: state.abertos[chave] ? true : null }, [h("summary", null, [h("span", { text: titulo }), sub ? h("small", { text: sub }) : null])].concat(kids));
    det.addEventListener("toggle", function () { state.abertos[chave] = det.open; });
    return det;
  }
  /* ---------- programação ---------- */
  var TIPOS = [["palestra", "Apresentação"], ["video", "Vídeo"], ["abertura", "Abertura ou encerramento"], ["pausa", "Café ou intervalo"], ["refeicao", "Refeição"], ["premiacao", "Premiação"], ["social", "Confraternização"], ["outro", "Outro"]];
  var PPT = [["", "Não se aplica"], ["recebido", "PPT recebido"], ["pendente", "PPT pendente"]];
  function progOk() { return state.modo === "local" || state.versaoScript === null || state.versaoScript >= 9; }
  function durTxt(min) { min = Math.round(min); if (min < 60) return min + " min"; var r = min % 60; return Math.floor(min / 60) + "h" + (r ? (r < 10 ? "0" : "") + r : ""); }
  var fmtHora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
  var fmtDia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
  function horaTxt(ms) { return fmtHora.format(new Date(ms)); }
  function diaDe(ms) { return fmtDia.format(new Date(ms)); }
  function msDe(dia, hora) { return /^\d{4}-\d{2}-\d{2}$/.test(dia || "") && /^\d{2}:\d{2}$/.test(hora || "") ? Date.parse(dia + "T" + hora + ":00-03:00") : NaN; }
  function programa() {
    var p = C("programa") || {};
    var it = (p.itens || []).map(function (x) {
      return { id: x.id, dia: x.dia, ini: x.ini, fim: x.fim || "", titulo: x.titulo || "", tema: x.tema || "", quem: x.quem || "", local: x.local || "", tipo: x.tipo || "outro", obs: x.obs || "", ppt: x.ppt || "", a: msDe(x.dia, x.ini) };
    }).filter(function (x) { return !isNaN(x.a); }).sort(function (x, y) { return x.a - y.a; });
    it.forEach(function (x, i) {
      var f = msDe(x.dia, x.fim);
      if (isNaN(f) || f <= x.a) {
        f = x.a + 3600000;
        for (var j = i + 1; j < it.length; j++) if (it[j].dia === x.dia && it[j].a > x.a) { f = it[j].a; break; }
      }
      x.b = f;
    });
    var dias = (p.dias || []).slice();
    it.forEach(function (x) { if (!dias.some(function (d) { return d.id === x.dia; })) dias.push({ id: x.dia, rotulo: x.dia.slice(8, 10) + "/" + x.dia.slice(5, 7), titulo: "" }); });
    dias.sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    return { nota: p.nota || "", dias: dias, itens: it };
  }
  function rotuloDia(P, id) { for (var i = 0; i < P.dias.length; i++) if (P.dias[i].id === id) return P.dias[i].rotulo; return id; }
  function estadoProg(P, agora) {
    var atual = null, prox = [];
    P.itens.forEach(function (x) { if (x.a <= agora && agora < x.b) atual = x; else if (x.a > agora) prox.push(x); });
    return { atual: atual, prox: prox };
  }
  function falta(ms) {
    var m = Math.max(0, Math.round(ms / 60000));
    if (m < 1) return "menos de 1 min";
    if (m < 60) return m + " min";
    var hh = Math.floor(m / 60), r = m % 60;
    if (hh < 24) return hh + "h" + (r ? (r < 10 ? "0" : "") + r : "");
    var d = Math.floor(hh / 24);
    return d + (d === 1 ? " dia" : " dias") + (hh % 24 ? " e " + (hh % 24) + "h" : "");
  }
  var progChave = "";
  function chaveProg() { var E = estadoProg(programa(), Date.now()); return (E.atual ? E.atual.id : "-") + "|" + (E.prox[0] ? E.prox[0].id : "-"); }
  function filaProg(P, lista, agora, base) {
    var ol = h("ol", { "class": "pg-fila" }), dia = base;
    lista.forEach(function (x) {
      if (x.dia !== dia) { ol.appendChild(h("li", { "class": "pg-sep", text: rotuloDia(P, x.dia) })); dia = x.dia; }
      ol.appendChild(h("li", { "class": "pg-q t-" + x.tipo }, [
        h("span", { "class": "pg-qh", text: horaTxt(x.a) }),
        h("span", { "class": "pg-qt" }, [h("b", { text: x.titulo }), x.quem ? h("small", { text: x.quem }) : null]),
        h("em", { text: "em " + falta(x.a - agora) })
      ]));
    });
    return ol;
  }
  function cardVivo(compacto) {
    var P = programa(), agora = Date.now(), E = estadoProg(P, agora), hoje = diaDe(agora);
    progChave = (E.atual ? E.atual.id : "-") + "|" + (E.prox[0] ? E.prox[0].id : "-");
    var w = h("section", { "class": "card pg-vivo" + (compacto ? " compacto o2" : ""), "data-c": compacto ? "1" : "0", "aria-live": "polite" });
    if (!P.itens.length) {
      w.appendChild(h("h2", { text: "Programação do evento" }));
      w.appendChild(h("p", { "class": "muted", text: "A programação ainda não foi publicada." }));
      return w;
    }
    var n = compacto ? 2 : 4, fila, base = hoje;
    if (E.atual) {
      var x = E.atual, pct = Math.max(2, Math.min(100, Math.round((agora - x.a) / (x.b - x.a) * 100)));
      w.classList.add("ao-vivo");
      w.appendChild(h("p", { "class": "pg-tag" }, [h("i", { "class": "pulso", "aria-hidden": "true" }), "Acontecendo agora"]));
      w.appendChild(h("h2", { "class": "pg-t", text: x.titulo }));
      if (x.tema) w.appendChild(h("p", { "class": "pg-tema", text: x.tema }));
      w.appendChild(h("p", { "class": "pg-sub" }, [h("b", { text: horaTxt(x.a) + " às " + horaTxt(x.b) }), x.quem ? " · " + x.quem : null, x.local ? " · " + x.local : null]));
      var bar = h("div", { "class": "prog pg-bar", role: "img", "aria-label": pct + "% concluído" }, [h("i")]);
      bar.firstChild.style.width = pct + "%";
      w.appendChild(bar);
      w.appendChild(h("p", { "class": "meta", text: "Termina em " + falta(x.b - agora) + "." }));
      if (nomeAdmin()) w.appendChild(botaoLink("Atrasou ou terminou antes? Ajustar o horário", function () { comAdmin(function () { abrirProg(x); }); }));
      fila = E.prox.slice(0, n); base = x.dia;
    } else if (!E.prox.length) {
      w.appendChild(h("p", { "class": "pg-tag fim", text: "Evento encerrado" }));
      w.appendChild(h("h2", { "class": "pg-t", text: "O AOM 2026 terminou" }));
      w.appendChild(h("p", { "class": "muted", text: "Obrigado a toda a equipe!" }));
      return w;
    } else {
      var nx = E.prox[0], antes = agora < P.itens[0].a;
      var intervalo = !antes && nx.dia === hoje && P.itens.some(function (y) { return y.dia === hoje && y.b <= agora; });
      w.appendChild(h("p", { "class": "pg-tag espera", text: antes ? "Começa em " + falta(nx.a - agora) : intervalo ? "Intervalo" : "Por hoje é só" }));
      w.appendChild(h("h2", { "class": "pg-t", text: (antes ? "Primeiro: " : "Próximo: ") + nx.titulo }));
      w.appendChild(h("p", { "class": "pg-sub" }, [h("b", { text: (nx.dia !== hoje ? rotuloDia(P, nx.dia) + ", " : "Hoje, ") + horaTxt(nx.a) }), nx.quem ? " · " + nx.quem : null, nx.local ? " · " + nx.local : null]));
      if (!antes) w.appendChild(h("p", { "class": "meta", text: "Começa em " + falta(nx.a - agora) + "." }));
      fila = E.prox.slice(1, n + 1); base = nx.dia;
    }
    if (fila.length) {
      w.appendChild(h("h3", { text: "A seguir" }));
      w.appendChild(filaProg(P, fila, agora, base));
    }
    if (compacto) w.appendChild(botaoLink("Ver a programação completa", function () { irPara("cron"); }));
    return w;
  }
  function linhaProg(P, x, E, agora, ant) {
    var cls = "pg-it t-" + x.tipo, tag = null;
    var encav = ant && x.a < ant.b;
    if (E.atual && E.atual.id === x.id) { cls += " agora"; tag = h("span", { "class": "pg-et vivo" }, [h("i", { "class": "pulso", "aria-hidden": "true" }), "Agora"]); }
    else if (x.b <= agora) cls += " passou";
    else if (E.prox[0] && E.prox[0].id === x.id) { cls += " prox"; tag = h("span", { "class": "pg-et", text: "A seguir" }); }
    var tipo = TIPOS.filter(function (t) { return t[0] === x.tipo; })[0];
    var tl = tipo && ["palestra", "pausa", "refeicao", "outro"].indexOf(x.tipo) < 0 && semAcento(tipo[1]) !== semAcento(x.titulo) ? tipo[1] : "";
    var info = [tl, x.local].filter(Boolean).join(" · ");
    var ppt = x.ppt === "recebido" ? h("span", { "class": "pg-ppt ok", text: "PPT recebido" }) : x.ppt === "pendente" ? h("span", { "class": "pg-ppt", text: "PPT pendente" }) : null;
    return h("li", { "class": cls }, [
      h("span", { "class": "pg-h" }, [h("b", { text: horaTxt(x.a) }), h("small", { text: horaTxt(x.b) }), h("small", { "class": "pg-dur", text: durTxt((x.b - x.a) / 60000) })]),
      h("div", { "class": "pg-c" }, [
        tag,
        h("b", { "class": "pg-ti", text: x.titulo }),
        x.tema ? h("span", { "class": "pg-tema", text: x.tema }) : null,
        x.quem ? h("span", { "class": "pg-quem", text: x.quem }) : null,
        info || ppt ? h("span", { "class": "pg-tipo" }, [info || null, ppt]) : null,
        x.obs ? h("span", { "class": "pg-obs", text: x.obs }) : null,
        encav ? h("span", { "class": "pg-encav" }, [
          h("b", { text: "⚠ Horário encavalado com “" + ant.titulo + "”, que vai até " + horaTxt(ant.b) + "." }),
          nomeAdmin() ? h("button", { type: "button", "class": "btn pg-fix", text: "Corrigir: começar às " + horaTxt(ant.b) + " e ajustar os seguintes", onclick: function () { comAdmin(function () { exigirNome(function () { sequenciaProg(ant); }); }); } }) : null
        ]) : null,
        nomeAdmin() ? h("button", { type: "button", "class": "link pg-ed", text: "Editar ou remover", onclick: function () { comAdmin(function () { abrirProg(x); }); } }) : null
      ])
    ]);
  }
  function progBruto() { var p = C("programa") || {}; return { nota: p.nota || "", dias: (p.dias || []).slice(), itens: (p.itens || []).slice() }; }
  function abrirProg(x) {
    if (!progOk()) { toast("Falta atualizar o script da planilha para salvar a programação.", true); return; }
    var novo = !x, P = programa(), corpo = h("div", { "class": "form" });
    function lbl(t, id) { corpo.appendChild(h("label", { "class": "lbl", "for": id, text: t })); }
    if (!novo) {
      var real = h("input", { id: "pg-real", type: "time", step: "60" }); real.value = horaTxt(x.b);
      var bloco = h("div", { "class": "pg-real" }, [
        h("h3", { text: "Terminou em outro horário?" }),
        h("p", { "class": "meta", text: "Informe quando terminou de verdade. Todos os itens seguintes do dia (apresentações, café, almoço) andam juntos e mantêm a duração de cada um." }),
        h("div", { "class": "pg-real-l" }, [
          h("label", { "class": "sr", "for": "pg-real", text: "Terminou às" }), real,
          h("button", { type: "button", "class": "btn ghost", text: "Agora", onclick: function () { real.value = horaTxt(Date.now()); } }),
          h("button", { type: "button", "class": "btn", text: "Aplicar", onclick: function () {
            var b = real.value;
            if (!/^\d{2}:\d{2}$/.test(b) || b <= x.ini) { real.focus(); toast("O término precisa ser depois do início (" + x.ini + ").", true); return; }
            var delta = Math.round((msDe(x.dia, b) - x.b) / 60000);
            if (!delta) { toast("Já está com esse término."); return; }
            var ids = seguintes().map(function (y) { return y.id; });
            exigirNome(function () {
              fecharSheet();
              var R = progBruto();
              R.itens = R.itens.map(function (y) {
                if (y.id === x.id) { var w = clonar(y); w.fim = b; return w; }
                return ids.indexOf(y.id) < 0 ? y : deslocado(y, delta);
              });
              state.progDia = x.dia;
              salvarCont("programa", R, "Término às " + b + (ids.length ? " e " + ids.length + (ids.length === 1 ? " item seguinte " : " itens seguintes ") + (delta > 0 ? "+" : "−") + Math.abs(delta) + " min" : ""));
            });
          } })
        ])
      ]);
      corpo.appendChild(bloco);
    }
    lbl("Dia", "pg-dia");
    var dia = h("select", { id: "pg-dia" }, P.dias.map(function (d) { return h("option", { value: d.id, text: d.rotulo + (d.titulo ? " · " + d.titulo : "") }); }));
    dia.value = novo ? (state.progDia || (P.dias[0] && P.dias[0].id) || "") : x.dia; corpo.appendChild(dia);
    var ini = h("input", { id: "pg-ini", type: "time", step: "300" }), dur = h("input", { id: "pg-dur", type: "number", min: "5", max: "600", step: "5", inputmode: "numeric" });
    var durIni = novo ? 30 : Math.max(5, Math.round((x.b - x.a) / 60000));
    ini.value = novo ? "" : x.ini; dur.value = String(durIni);
    corpo.appendChild(h("div", { "class": "pg-2" }, [
      h("div", null, [h("label", { "class": "lbl", "for": "pg-ini", text: "Começa" }), ini]),
      h("div", null, [h("label", { "class": "lbl", "for": "pg-dur", text: "Duração (min)" }), dur])
    ]));
    corpo.appendChild(h("div", { "class": "pg-mover pg-durs" }, [10, 15, 20, 30, 40, 45, 60, 90].map(function (m) {
      return h("button", { type: "button", "class": "btn ghost", text: m < 60 ? m + " min" : durTxt(m), onclick: function () { dur.value = String(m); conta(); } });
    })));
    var fimTxt = h("p", { "class": "pg-fimtxt", role: "status" });
    corpo.appendChild(fimTxt);
    var seg = h("input", { type: "checkbox", id: "pg-seg" }), segTxt = h("span");
    seg.checked = true;
    var segLbl = h("label", { "class": "chk", "for": "pg-seg" }, [seg, segTxt]);
    if (!novo) corpo.appendChild(segLbl);
    function minutos() { var v = Math.round(Number(dur.value)); return v >= 1 && v <= 600 ? v : 0; }
    function seguintes() { if (novo) return []; var ids = depoisDe(x); return progBruto().itens.filter(function (y) { return ids.indexOf(y.id) >= 0; }); }
    function conta() {
      var m = minutos(), a = ini.value, b = /^\d{2}:\d{2}$/.test(a) && m ? somaHora(a, m) : "";
      fimTxt.textContent = !b ? "Escolha o início e a duração para ver o término." : "Termina às " + b + " (" + durTxt(m) + ")";
      if (!novo) {
        var delta = b ? (msDe(x.dia, b) - x.b) / 60000 : 0, n = seguintes().length;
        segLbl.hidden = !delta || !n;
        segTxt.textContent = "Mover também os " + n + (n === 1 ? " item seguinte" : " itens seguintes") + " do dia " + (delta > 0 ? "+" : "−") + Math.abs(delta) + " min, para continuar em sequência";
      }
      return b;
    }
    ini.addEventListener("input", conta); dur.addEventListener("input", conta);
    conta();
    function txt(t, id, v, ph, max, lista) {
      lbl(t, id);
      var el = h("input", { id: id, type: "text", maxlength: String(max), placeholder: ph || "", list: lista ? id + "-l" : null, autocomplete: "off" });
      el.value = v || ""; corpo.appendChild(el);
      if (lista) corpo.appendChild(h("datalist", { id: id + "-l" }, lista.map(function (o) { return h("option", { value: o }); })));
      return el;
    }
    var ti = txt("Palestra ou atividade", "pg-ti", novo ? "" : x.titulo, "Ex.: Resultados do ano", 90);
    var tm = txt("Tema (opcional)", "pg-tm", novo ? "" : x.tema, "Ex.: Jornada do cliente", 90);
    var qm = txt("Palestrantes (opcional)", "pg-qm", novo ? "" : x.quem, "Ex.: Ana Souza e João Lima", 120);
    var lc = txt("Local (opcional)", "pg-lc", novo ? "" : x.local, "Ex.: Salão principal", 60, opcoes(P.itens, "local"));
    lbl("Tipo", "pg-tp");
    var tp = h("select", { id: "pg-tp" }, TIPOS.map(function (t) { return h("option", { value: t[0], text: t[1] }); }));
    tp.value = novo ? "palestra" : x.tipo; corpo.appendChild(tp);
    lbl("Apresentação (PPT)", "pg-ppt");
    var pp = h("select", { id: "pg-ppt" }, PPT.map(function (t) { return h("option", { value: t[0], text: t[1] }); }));
    pp.value = novo ? "pendente" : x.ppt; corpo.appendChild(pp);
    lbl("Observações da equipe (opcional)", "pg-obs");
    var ob = h("textarea", { id: "pg-obs", rows: "2", maxlength: "200", placeholder: "Ex.: Avisar o hotel. 6 cadeiras no palco." });
    ob.value = novo ? "" : x.obs; corpo.appendChild(ob);
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: novo ? "Adicionar" : "Salvar", onclick: function () {
        var a = ini.value, m = minutos(), t = ti.value.trim();
        if (!/^\d{2}:\d{2}$/.test(a)) { ini.focus(); toast("Escolha o horário de início.", true); return; }
        if (!m) { dur.focus(); toast("Informe a duração em minutos.", true); return; }
        var b = somaHora(a, m);
        if (b <= a) { dur.focus(); toast("Com essa duração, passa da meia-noite.", true); return; }
        if (!t) { ti.focus(); toast("Escreva o que acontece nesse horário.", true); return; }
        var item = { id: novo ? "p" + Date.now().toString(36) : x.id, dia: dia.value, ini: a, fim: b, titulo: t, tema: tm.value.trim(), quem: qm.value.trim(), local: lc.value.trim(), tipo: tp.value, ppt: pp.value, obs: ob.value.trim().replace(/\s+/g, " ") };
        var delta = !novo && seg.checked && !segLbl.hidden && item.dia === x.dia ? Math.round((msDe(x.dia, b) - x.b) / 60000) : 0;
        var ids = delta ? seguintes().map(function (y) { return y.id; }) : [];
        exigirNome(function () {
          fecharSheet();
          var R = progBruto();
          if (novo) R.itens.push(item);
          else R.itens = R.itens.map(function (y) {
            if (y.id === x.id) return item;
            return ids.indexOf(y.id) < 0 ? y : deslocado(y, delta);
          });
          state.progDia = item.dia;
          salvarCont("programa", R, novo ? "Incluído na programação" : ids.length ? "Programação atualizada e " + ids.length + (ids.length === 1 ? " item ajustado" : " itens ajustados") : "Programação atualizada");
        });
      } })
    ]));
    if (!novo) {
      corpo.appendChild(h("h3", { text: "Atrasou ou adiantou?" }));
      corpo.appendChild(h("p", { "class": "meta", text: "Move este item e todos os seguintes do dia, mantendo a duração de cada um." }));
      corpo.appendChild(h("div", { "class": "pg-mover" }, [-10, -5, 5, 10, 15].map(function (m) {
        return h("button", { type: "button", "class": "btn ghost", text: (m > 0 ? "+" : "−") + Math.abs(m) + " min", onclick: function () { exigirNome(function () { fecharSheet(); moverSeq(x, m); }); } });
      })));
      var novoIni = h("input", { id: "pg-novoini", type: "time", step: "60" }); novoIni.value = x.ini;
      corpo.appendChild(h("p", { "class": "meta pg-ou", text: "Ou informe o novo horário de início deste item:" }));
      corpo.appendChild(h("div", { "class": "pg-real-l" }, [
        h("label", { "class": "sr", "for": "pg-novoini", text: "Novo horário de início" }), novoIni,
        h("button", { type: "button", "class": "btn ghost", text: "Agora", onclick: function () { novoIni.value = horaTxt(Date.now()); } }),
        h("button", { type: "button", "class": "btn", text: "Aplicar", onclick: function () {
          var v = novoIni.value;
          if (!/^\d{2}:\d{2}$/.test(v)) { novoIni.focus(); toast("Escolha o novo horário de início.", true); return; }
          var d = Math.round((msDe(x.dia, v) - x.a) / 60000);
          if (!d) { toast("Já começa nesse horário."); return; }
          exigirNome(function () { fecharSheet(); moverSeq(x, d); });
        } })
      ]));
      var doDia = P.itens.filter(function (y) { return y.dia === x.dia; }).sort(function (p, q) { return p.a - q.a || p.b - q.b; });
      var pos = -1; doDia.forEach(function (y, i) { if (y.id === x.id) pos = i; });
      var ant = pos > 0 ? doDia[pos - 1] : null, prx = pos >= 0 && pos < doDia.length - 1 ? doDia[pos + 1] : null;
      corpo.appendChild(h("h3", { text: "Mudar a ordem" }));
      corpo.appendChild(h("p", { "class": "meta", text: "Troca este item de lugar com o vizinho. Os dois mantêm a duração e o resto do dia não muda." }));
      corpo.appendChild(h("div", { "class": "pg-ordem" }, [
        ant ? h("button", { type: "button", "class": "btn ghost", text: "↑ Passar para antes de “" + ant.titulo + "”", onclick: function () { exigirNome(function () { fecharSheet(); trocarProg(ant, x); }); } }) : null,
        prx ? h("button", { type: "button", "class": "btn ghost", text: "↓ Passar para depois de “" + prx.titulo + "”", onclick: function () { exigirNome(function () { fecharSheet(); trocarProg(x, prx); }); } }) : null
      ]));
      if (prx) {
        corpo.appendChild(h("p", { "class": "meta pg-ou", text: "Ficou algum horário encavalado ou com buraco? Cada item depois deste passa a começar quando o anterior termina, mantendo a duração." }));
        corpo.appendChild(h("button", { type: "button", "class": "btn ghost pg-seq", text: "Colocar os seguintes em sequência", onclick: function () { exigirNome(function () { fecharSheet(); sequenciaProg(x); }); } }));
      }
      var zona = h("div", { "class": "apagar" });
      var des = function (conf) {
        zona.textContent = "";
        if (!conf) zona.appendChild(h("button", { type: "button", "class": "link danger", text: "Remover da programação", onclick: function () { des(true); } }));
        else {
          zona.appendChild(h("p", { "class": "meta", text: "Remover “" + x.titulo + "” da programação para todos?" }));
          zona.appendChild(h("div", { "class": "btns" }, [
            h("button", { type: "button", "class": "btn ghost", text: "Não remover", onclick: function () { des(false); } }),
            h("button", { type: "button", "class": "btn danger", text: "Sim, remover", onclick: function () { exigirNome(function () {
              fecharSheet();
              var R = progBruto(); R.itens = R.itens.filter(function (y) { return y.id !== x.id; });
              salvarCont("programa", R, "Removido da programação");
            }); } })
          ]));
        }
      };
      des(false); corpo.appendChild(zona);
    }
    abrirSheet(novo ? "Incluir na programação" : "Editar a programação", novo ? null : rotuloDia(P, x.dia) + ", " + x.ini, corpo);
    if (novo) setTimeout(function () { ini.focus(); }, 50);
  }
  function gravarHoras(novos, msg, dia) {
    var R = progBruto();
    R.itens = R.itens.map(function (y) { var n = novos[y.id]; if (!n) return y; var z = clonar(y); z.ini = n[0]; z.fim = n[1]; return z; });
    state.progDia = dia;
    salvarCont("programa", R, msg);
  }
  function trocarProg(p, q) {
    var gap = Math.max(0, q.a - p.b), t0 = p.a, n = {};
    n[q.id] = [horaTxt(t0), horaTxt(t0 + (q.b - q.a))];
    var t1 = t0 + (q.b - q.a) + gap;
    n[p.id] = [horaTxt(t1), horaTxt(t1 + (p.b - p.a))];
    gravarHoras(n, "“" + q.titulo + "” agora vem antes de “" + p.titulo + "”", p.dia);
  }
  function sequenciaProg(x) {
    var doDia = programa().itens.filter(function (y) { return y.dia === x.dia; }).sort(function (p, q) { return p.a - q.a || p.b - q.b; });
    var i = -1; doDia.forEach(function (y, j) { if (y.id === x.id) i = j; });
    if (i < 0) return;
    var t = doDia[i].b, n = {}, mud = 0;
    doDia.slice(i + 1).forEach(function (y) {
      var d = y.b - y.a;
      if (y.a !== t) mud++;
      n[y.id] = [horaTxt(t), horaTxt(t + d)]; t += d;
    });
    if (!mud) { toast("Os itens seguintes já estão em sequência."); return; }
    gravarHoras(n, mud + (mud === 1 ? " item ajustado" : " itens ajustados") + " em sequência", x.dia);
  }
  function clonar(y) { var z = {}; Object.keys(y).forEach(function (k) { z[k] = y[k]; }); return z; }
  function deslocado(y, min) { var z = clonar(y); z.ini = somaHora(y.ini, min); z.fim = y.fim ? somaHora(y.fim, min) : ""; return z; }
  function somaHora(hm, min) {
    if (!/^\d{2}:\d{2}$/.test(hm || "")) return hm || "";
    var t = Math.max(0, Math.min(1439, Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3)) + min));
    var hh = Math.floor(t / 60), mm = t % 60;
    return (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
  }
  function depoisDe(x) {
    var doDia = programa().itens.filter(function (y) { return y.dia === x.dia; }).sort(function (p, q) { return p.a - q.a || p.b - q.b; });
    var i = -1; doDia.forEach(function (y, j) { if (y.id === x.id) i = j; });
    return i < 0 ? [] : doDia.slice(i + 1).map(function (y) { return y.id; });
  }
  function moverSeq(x, min) {
    var R = progBruto(), n = 0, ids = [x.id].concat(depoisDe(x));
    R.itens = R.itens.map(function (y) {
      if (ids.indexOf(y.id) < 0) return y;
      n++;
      var z = {}; Object.keys(y).forEach(function (k) { z[k] = y[k]; });
      z.ini = somaHora(y.ini, min); z.fim = y.fim ? somaHora(y.fim, min) : "";
      return z;
    });
    state.progDia = x.dia;
    salvarCont("programa", R, n + (n === 1 ? " item movido " : " itens movidos ") + (min > 0 ? "+" : "−") + Math.abs(min) + " min");
  }
  function abrirNotaProg() {
    if (!progOk()) { toast("Falta atualizar o script da planilha para salvar a programação.", true); return; }
    abrirEditor({
      titulo: "Aviso da programação", sub: "Aparece em destaque acima dos horários. Deixe vazio para esconder.",
      campos: [{ k: "nota", rot: "Texto", ta: true, rows: 3, valor: progBruto().nota, max: 300 }],
      aplicar: function (v) { var R = progBruto(); R.nota = v.nota.trim(); salvarCont("programa", R, "Aviso atualizado"); }
    });
  }
  function abrirImpressaoProg() {
    var P = programa(), corpo = h("div", { "class": "form" });
    corpo.appendChild(h("label", { "class": "lbl", "for": "ip-dia", text: "Dias" }));
    var dia = h("select", { id: "ip-dia" }, [h("option", { value: "", text: "Os dois dias" })].concat(P.dias.map(function (d) { return h("option", { value: d.id, text: d.rotulo + (d.titulo ? " · " + d.titulo : "") }); })));
    corpo.appendChild(dia);
    corpo.appendChild(h("label", { "class": "lbl", "for": "ip-per", text: "Período" }));
    var per = h("select", { id: "ip-per" }, [
      h("option", { value: "", text: "Dia inteiro" }),
      h("option", { value: "manha", text: "Só antes do almoço" }),
      h("option", { value: "tarde", text: "Só depois do almoço" }),
      h("option", { value: "separado", text: "Antes e depois do almoço, em páginas separadas" })
    ]);
    corpo.appendChild(per);
    var chk = h("input", { type: "checkbox", id: "ip-obs" }); chk.checked = true;
    corpo.appendChild(h("label", { "class": "chk", "for": "ip-obs" }, [chk, h("span", { text: "Incluir as observações da equipe e o status do PPT" })]));
    corpo.appendChild(h("p", { "class": "meta", text: "Desmarque para uma versão limpa, para mostrar aos palestrantes. Vai abrir a janela de impressão: escolha “Salvar como PDF” e papel A4." }));
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: "Gerar PDF", onclick: function () { var o = { dia: dia.value, per: per.value, obs: chk.checked }; fecharSheet(); imprimirProg(o); } })
    ]));
    abrirSheet("Gerar PDF do cronograma", "Com os horários como estão agora no painel.", corpo);
  }
  function itensPeriodo(P, dia, pt) {
    var todos = P.itens.filter(function (x) { return x.dia === dia; });
    if (!pt || !todos.length) return todos;
    var alm = todos.filter(function (x) { return /almo[cç]o/i.test(x.titulo); })[0];
    var corte = alm ? alm.b : msDe(dia, "13:00");
    return todos.filter(function (x) { return pt === "manha" ? x.a < corte : x.a >= corte; });
  }
  function linhasGrade(P, dia, pt) {
    var out = [];
    itensPeriodo(P, dia, pt).forEach(function (x) {
      if ((x.tipo === "video" || /^v[íi]deo\b/i.test(x.titulo)) && out.length) { out[out.length - 1].b = Math.max(out[out.length - 1].b, x.b); return; }
      var pausa = x.tipo === "pausa" || x.tipo === "refeicao";
      var em = pausa ? (/caf[ée]|coffee/i.test(x.titulo) ? "☕ " : "🍽️ ") : x.tipo === "premiacao" ? "🏆 " : "";
      out.push({ a: x.a, b: x.b, titulo: em + x.titulo, quem: pausa ? "" : x.quem, pausa: pausa });
    });
    return out.map(function (r) { return { ini: r.pausa ? horaTxt(r.a) : "", fim: r.pausa ? horaTxt(r.b) : "", titulo: r.titulo, quem: r.quem, pausa: r.pausa }; });
  }
  function abrirImagemProg() {
    var P = programa(), agora = Date.now(), hoje = diaDe(agora);
    if (!P.dias.length) { toast("Nada programado ainda.", true); return; }
    var corpo = h("div", { "class": "form" });
    corpo.appendChild(h("label", { "class": "lbl", "for": "ig-dia", text: "Dia" }));
    var dia = h("select", { id: "ig-dia" }, P.dias.map(function (d) { return h("option", { value: d.id, text: d.rotulo + (d.titulo ? " · " + d.titulo : "") }); }));
    dia.value = P.dias.some(function (d) { return d.id === hoje; }) ? hoje : P.dias[0].id;
    corpo.appendChild(dia);
    corpo.appendChild(h("label", { "class": "lbl", "for": "ig-per", text: "Período" }));
    var per = h("select", { id: "ig-per" }, [h("option", { value: "manha", text: "Manhã (até o almoço)" }), h("option", { value: "tarde", text: "Tarde (depois do almoço)" })]);
    var manha = itensPeriodo(P, dia.value, "manha");
    per.value = dia.value === hoje && manha.length && agora >= manha[manha.length - 1].a ? "tarde" : "manha";
    corpo.appendChild(per);
    var sf = seletorFig({}, function () { previa(); });
    corpo.appendChild(sf.el);
    var cv = h("canvas", { "class": "aviso-cv grade-cv", role: "img", "aria-label": "Prévia da imagem do cronograma" });
    var msg = h("p", { "class": "meta", role: "status" });
    corpo.appendChild(cv); corpo.appendChild(msg);
    function dados() {
      var d = P.dias.filter(function (x) { return x.id === dia.value; })[0], f = sf.valor();
      return { etiqueta: "Programação", titulo: d.titulo ? "Programação do " + d.titulo : "Programação", sub: (DIA_LONGO[d.id] || d.rotulo) + " · " + (per.value === "manha" ? "Manhã" : "Tarde"),
        linhas: linhasGrade(P, d.id, per.value), fig: f.fig, figPos: f.figPos, nome: "aom-2026-cronograma-" + (d.titulo || d.id).toLowerCase().replace(/[^a-z0-9]+/g, "") + "-" + per.value + ".png" };
    }
    function previa() {
      var a = dados();
      msg.textContent = a.linhas.length ? "" : "Nada programado nesse período.";
      window.AomAviso.desenhar(cv, a).catch(function () { msg.textContent = "Não consegui montar a imagem. Recarregue a página."; });
    }
    dia.addEventListener("change", previa); per.addEventListener("change", previa);
    function arquivo(fn) {
      var a = dados();
      if (!a.linhas.length) { toast("Nada programado nesse período.", true); return; }
      var hd = document.createElement("canvas");
      window.AomAviso.desenhar(hd, a, 1).then(function () {
        hd.toBlob(function (b) {
          if (!b) { toast("Não consegui gerar a imagem.", true); return; }
          fn(new File([b], a.nome, { type: "image/png" }));
        }, "image/png");
      }).catch(function () { toast("Não consegui gerar a imagem.", true); });
    }
    function baixar(f) {
      var u = URL.createObjectURL(f), l = h("a", { href: u, download: f.name });
      document.body.appendChild(l); l.click(); l.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      toast("Imagem baixada");
    }
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Baixar (FHD)", onclick: function () { arquivo(baixar); } }),
      h("button", { type: "button", "class": "btn", text: "Compartilhar", onclick: function () {
        arquivo(function (f) { if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () {}); else baixar(f); });
      } })
    ]));
    abrirSheet("Imagem do cronograma", "1080 x 1920 (Full HD), pronta para o WhatsApp. Sem duração nem observações da equipe.", corpo);
    previa();
  }
  var DIA_LONGO = { "2026-12-01": "Terça-feira, 01/12", "2026-12-02": "Quarta-feira, 02/12", "2026-12-03": "Quinta-feira, 03/12", "2026-12-04": "Sexta-feira, 04/12" };
  function imprimirProg(o) {
    var P = programa(), dias = P.dias.filter(function (d) { return !o.dia || d.id === o.dia; });
    var secoes = [];
    var partes = o.per === "separado" ? ["manha", "tarde"] : [o.per || ""];
    dias.forEach(function (d) { partes.forEach(function (pt) { secaoProg(d, pt); }); });
    function secaoProg(d, pt) {
      var its = itensPeriodo(P, d.id, pt);
      if (!its.length) return;
      var tb = h("tbody");
      its.forEach(function (x) {
        var pausa = x.tipo === "pausa" || x.tipo === "refeicao";
        tb.appendChild(h("tr", { "class": pausa ? "im-pausa" : null }, [
          h("td", { "class": "im-hr" }, [h("b", { text: horaTxt(x.a) }), " – " + horaTxt(x.b)]),
          h("td", { "class": "im-dur", text: durTxt((x.b - x.a) / 60000) }),
          h("td", { "class": "im-at" }, [h("b", { text: x.titulo }), x.tema ? h("small", { text: x.tema }) : null]),
          h("td", { "class": "im-pal", text: x.quem || (pausa ? "" : "–") }),
          o.obs ? h("td", { "class": "im-ob", text: x.obs }) : null,
          o.obs ? h("td", { "class": "im-pp" + (x.ppt === "pendente" ? " pend" : ""), text: x.ppt === "recebido" ? "OK" : x.ppt === "pendente" ? "Pendente" : "" }) : null
        ]));
      });
      var ini = its[0], fim = its[its.length - 1];
      secoes.push(h("section", { "class": "im-dia" + (secoes.length ? " quebra" : "") }, [
        h("h2", null, [(d.titulo ? d.titulo + " · " : "") + (DIA_LONGO[d.id] || d.rotulo) + (pt === "manha" ? " · Manhã" : pt === "tarde" ? " · Tarde" : ""), h("span", { text: horaTxt(ini.a) + " às " + horaTxt(fim.b) + " · " + its.length + " itens" })]),
        h("table", { "class": "im-t im-prog" + (o.obs ? " com-obs" : "") }, [
          h("thead", null, [h("tr", null, [h("th", { text: "Horário" }), h("th", { text: "Duração" }), h("th", { text: "Palestra / atividade" }), h("th", { text: "Palestrantes" }), o.obs ? h("th", { text: "Observações" }) : null, o.obs ? h("th", { text: "PPT" }) : null])]),
          tb
        ])
      ]));
    }
    if (!secoes.length) { toast("Nada programado nesse período.", true); return; }
    var doc = h("div", { id: "impressao" }, [
      h("div", { "class": "im-cab" }, [
        h("div", null, [h("p", { "class": "im-ev", text: "AOM 2026 · Annual Operations Meeting" }), h("h1", { text: "Cronograma do evento" }), h("p", { "class": "im-sub", text: "2 e 3 de dezembro de 2026 · Campinas/SP" + (o.obs ? " · versão da equipe" : "") })]),
        h("p", { "class": "im-data", text: "Gerado em " + agoraTxt() + (eu() ? " por " + eu().nome : "") })
      ])
    ].concat(secoes));
    imprimirDoc(doc, "AOM 2026 - Cronograma" + (o.per === "manha" ? " - Manha" : o.per === "tarde" ? " - Tarde" : ""));
  }
  function telaCron() {
    var w = h("div", { "class": "stack pg" });
    var P = programa(), agora = Date.now(), E = estadoProg(P, agora), hoje = diaDe(agora);
    w.appendChild(cardVivo(false));
    if (P.nota || nomeAdmin()) w.appendChild(h("div", { "class": "pg-nota" + (P.nota ? "" : " vazia") }, [
      P.nota ? h("p", { text: P.nota }) : null,
      nomeAdmin() ? h("button", { type: "button", "class": "link", text: P.nota ? "Editar este aviso" : "Escrever um aviso sobre a programação", onclick: function () { comAdmin(abrirNotaProg); } }) : null
    ]));
    if (P.dias.length) {
      var padrao = P.dias.some(function (d) { return d.id === hoje; }) ? hoje : E.atual ? E.atual.dia : E.prox[0] ? E.prox[0].dia : P.dias[P.dias.length - 1].id;
      var sel = state.progDia && P.dias.some(function (d) { return d.id === state.progDia; }) ? state.progDia : padrao;
      w.appendChild(h("h2", { "class": "sec", text: "Programação" }));
      var barra = h("div", { "class": "filters", role: "tablist" });
      P.dias.forEach(function (d) {
        var on = d.id === sel;
        barra.appendChild(h("button", { type: "button", "class": "fchip" + (on ? " on" : ""), role: "tab", "aria-selected": String(on), onclick: function () { state.progDia = d.id; render(); } },
          [d.rotulo + (d.titulo ? " · " + d.titulo : ""), d.id === hoje ? h("span", { text: "Hoje" }) : null]));
      });
      w.appendChild(barra);
      var doDia = P.itens.filter(function (x) { return x.dia === sel; });
      var comPpt = doDia.filter(function (x) { return x.ppt; }), okPpt = comPpt.filter(function (x) { return x.ppt === "recebido"; }).length;
      if (comPpt.length) w.appendChild(h("p", { "class": "meta pg-resumo", text: doDia.length + " itens neste dia · PPT recebido em " + okPpt + " de " + comPpt.length + " apresentações" }));
      var ol = h("ol", { "class": "pg-lista" });
      doDia.forEach(function (x, i) { ol.appendChild(linhaProg(P, x, E, agora, i ? doDia[i - 1] : null)); });
      w.appendChild(doDia.length ? ol : h("p", { "class": "empty pad", text: "Nada programado para este dia." }));
    }
    if (nomeAdmin()) w.appendChild(h("button", { type: "button", "class": "btn ghost pg-add", text: "+ Incluir na programação", onclick: function () { comAdmin(function () { abrirProg(null); }); } }));
    if (P.itens.length) {
      w.appendChild(h("button", { type: "button", "class": "btn ghost pg-pdf", text: "Imagem do cronograma para o WhatsApp", onclick: function () { abrirImagemProg(); } }));
      w.appendChild(h("button", { type: "button", "class": "btn ghost pg-pdf", text: "Gerar PDF do cronograma (A4)", onclick: function () { abrirImpressaoProg(); } }));
    }
    if (admin()) { var rp = botaoRestaurar(["programa"], "programação"); if (rp) w.appendChild(rp); }

    w.appendChild(h("h2", { "class": "sec pg-bast", text: "Bastidores da equipe" }));
    w.appendChild(h("p", { "class": "muted", text: "Roteiro interno do staff. Tudo recolhido para não pesar. Toque para abrir." }));
    var dias = C("dias").map(function (d, i) {
      var ul = h("ul", { "class": "bul" }); (d.itens || []).forEach(function (x) { ul.appendChild(h("li", { text: x })); });
      return acordeao("d" + i, d.data + " · " + d.titulo, [ul, nomeAdmin() ? botaoLink("Editar ou remover este dia", function () { comAdmin(function () { abrirDia(i); }); }) : null]);
    });
    w.appendChild(h("h3", { "class": "pg-h3", text: "Dia a dia" }));
    dias.forEach(function (x) { w.appendChild(x); });
    if (nomeAdmin()) w.appendChild(botaoLink("Adicionar dia", function () { comAdmin(function () { abrirDia(null); }); }));
    w.appendChild(h("h3", { "class": "pg-h3", text: "Roteiro hora a hora" }));
    var rot = C("roteiro");
    w.appendChild(h("p", { "class": "muted", text: rot.nota || "" }));
    if (nomeAdmin()) w.appendChild(botaoLink("Editar o texto acima", function () { comAdmin(abrirNotaRoteiro); }));
    rot.fases.forEach(function (f, i) {
      var ul = h("ul", { "class": "hora" });
      (f.itens || []).forEach(function (it) {
        ul.appendChild(h("li", null, [h("span", { "class": "h", text: it[0] }), h("div", null, [h("b", { text: it[1] }), it[2] ? h("div", { "class": "t-desc", text: it[2] }) : null])]));
      });
      w.appendChild(acordeao("r" + i, f.nome, [ul, nomeAdmin() ? botaoLink("Editar ou remover esta fase", function () { comAdmin(function () { abrirFase(i); }); }) : null], (f.itens || []).length + " itens"));
    });
    if (nomeAdmin()) w.appendChild(botaoLink("Adicionar fase ao roteiro", function () { comAdmin(function () { abrirFase(null); }); }));
    if (admin()) { var rs = botaoRestaurar(["dias", "roteiro"], "cronograma"); if (rs) w.appendChild(rs); }
    return w;
  }

  function telaAvisos() {
    var w = h("div", { "class": "stack avisos" });
    if (nomeAdmin()) w.appendChild(h("button", { type: "button", "class": "btn novo-aviso", text: "Novo aviso", onclick: function () { comAdmin(function () { abrirAviso(null); }); } }));
    var lista = fixos().concat(state.avisos || []);
    lista.forEach(function (a) {
      var cv = h("canvas", { "class": "aviso-cv", role: "img", "aria-label": a.titulo + ". Imagem pronta para o WhatsApp." });
      var msg = h("p", { "class": "meta", role: "status" });
      var pronto = window.AomAviso.desenhar(cv, a).catch(function () { msg.textContent = "Não consegui montar a imagem. Recarregue a página."; });
      function arquivo(fn) {
        var hd = document.createElement("canvas");
        window.AomAviso.desenhar(hd, a, 2).then(function () {
          hd.toBlob(function (b) {
            if (!b) { msg.textContent = "Não consegui gerar a imagem."; return; }
            fn(new File([b], "aom-2026-" + a.id + ".png", { type: "image/png" }));
          }, "image/png");
        }).catch(function () { msg.textContent = "Não consegui gerar a imagem."; });
      }
      function baixar(f) {
        var u = URL.createObjectURL(f), l = h("a", { href: u, download: f.name });
        document.body.appendChild(l); l.click(); l.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        toast("Imagem baixada");
      }
      var enviar = h("button", { type: "button", "class": "btn", text: "Compartilhar imagem", onclick: function () {
        arquivo(function (f) {
          if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () {});
          else baixar(f);
        });
      } });
      var baixa = h("button", { type: "button", "class": "btn ghost", text: "Baixar imagem", onclick: function () { arquivo(baixar); } });
      var copia = h("button", { type: "button", "class": "btn ghost", text: "Copiar texto", onclick: function () {
        var t = window.AomAviso.texto(a);
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("Texto copiado"); }, function () { toast("Não consegui copiar.", true); });
        else toast("Seu navegador não permite copiar daqui.", true);
      } });
      var zap = h("button", { type: "button", "class": "btn ghost", text: "Abrir no WhatsApp", onclick: function () {
        window.open("https://wa.me/?text=" + encodeURIComponent(window.AomAviso.texto(a)), "_blank", "noopener");
      } });
      var botoes = [enviar, baixa, copia, zap];
      if (nomeAdmin()) botoes.push(h("button", { type: "button", "class": "btn ghost", text: "Editar", onclick: function () {
        comAdmin(function () { if (a.tipo === "rg") abrirRG(a); else if (a.grupos) abrirGuia(a); else abrirAviso(a); });
      } }));
      w.appendChild(cartao(window.AomAviso.preencher({ t: a.titulo }).t.replace(/\n/g, " "), a.custom ? (a.por ? "Editado por " + a.por + (a.em ? ", " + a.em : "") : "Imagem pronta para o WhatsApp.") : a.tipo === "contagem" ? "O relógio se atualiza sozinho toda vez que a imagem é gerada." : "Imagem 1080 x 1080 pronta para o WhatsApp.", [cv, h("div", { "class": "acoes" }, botoes), msg]));
    });
    if (!lista.length) w.appendChild(h("p", { "class": "empty pad", text: "Nenhum aviso por enquanto." }));
    else {
      var ul = h("ul", { "class": "bul" });
      ["No celular: toque em Compartilhar imagem e escolha o WhatsApp.", "No computador: baixe a imagem e arraste para a conversa.", "Copiar texto leva a mesma mensagem, para colar junto com a imagem."].forEach(function (x) { ul.appendChild(h("li", { text: x })); });
      w.appendChild(cartao("Como enviar", null, [ul]));
    }
    if (admin()) { var rs = botaoRestaurar(["avisosFixos"], "guia de camisas, contagem regressiva e RG do Thom"); if (rs) w.appendChild(rs); }
    return w;
  }

  function abrirAviso(a) {
    var novo = !a, fixo = !!(a && a.tipo === "contagem");
    var corpo = h("div", { "class": "form" });
    function campo(rot, id, valor, ph, area, linhas, max) {
      corpo.appendChild(h("label", { "class": "lbl", "for": id, text: rot }));
      var el = area ? h("textarea", { id: id, rows: String(linhas || 7), maxlength: String(max || 1800), placeholder: ph || "" }) : h("input", { id: id, type: "text", maxlength: "120", placeholder: ph || "" });
      el.value = valor || ""; corpo.appendChild(el);
      return el;
    }
    var et = campo("Etiqueta (canto da imagem)", "a-et", novo ? "Aviso à equipe" : a.etiqueta, "Ex.: Aviso aos participantes");
    var ti = campo("Título", "a-ti", novo ? "" : a.titulo, "Ex.: Mudança de horário");
    var su = campo("Subtítulo (opcional)", "a-su", novo ? "AOM 2026 · 2 e 3 de dezembro · Campinas/SP" : a.sub, "");
    var lg = fixo ? campo("Texto abaixo do relógio", "a-lg", a.legenda, "Ex.: para a abertura, quarta (02/12), às 8h30") : null;
    var tx = campo("Mensagem", "a-tx", novo ? "" : a.texto, "Uma ideia por linha. Comece a linha com - para virar tópico. Linha em branco separa os blocos. *Entre asteriscos* fica em negrito.", true);
    corpo.appendChild(h("div", { "class": "aviso-ajuda" }, [
      h("button", { type: "button", "class": "chip", text: "+ Contagem regressiva", onclick: function () {
        var s = tx.selectionStart || tx.value.length, e = tx.selectionEnd || s;
        tx.value = tx.value.slice(0, s) + "{contagem}" + tx.value.slice(e);
        tx.focus(); tx.selectionStart = tx.selectionEnd = s + 10; previa();
      } }),
      h("p", { "class": "meta", text: "{contagem} vira “" + window.AomAviso.preencher({ t: "{contagem}" }).t + "” e se atualiza sozinho (use {Contagem} no começo da frase). Escreva *assim* para negrito, na imagem e no WhatsApp. Emojis funcionam. Uma linha só com um link vai apenas no texto do WhatsApp, não na imagem." })
    ]));
    var dr = campo("Destaque: título (opcional)", "a-dr", novo ? "" : a.dr, "Ex.: Importante:");
    var dt = campo("Destaque: texto (opcional)", "a-dt", novo ? "" : a.dt, "Aparece na caixa laranja no fim da imagem. Pode quebrar linha e usar *negrito*.", true, 6, 800);
    corpo.appendChild(h("label", { "class": "lbl", text: "Prévia da imagem" }));
    var cv = h("canvas", { "class": "aviso-cv", role: "img", "aria-label": "Prévia do aviso" });
    var sf = seletorFig(novo ? {} : a, function () { previa(); });
    corpo.appendChild(sf.el);
    corpo.appendChild(cv);
    function atual() {
      var f = sf.valor(), v = { id: novo ? "" : a.id, etiqueta: et.value.trim(), titulo: ti.value.trim(), sub: su.value.trim(), texto: tx.value, dr: dr.value.trim(), dt: dt.value.trim(), fig: f.fig, figPos: f.figPos };
      if (fixo) { v.tipo = "contagem"; v.legenda = lg.value.trim(); }
      return v;
    }
    var tmr;
    function previa() { clearTimeout(tmr); tmr = setTimeout(function () { var v = atual(); if (!v.titulo) v.titulo = "Título do aviso"; window.AomAviso.desenhar(cv, v).catch(function () {}); }, 250); }
    [et, ti, su, tx, dr, dt, lg].forEach(function (el) { if (el) el.addEventListener("input", previa); });
    previa();
    var botoes = [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: "Salvar aviso", onclick: function () {
        var v = atual();
        if (!v.titulo) { ti.focus(); toast("O aviso precisa de um título.", true); return; }
        exigirNome(function () {
          fecharSheet();
          if (fixo) salvarCont("avisosFixos", C("avisosFixos").map(function (x) { return x.id === a.id ? v : x; }), "Aviso atualizado");
          else salvarAviso(v);
        });
      } })
    ];
    corpo.appendChild(h("div", { "class": "btns" }, botoes));
    if (!novo) {
      var zona = h("div", { "class": "apagar" });
      var desenharApagar = function (conf) {
        zona.textContent = "";
        if (!conf) zona.appendChild(h("button", { type: "button", "class": "link danger", text: "Apagar este aviso", onclick: function () { desenharApagar(true); } }));
        else {
          zona.appendChild(h("p", { "class": "meta", text: "Apagar este aviso para todos? Isso não dá para desfazer." }));
          zona.appendChild(h("div", { "class": "btns" }, [
            h("button", { type: "button", "class": "btn ghost", text: "Não apagar", onclick: function () { desenharApagar(false); } }),
            h("button", { type: "button", "class": "btn danger", text: "Sim, apagar", onclick: function () {
              fecharSheet();
              if (fixo) exigirNome(function () { salvarCont("avisosFixos", C("avisosFixos").filter(function (x) { return x.id !== a.id; }), "Aviso apagado"); });
              else apagarAviso(a);
            } })
          ]));
        }
      };
      desenharApagar(false);
      corpo.appendChild(zona);
    }
    abrirSheet(novo ? "Novo aviso" : fixo ? "Editar contagem regressiva" : "Editar aviso", fixo ? "O relógio se atualiza sozinho com o tempo que falta para a abertura." : "Prévia no padrão AOM, pronta para o WhatsApp.", corpo);
  }
  function salvarAviso(v) {
    var quem = eu() ? eu().rotulo : "";
    if (state.modo === "local") {
      v.custom = true; v.por = quem; v.em = agoraTxt();
      if (!v.id) { v.id = "V-" + Date.now().toString(36); state.avisos.push(v); }
      else state.avisos = state.avisos.map(function (x) { return x.id === v.id ? v : x; });
      LS.setItem("aom-avisos", JSON.stringify(state.avisos));
      render(); toast("Aviso salvo neste aparelho"); return;
    }
    toast("Salvando...");
    enviar({ por: quem, aviso: v }).then(function (r) {
      if (!r || !r.ok) throw new Error("falha");
      toast("Aviso salvo"); return sincronizar();
    }).catch(function () { toast("Não consegui salvar o aviso. Confira se o script da planilha foi atualizado.", true); });
  }
  function apagarAviso(a) {
    if (state.modo === "local") {
      state.avisos = state.avisos.filter(function (x) { return x.id !== a.id; });
      LS.setItem("aom-avisos", JSON.stringify(state.avisos));
      render(); toast("Aviso apagado neste aparelho"); return;
    }
    enviar({ por: eu() ? eu().rotulo : "", avisoApagar: a.id }).then(function (r) {
      if (!r || !r.ok) throw new Error("falha");
      state.avisos = state.avisos.filter(function (x) { return x.id !== a.id; });
      render(); toast("Aviso apagado");
    }).catch(function () { toast("Não consegui apagar o aviso.", true); });
  }

  /* ---------- edição de conteúdo ---------- */
  function comAdmin(fn) { if (admin()) fn(); else abrirPin(fn, true); }
  function listaLinhas(s) { return String(s || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean); }
  function partes(l) { return String(l).split("|").map(function (x) { return x.trim(); }); }

  function salvarCont(secao, valor, msg) {
    var antes = state.cont[secao];
    if (valor === null) delete state.cont[secao]; else state.cont[secao] = valor;
    reindexar(); render();
    if (state.modo === "local") { LS.setItem("aom-cont", JSON.stringify(state.cont)); toast(msg || "Salvo neste aparelho"); return Promise.resolve(); }
    toast("Salvando...");
    return enviar({ por: eu() ? eu().rotulo : "", conteudo: { secao: secao, valor: valor } }).then(function (r) {
      if (!r || !r.ok) throw new Error(r && r.erro || "falha");
      toast(msg || "Salvo");
    }).catch(function () {
      if (antes === undefined) delete state.cont[secao]; else state.cont[secao] = antes;
      reindexar(); render();
      toast("Não consegui salvar. Confira se o script da planilha foi atualizado.", true);
    });
  }

  function confirmar(titulo, msg, rot, fn) {
    var corpo = h("div", { "class": "form" }, [
      h("p", { "class": "desc", text: msg }),
      h("div", { "class": "btns" }, [
        h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
        h("button", { type: "button", "class": "btn danger", text: rot, onclick: function () { exigirNome(function () { fecharSheet(); fn(); }); } })
      ])
    ]);
    abrirSheet(titulo, null, corpo);
  }
  function botaoRestaurar(secoes, rotulo) {
    if (!secoes.some(function (s) { return state.cont[s] !== undefined; })) return null;
    return h("div", { "class": "apagar" }, [h("button", { type: "button", "class": "link", text: "Restaurar " + rotulo + " ao padrão original", onclick: function () {
      confirmar("Restaurar o padrão?", "As alterações feitas pelo painel em " + rotulo + " serão descartadas para todos.", "Sim, restaurar", function () {
        secoes.reduce(function (p, s) { return p.then(function () { return state.cont[s] !== undefined ? salvarCont(s, null, "Padrão restaurado") : null; }); }, Promise.resolve());
      });
    } })]);
  }

  var THOM = [["1", "Espiando", 1], ["2", "Sorrindo", 1], ["3", "Animado", 0], ["4", "Sapeca", 0], ["5", "Curioso", 1], ["6", "Com a camisa", 0], ["7", "Comendo", 1], ["8", "Happy hour", 1], ["9", "Com a identidade", 0]];
  var THOM_ZOOM = { "1": 1.03, "2": 1.2, "5": 1.1, "7": 1.62, "8": 1.47 };
  function seletorFig(ini, aoMudar) {
    var box = h("div", { "class": "figsel" });
    var chk = h("input", { type: "checkbox", id: "fig-on" });
    chk.checked = !!ini.fig;
    var sel = THOM.some(function (t) { return t[0] === ini.fig; }) ? ini.fig : "1";
    var grade = h("div", { "class": "thom-grid", role: "radiogroup", "aria-label": "Escolha o Thom" });
    var bts = THOM.map(function (t) {
      var im = h("img", { src: "assets/img/thom-" + t[0] + ".webp", alt: "", loading: "lazy" });
      if (t[2]) { var z = Math.round((THOM_ZOOM[t[0]] || 1) * 100) + "%"; im.style.width = z; im.style.height = z; }
      var b = h("button", { type: "button", "class": "thom-op" + (t[2] ? " lado" : ""), role: "radio", onclick: function () { sel = t[0]; marcar(); aoMudar(); } },
        [h("span", { "class": "mini" }, [im]), h("span", { text: t[1] })]);
      grade.appendChild(b); return b;
    });
    var dica = h("p", { "class": "meta" });
    function marcar() {
      grade.hidden = dica.hidden = !chk.checked;
      bts.forEach(function (b, i) { b.setAttribute("aria-checked", String(THOM[i][0] === sel)); });
      var lado = THOM.some(function (t) { return t[0] === sel && t[2]; });
      dica.textContent = lado ? "Este Thom fica no canto de baixo, à direita, e o texto se ajusta ao lado dele." : "Este Thom fica centralizado embaixo do texto, e o logo da Thomson Reuters vai para a direita.";
    }
    chk.addEventListener("change", function () { marcar(); aoMudar(); });
    box.appendChild(h("label", { "class": "chk", "for": "fig-on" }, [chk, h("span", { text: "Inserir o Thom no anúncio" })]));
    box.appendChild(dica);
    box.appendChild(grade);
    marcar();
    return { el: box, valor: function () { return chk.checked ? { fig: sel, figPos: "dir" } : { fig: "", figPos: "" }; } };
  }

  function abrirEditor(o) {
    var corpo = h("div", { "class": "form" }), els = {};
    o.campos.forEach(function (c, i) {
      var id = "ed-" + i;
      corpo.appendChild(h("label", { "class": "lbl", "for": id, text: c.rot }));
      var el = c.ta ? h("textarea", { id: id, rows: String(c.rows || 4), maxlength: String(c.max || 1500), placeholder: c.ph || "" })
        : h("input", { id: id, type: "text", maxlength: String(c.max || 120), placeholder: c.ph || "" });
      el.value = c.valor || "";
      if (c.ro) { el.readOnly = true; el.className = "ro"; }
      corpo.appendChild(el); els[c.k] = el;
      if (c.dica) corpo.appendChild(h("p", { "class": "meta", text: c.dica }));
    });
    if (o.extra) corpo.appendChild(o.extra);
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: "Salvar", onclick: function () {
        var v = {}; Object.keys(els).forEach(function (k) { v[k] = els[k].value; });
        var erro = o.valida ? o.valida(v) : "";
        if (erro) { toast(erro, true); return; }
        exigirNome(function () { fecharSheet(); o.aplicar(v); });
      } })
    ]));
    if (o.apagar) {
      var zona = h("div", { "class": "apagar" });
      var desenhar = function (conf) {
        zona.textContent = "";
        if (!conf) zona.appendChild(h("button", { type: "button", "class": "link danger", text: o.rotApagar || "Apagar", onclick: function () { desenhar(true); } }));
        else {
          zona.appendChild(h("p", { "class": "meta", text: o.msgApagar || "Apagar para todos? Isso não dá para desfazer." }));
          zona.appendChild(h("div", { "class": "btns" }, [
            h("button", { type: "button", "class": "btn ghost", text: "Não apagar", onclick: function () { desenhar(false); } }),
            h("button", { type: "button", "class": "btn danger", text: "Sim, apagar", onclick: function () { exigirNome(function () { fecharSheet(); o.apagar(); }); } })
          ]));
        }
      };
      desenhar(false); corpo.appendChild(zona);
    }
    abrirSheet(o.titulo, o.sub || null, corpo);
  }

  function pessoaMin(p) { return { nome: p.nome, rotulo: p.rotulo, papel: p.papel || "", resp: (p.resp || []).slice() }; }
  function abrirPessoa(p) {
    var novo = !p, admins = D.admins || [];
    abrirEditor({
      titulo: novo ? "Adicionar pessoa" : p.nome, sub: novo ? "Só o primeiro nome e a inicial do sobrenome, como na planilha." : p.rotulo,
      campos: [
        { k: "nome", rot: "Primeiro nome", valor: novo ? "" : p.nome, ro: !novo, max: 24 },
        { k: "ini", rot: "Inicial do sobrenome", valor: novo ? "" : p.rotulo.replace(/\.$/, "").split(" ").pop(), ro: !novo, max: 1, ph: "Ex.: S" },
        { k: "papel", rot: "Função no evento", valor: novo ? "" : p.papel, max: 80, ph: "Ex.: Recepção" },
        { k: "resp", rot: "Responsabilidades", ta: true, rows: 5, valor: novo ? "" : p.resp.join("\n"), dica: "Uma por linha." }
      ],
      valida: function (v) {
        if (!novo) return "";
        var n = v.nome.trim();
        if (!/^[A-Za-z\u00c0-\u00ff'-]+$/.test(n)) return "Escreva só o primeiro nome, sem espaços.";
        if (!/^[A-Za-z\u00c0-\u00ff]$/.test(v.ini.trim())) return "Escreva uma letra para a inicial do sobrenome.";
        if (byNome[n]) return "Já existe alguém com esse nome na equipe.";
        return "";
      },
      aplicar: function (v) {
        var lista = equipeAtual().map(pessoaMin);
        var nova = { nome: novo ? v.nome.trim() : p.nome, rotulo: novo ? v.nome.trim() + " " + v.ini.trim().toUpperCase() + "." : p.rotulo, papel: v.papel.trim(), resp: listaLinhas(v.resp) };
        if (novo) lista.push(nova); else lista = lista.map(function (x) { return x.nome === p.nome ? nova : x; });
        salvarCont("equipe", lista, novo ? nova.nome + " entrou na equipe" : "Equipe atualizada");
      },
      apagar: !novo && admins.indexOf(p.nome) < 0 ? function () {
        salvarCont("equipe", equipeAtual().map(pessoaMin).filter(function (x) { return x.nome !== p.nome; }), p.nome + " saiu da equipe");
      } : null,
      rotApagar: "Remover " + (p ? p.nome : "") + " da equipe",
      msgApagar: "Remover da equipe? As tarefas dessa pessoa continuam na lista, mas sem vínculo com um nome."
    });
  }

  function abrirRegras() {
    abrirEditor({
      titulo: "Regras e links", sub: "Aparecem na aba Equipe.",
      campos: [
        { k: "regras", rot: "Regras da equipe", ta: true, rows: 8, valor: C("regras").join("\n"), dica: "Uma regra por linha." },
        { k: "links", rot: "Links (Zello e outros)", ta: true, rows: 4, valor: C("links").map(function (l) { return l.nome + " | " + l.url; }).join("\n"), dica: "Um por linha, assim: Nome | https://endereço" }
      ],
      valida: function (v) {
        var ruim = listaLinhas(v.links).some(function (l) { var p = partes(l); return !p[0] || !/^https:\/\//i.test(p[1] || ""); });
        return ruim ? "Cada link precisa de um nome e de um endereço que comece com https://" : "";
      },
      aplicar: function (v) {
        var links = listaLinhas(v.links).map(function (l) { var p = partes(l); return { nome: p[0], url: p.slice(1).join("|").trim() }; });
        salvarCont("regras", listaLinhas(v.regras), "Regras salvas").then(function () { return salvarCont("links", links, "Regras e links salvos"); });
      }
    });
  }

  function abrirDia(i) {
    var novo = i === null, d = novo ? { data: "", titulo: "", itens: [] } : C("dias")[i];
    abrirEditor({
      titulo: novo ? "Adicionar dia" : "Editar dia", sub: novo ? null : d.data + " · " + d.titulo,
      campos: [
        { k: "data", rot: "Data", valor: d.data, ph: "Ex.: Seg 30/11", max: 30 },
        { k: "titulo", rot: "Título", valor: d.titulo, max: 90 },
        { k: "itens", rot: "O que acontece", ta: true, rows: 8, valor: (d.itens || []).join("\n"), dica: "Um item por linha." }
      ],
      valida: function (v) { return v.titulo.trim() ? "" : "O dia precisa de um título."; },
      aplicar: function (v) {
        var lista = C("dias").slice(), nd = { data: v.data.trim(), titulo: v.titulo.trim(), itens: listaLinhas(v.itens) };
        if (novo) lista.push(nd); else lista[i] = nd;
        salvarCont("dias", lista, "Cronograma atualizado");
      },
      apagar: novo ? null : function () { var lista = C("dias").slice(); lista.splice(i, 1); salvarCont("dias", lista, "Dia removido"); },
      rotApagar: "Remover este dia", msgApagar: "Remover este dia do cronograma? Isso não dá para desfazer."
    });
  }
  function salvarRoteiro(r, msg) { return salvarCont("roteiro", r, msg || "Roteiro atualizado"); }
  function abrirNotaRoteiro() {
    var r = C("roteiro");
    abrirEditor({
      titulo: "Texto do roteiro", campos: [{ k: "nota", rot: "Texto de apresentação", ta: true, rows: 3, valor: r.nota || "", max: 400 }],
      aplicar: function (v) { salvarRoteiro({ nota: v.nota.trim(), fases: r.fases }); }
    });
  }
  function abrirFase(i) {
    var novo = i === null, r = C("roteiro"), f = novo ? { nome: "", itens: [] } : r.fases[i];
    abrirEditor({
      titulo: novo ? "Adicionar fase" : "Editar fase", sub: novo ? null : f.nome,
      campos: [
        { k: "nome", rot: "Nome da fase", valor: f.nome, ph: "Ex.: Evento, dia 1 (02/12)", max: 90 },
        { k: "itens", rot: "Horários", ta: true, rows: 10, max: 4000, valor: (f.itens || []).map(function (it) { return it[2] ? it.join(" | ") : it[0] + " | " + it[1]; }).join("\n"), dica: "Uma linha por item: horário | o que fazer | detalhe (opcional)" }
      ],
      valida: function (v) { return v.nome.trim() ? "" : "A fase precisa de um nome."; },
      aplicar: function (v) {
        var itens = listaLinhas(v.itens).map(function (l) { var p = partes(l); return p.length === 1 ? ["", p[0], ""] : [p[0], p[1], p.slice(2).join(" | ")]; });
        var fases = r.fases.slice(), nf = { nome: v.nome.trim(), itens: itens };
        if (novo) fases.push(nf); else fases[i] = nf;
        salvarRoteiro({ nota: r.nota, fases: fases });
      },
      apagar: novo ? null : function () { var fases = r.fases.slice(); fases.splice(i, 1); salvarRoteiro({ nota: r.nota, fases: fases }, "Fase removida"); },
      rotApagar: "Remover esta fase", msgApagar: "Remover esta fase e todos os horários dela? Isso não dá para desfazer."
    });
  }

  var RG_PADRAO = {
    id: "rg", tipo: "rg", etiqueta: "Aviso aos participantes", titulo: "🪪 Prazer, eu sou o Thom!", sub: "O mascote oficial do AOM 2026 tirou o RG",
    nome: "Thom", filiacao: "Thomson Reuters e Time de Operações", naturalidade: "Campinas/SP", nascimento: "02/12/2026",
    origem: "AOM 2026 · Annual Operations Meeting", cpf: "AOM.2026.000-01", assinatura: "Thom",
    dr: "Encontrou o Thom por aí?", dt: "Tire uma foto com ele e mande no grupo do evento! 📸", fig: "9", figPos: "dir"
  };
  function fixos() {
    var l = C("avisosFixos") || [];
    if (!l.some(function (x) { return x.id === "rg"; })) l = [RG_PADRAO].concat(l);
    return l.filter(function (x) { return !x.oculto; });
  }
  function gravarFixo(n, msg) {
    var l = (C("avisosFixos") || []).slice(), i = -1;
    l.forEach(function (x, j) { if (x.id === n.id) i = j; });
    if (i >= 0) l[i] = n; else l.unshift(n);
    salvarCont("avisosFixos", l, msg);
  }
  function abrirRG(a) {
    var campos = [
      { k: "etiqueta", rot: "Etiqueta (canto da imagem)", valor: a.etiqueta, max: 60 },
      { k: "titulo", rot: "Título", ta: true, rows: 2, valor: a.titulo, max: 120, dica: "Uma quebra de linha separa o título em duas linhas." },
      { k: "sub", rot: "Subtítulo", valor: a.sub, max: 120 },
      { k: "nome", rot: "RG: nome", valor: a.nome, max: 40 },
      { k: "filiacao", rot: "RG: filiação", valor: a.filiacao, max: 80 },
      { k: "naturalidade", rot: "RG: naturalidade", valor: a.naturalidade, max: 40 },
      { k: "nascimento", rot: "RG: data de nascimento", valor: a.nascimento, max: 30 },
      { k: "origem", rot: "RG: documento de origem", valor: a.origem, max: 60 },
      { k: "cpf", rot: "RG: CPF", valor: a.cpf, max: 30 },
      { k: "assinatura", rot: "RG: assinatura", valor: a.assinatura, max: 30 },
      { k: "dr", rot: "Caixa laranja: título (opcional)", valor: a.dr, max: 60 },
      { k: "dt", rot: "Caixa laranja: texto (opcional)", ta: true, rows: 3, valor: a.dt, max: 600, dica: "Deixe vazio para tirar a caixa. Pode usar *negrito* e emojis." }
    ];
    var cv = h("canvas", { "class": "aviso-cv", role: "img", "aria-label": "Prévia do RG do Thom" });
    function ler() {
      var n = JSON.parse(JSON.stringify(a)), f = sf.valor();
      campos.forEach(function (c, i) { var el = document.getElementById("ed-" + i); if (el) n[c.k] = el.value.trim(); });
      n.fig = f.fig; n.figPos = f.figPos; n.tipo = "rg"; n.id = "rg"; delete n.oculto;
      return n;
    }
    var tmr;
    function previa() { clearTimeout(tmr); tmr = setTimeout(function () { window.AomAviso.desenhar(cv, ler()).catch(function () {}); }, 200); }
    var sf = seletorFig(a, previa);
    abrirEditor({
      extra: h("div", null, [sf.el, cv]),
      titulo: "Editar o RG do Thom", sub: "Os dados aparecem no documento. Pronto para o WhatsApp.", campos: campos,
      valida: function (v) { return v.titulo.trim() ? "" : "O aviso precisa de um título."; },
      aplicar: function () { gravarFixo(ler(), "Aviso atualizado"); },
      apagar: function () { gravarFixo({ id: "rg", oculto: true }, "Aviso apagado"); },
      rotApagar: "Apagar este aviso", msgApagar: "Apagar o RG do Thom para todos? Dá para trazer de volta em “Restaurar ao padrão original”."
    });
    campos.forEach(function (c, i) { var el = document.getElementById("ed-" + i); if (el) el.addEventListener("input", previa); });
    var elNome = document.getElementById("ed-3"), nomeAntes = elNome ? elNome.value.trim() : "";
    if (elNome) elNome.addEventListener("change", function () {
      var novo = elNome.value.trim();
      if (!novo || !nomeAntes || novo === nomeAntes) { if (novo) nomeAntes = novo; return; }
      var re;
      try { re = new RegExp("(^|[^\\p{L}\\p{N}])" + nomeAntes.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", "giu"); } catch (e) { re = null; }
      if (re) ["titulo", "sub", "assinatura", "dr", "dt"].forEach(function (k) {
        var i = campos.map(function (c) { return c.k; }).indexOf(k), el = document.getElementById("ed-" + i);
        if (el) el.value = el.value.replace(re, function (m0, p) { return p + novo; });
      });
      nomeAntes = novo; previa();
      toast("Nome trocado também no título, na assinatura e na caixa laranja");
    });
    window.AomAviso.desenhar(cv, a).catch(function () {});
  }

  function abrirGuia(a) {
    var campos = [
      { k: "etiqueta", rot: "Etiqueta (canto da imagem)", valor: a.etiqueta, max: 60 },
      { k: "titulo", rot: "Título", ta: true, rows: 2, valor: a.titulo, max: 120, dica: "Uma quebra de linha separa o título em duas linhas." },
      { k: "sub", rot: "Subtítulo", valor: a.sub, max: 120 }
    ];
    a.grupos.forEach(function (g, i) {
      campos.push({ k: "gn" + i, rot: "Bloco " + (i + 1) + ": nome", valor: g.nome, max: 30 });
      campos.push({ k: "gl" + i, rot: "Bloco " + (i + 1) + ": legenda", valor: g.legenda, max: 60 });
      campos.push({ k: "gi" + i, rot: "Bloco " + (i + 1) + ": itens", ta: true, rows: 4, valor: g.itens.map(function (it) { return it[0] + " | " + it[1]; }).join("\n"), dica: "Uma linha por item: quando | o que usar" });
    });
    campos.push({ k: "r0", rot: "Caixa laranja: título", valor: a.regra[0], max: 60 });
    campos.push({ k: "r1", rot: "Caixa laranja: texto", ta: true, rows: 8, valor: a.regra[1], max: 1200, dica: "Pode quebrar linha, deixar linha em branco entre os itens e usar *negrito*." });
    var cvG = h("canvas", { "class": "aviso-cv", role: "img", "aria-label": "Prévia do anúncio" });
    var sfG = seletorFig(a, function () { var f = sfG.valor(), p = JSON.parse(JSON.stringify(a)); p.fig = f.fig; p.figPos = f.figPos; window.AomAviso.desenhar(cvG, p).catch(function () {}); });
    var extra = h("div", null, [sfG.el, cvG]);
    window.AomAviso.desenhar(cvG, a).catch(function () {});
    abrirEditor({
      extra: extra,
      titulo: "Editar aviso", sub: "Guia pronto para o WhatsApp.", campos: campos,
      valida: function (v) { return v.titulo.trim() ? "" : "O aviso precisa de um título."; },
      aplicar: function (v) {
        var n = JSON.parse(JSON.stringify(a));
        var fg = sfG.valor(); n.fig = fg.fig; n.figPos = fg.figPos;
        n.etiqueta = v.etiqueta.trim(); n.titulo = v.titulo.trim(); n.sub = v.sub.trim();
        n.grupos.forEach(function (g, i) {
          g.nome = v["gn" + i].trim(); g.legenda = v["gl" + i].trim();
          g.itens = listaLinhas(v["gi" + i]).map(function (l) { var p = partes(l); return [p[0], p.slice(1).join(" | ")]; });
        });
        n.regra = [v.r0.trim(), v.r1.trim()];
        salvarCont("avisosFixos", C("avisosFixos").map(function (x) { return x.id === a.id ? n : x; }), "Aviso atualizado");
      },
      apagar: function () { salvarCont("avisosFixos", C("avisosFixos").filter(function (x) { return x.id !== a.id; }), "Aviso apagado"); },
      rotApagar: "Apagar este aviso", msgApagar: "Apagar este aviso para todos?"
    });
  }

  /* ---------- camisetas ---------- */
  state.cam = {}; state.camPend = {}; state.camGrupo = "todos"; state.camFalta = true; state.camBusca = ""; state.camFilial = "";
  if (state.modo === "local") { try { state.cam = JSON.parse(LS.getItem("aom-cam") || "{}"); } catch (e) {} setTimeout(decifrarNovas, 0); }
  var TAM = ["PP", "P", "M", "G", "GG", "XG", "G1", "G2", "G3"];
  function semAcento(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function pessoaCurta(nome) { var p = String(nome).trim().split(/\s+/); return p.length > 1 ? p[0] + " " + p[p.length - 1].charAt(0).toUpperCase() + "." : p[0]; }
  function entregue(p) { var r = state.cam[p.id]; return !!(r && r.e); }
  function camOk() { return state.modo === "local" || state.versaoScript === null || state.versaoScript >= 8; }
  function nomeCurto(rot) { return byRotulo[rot] ? byRotulo[rot].nome : rot; }
  var camChave = null, camDec = {};
  function b64e(buf) { var s = ""; new Uint8Array(buf).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function b64d(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function chaveCam() {
    if (camChave) return camChave;
    var code = ""; try { code = window.sessionStorage.getItem("aom-code") || ""; } catch (e) {}
    var enc = new TextEncoder();
    camChave = crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]).then(function (base) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: enc.encode("aom-2026-camisetas"), iterations: 100000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    });
    return camChave;
  }
  function cifrar(obj) {
    return chaveCam().then(function (k) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(JSON.stringify(obj))).then(function (ct) {
        var u = new Uint8Array(12 + ct.byteLength); u.set(iv, 0); u.set(new Uint8Array(ct), 12); return b64e(u);
      });
    });
  }
  function decifrar(s) {
    return chaveCam().then(function (k) {
      var u = b64d(s);
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, k, u.slice(12)).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
    });
  }
  function decifrarNovas() {
    var falta = Object.keys(state.cam || {}).filter(function (id) { var r = state.cam[id]; return id.charAt(0) === "n" && r && r.d && !camDec[r.d]; });
    if (!falta.length) return;
    Promise.all(falta.map(function (id) {
      var d = state.cam[id].d;
      return decifrar(d).then(function (o) { camDec[d] = o; }, function () { camDec[d] = { erro: true }; });
    })).then(function () { if (!sheetAberto() && !digitando()) render(); });
  }
  function listaCam() {
    var extras = [];
    Object.keys(state.cam || {}).forEach(function (id) {
      var r = state.cam[id], o = r && r.d ? camDec[r.d] : null;
      if (id.charAt(0) !== "n" || !o || o.erro) return;
      extras.push({ id: id, extra: true, nome: o.nome || "", origem: o.origem || "", filial: o.filial || "", area: o.area || "", quarto: o.quarto || "", polo: o.polo || "", tee: o.tee || "" });
    });
    return (D.camisetas || []).concat(extras);
  }
  function opcoes(lista, k) {
    var c = {}; lista.forEach(function (p) { if (p[k]) c[p[k]] = 1; });
    return Object.keys(c).sort(function (a, b) { return semAcento(a) < semAcento(b) ? -1 : 1; });
  }
  function abrirPessoaCam(p) {
    var novo = !p, L = listaCam();
    if (!camOk()) { toast("Falta atualizar o script da planilha para salvar.", true); return; }
    var corpo = h("div", { "class": "form" });
    function lbl(t, id) { corpo.appendChild(h("label", { "class": "lbl", "for": id, text: t })); }
    function txt(t, id, v, ph, lista) {
      lbl(t, id);
      var el = h("input", { id: id, type: "text", maxlength: "90", placeholder: ph || "", list: lista ? id + "-l" : null, autocomplete: "off" });
      el.value = v || ""; corpo.appendChild(el);
      if (lista) corpo.appendChild(h("datalist", { id: id + "-l" }, lista.map(function (x) { return h("option", { value: x }); })));
      return el;
    }
    function sel(t, id, v, ops) {
      lbl(t, id);
      var el = h("select", { id: id }, ops.map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
      el.value = v || ""; corpo.appendChild(el);
      return el;
    }
    var nm = txt("Nome completo", "pc-nome", novo ? "" : p.nome, "Ex.: Ana Paula Souza");
    var og = sel("Origem", "pc-orig", novo ? "R. Filial" : p.origem, [["R. Filial", "R. Filial"], ["R. Revenda", "R. Revenda"]]);
    var fl = txt("Filial", "pc-fil", novo ? "" : p.filial, "Comece a digitar para ver as filiais", opcoes(L, "filial"));
    var ar = txt("Área de atuação", "pc-area", novo ? "" : p.area, "Ex.: Implantação & Treinamento", opcoes(L, "area"));
    var qt = txt("Quarto (se estiver hospedado)", "pc-q", novo ? "" : p.quarto, "Deixe vazio se não estiver hospedado");
    qt.setAttribute("inputmode", "numeric"); qt.setAttribute("maxlength", "4");
    var tams = [["", "Escolha"]].concat(TAM.map(function (t) { return [t, t]; }));
    var po = sel("Tamanho da polo", "pc-polo", novo ? "" : p.polo, tams);
    var te = sel("Tamanho da camiseta", "pc-tee", novo ? "" : p.tee, tams);
    corpo.appendChild(h("p", { "class": "meta", text: "Na planilha fica só o nome curto (ex.: Ana S.). Os demais dados vão protegidos pelo código de acesso do painel." }));
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: novo ? "Adicionar" : "Salvar", onclick: function () {
        var nome = nm.value.trim().replace(/\s+/g, " "), q = qt.value.trim();
        if (nome.split(" ").length < 2) { nm.focus(); toast("Escreva o nome e o sobrenome.", true); return; }
        if (q && !/^\d{1,4}$/.test(q)) { qt.focus(); toast("O quarto precisa ser só o número.", true); return; }
        if (!po.value || !te.value) { toast("Escolha os tamanhos da polo e da camiseta.", true); return; }
        if (L.some(function (x) { return x.id !== (p && p.id) && semAcento(x.nome) === semAcento(nome); })) { nm.focus(); toast("Essa pessoa já está na lista.", true); return; }
        var dados = { nome: nome, origem: og.value, filial: fl.value.trim(), area: ar.value.trim(), quarto: q, polo: po.value, tee: te.value };
        exigirNome(function () { fecharSheet(); salvarPessoaCam(novo ? null : p, dados); });
      } })
    ]));
    if (!novo) {
      var zona = h("div", { "class": "apagar" });
      var des = function (conf) {
        zona.textContent = "";
        if (!conf) zona.appendChild(h("button", { type: "button", "class": "link danger", text: "Remover esta pessoa da lista", onclick: function () { des(true); } }));
        else {
          zona.appendChild(h("p", { "class": "meta", text: "Remover " + p.nome + " da lista para todos?" }));
          zona.appendChild(h("div", { "class": "btns" }, [
            h("button", { type: "button", "class": "btn ghost", text: "Não remover", onclick: function () { des(false); } }),
            h("button", { type: "button", "class": "btn danger", text: "Sim, remover", onclick: function () { exigirNome(function () { fecharSheet(); removerPessoaCam(p); }); } })
          ]));
        }
      };
      des(false); corpo.appendChild(zona);
    }
    abrirSheet(novo ? "Adicionar pessoa" : "Editar pessoa", novo ? "Para quem não está na relação de camisetas." : "Incluída pelo painel.", corpo);
    if (novo) setTimeout(function () { nm.focus(); }, 50);
  }
  function salvarPessoaCam(p, dados) {
    var id = p ? p.id : "n" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var quem = eu().rotulo, antes = state.cam[id], e = !!(antes && antes.e);
    cifrar(dados).then(function (d) {
      camDec[d] = dados;
      state.cam[id] = { e: e, por: antes ? antes.por : quem, em: antes ? antes.em : agoraTxt(), d: d }; state.camPend[id] = true;
      render();
      if (state.modo === "local") { delete state.camPend[id]; LS.setItem("aom-cam", JSON.stringify(state.cam)); render(); toast("Salvo neste aparelho"); return; }
      toast("Salvando...");
      return enviar({ por: quem, camiseta: { id: id, entregue: e, pessoa: pessoaCurta(dados.nome), dados: d } }).then(function (r) {
        if (!r || !r.ok) throw new Error(r && r.erro || "falha");
        delete state.camPend[id];
        if (r.camiseta) state.cam[id] = r.camiseta;
        if (!sheetAberto()) render();
        toast(p ? "Dados atualizados" : pessoaCurta(dados.nome) + " entrou na lista");
      });
    }).catch(function () {
      delete state.camPend[id];
      if (antes) state.cam[id] = antes; else delete state.cam[id];
      render(); toast("Não consegui salvar. Confira a internet e tente de novo.", true);
    });
  }
  function removerPessoaCam(p) {
    var antes = state.cam[p.id];
    delete state.cam[p.id]; render();
    if (state.modo === "local") { LS.setItem("aom-cam", JSON.stringify(state.cam)); toast("Removido neste aparelho"); return; }
    enviar({ por: eu().rotulo, camiseta: { id: p.id, apagar: true } }).then(function (r) {
      if (!r || !r.ok) throw new Error("falha");
      toast(pessoaCurta(p.nome) + " saiu da lista");
    }).catch(function () { state.cam[p.id] = antes; render(); toast("Não consegui remover. Tente de novo.", true); });
  }
  function marcarCamisa(p, val) {
    if (!camOk()) { toast("Falta atualizar o script da planilha para salvar as entregas.", true); return; }
    exigirNome(function () {
      var quem = eu().rotulo, antes = state.cam[p.id];
      state.cam[p.id] = { e: val, por: quem, em: agoraTxt(), d: antes && antes.d }; state.camPend[p.id] = true;
      render();
      if (state.modo === "local") {
        delete state.camPend[p.id]; LS.setItem("aom-cam", JSON.stringify(state.cam)); render();
        toast(val ? "Entrega marcada neste aparelho" : "Entrega desfeita neste aparelho"); return;
      }
      toast("Salvando...");
      enviar({ por: quem, camiseta: { id: p.id, entregue: val, pessoa: pessoaCurta(p.nome) } }).then(function (r) {
        if (!r || !r.ok) throw new Error(r && r.erro || "falha");
        delete state.camPend[p.id];
        if (r.camiseta) { if (!r.camiseta.d && antes && antes.d) r.camiseta.d = antes.d; state.cam[p.id] = r.camiseta; }
        if (!sheetAberto()) render();
        toast(val ? "✓ " + pessoaCurta(p.nome) + " pegou a camiseta" : "Entrega desfeita");
      }).catch(function () {
        delete state.camPend[p.id];
        if (antes) state.cam[p.id] = antes; else delete state.cam[p.id];
        render(); toast("Não consegui salvar. Confira a internet e tente de novo.", true);
      });
    });
  }
  function desfazerCamisa(p) {
    var r = state.cam[p.id] || {};
    confirmar("Desfazer a entrega?", p.nome + " volta para a lista de quem ainda não pegou." + (r.por ? " A entrega foi marcada por " + nomeCurto(r.por) + (r.em ? ", " + r.em : "") + "." : ""), "Sim, desfazer", function () { marcarCamisa(p, false); });
  }
  function linhaCam(p) {
    var ok = entregue(p), r = state.cam[p.id], pend = state.camPend[p.id];
    var info = h("div", { "class": "cam-info" }, [
      h("b", { text: p.nome }),
      h("span", { "class": "cam-meta" }, [p.quarto ? h("em", { "class": "cam-hosp", text: "Quarto " + p.quarto }) : h("em", { "class": "cam-fora", text: "Não hospedado" }), p.origem ? " " + p.origem : null]),
      p.filial || p.area ? h("span", { "class": "cam-fil" }, [p.filial ? h("b", { text: p.filial }) : null, p.filial && p.area ? " · " : null, p.area || null]) : null,
      h("span", { "class": "cam-tam" }, [h("i", { text: "Polo " + (p.polo || "-") }), h("i", { text: "Camiseta " + (p.tee || "-") }), p.extra ? h("i", { "class": "cam-novo", text: "Incluído no painel" }) : null]),
      ok && r ? h("span", { "class": "cam-por" }, [pend ? "Salvando..." : "Entregue" + (r.por ? " por " + nomeCurto(r.por) : "") + (r.em ? ", " + r.em : "")]) : null,
      p.extra ? h("button", { type: "button", "class": "link cam-ed", text: "Editar ou remover", onclick: function () { abrirPessoaCam(p); } }) : null
    ]);
    var bt = ok
      ? h("button", { type: "button", "class": "cam-btn ok", "aria-label": "Entregue para " + p.nome + ". Toque para desfazer.", onclick: function () { desfazerCamisa(p); } }, [icon("ok"), h("span", { text: "Entregue" })])
      : h("button", { type: "button", "class": "cam-btn", "aria-label": "Marcar a camiseta de " + p.nome + " como entregue", text: "Entregar", onclick: function () { marcarCamisa(p, true); } });
    return h("div", { "class": "cam-row" + (ok ? " ok" : "") }, [info, bt]);
  }
  function ordTam(a, b) { return (TAM.indexOf(a) + 1 || 99) - (TAM.indexOf(b) + 1 || 99); }
  function abrirImpressaoCam() {
    var L = listaCam(), corpo = h("div", { "class": "form" });
    function sel(t, id, ops, v) {
      corpo.appendChild(h("label", { "class": "lbl", "for": id, text: t }));
      var el = h("select", { id: id }, ops.map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
      el.value = v; corpo.appendChild(el); return el;
    }
    var nF = L.filter(function (p) { return !entregue(p); }).length, nH = L.filter(function (p) { return p.quarto; }).length;
    var quem = sel("Quem entra na lista", "im-quem", [["todos", "Todos (" + L.length + ")"], ["falta", "Só quem ainda não pegou (" + nF + ")"], ["hosp", "Só quem tem quarto (" + nH + ")"], ["fora", "Só quem não tem quarto (" + (L.length - nH) + ")"]], "todos");
    var fil = sel("Filial", "im-fil", [["", "Todas as filiais"]].concat(opcoes(L, "filial").map(function (f) { return [f, f]; })), state.camFilial || "");
    var ord = sel("Ordem", "im-ord", [["nome", "Por nome"], ["quarto", "Por quarto (quem tem quarto primeiro)"], ["filial", "Por filial"]], "nome");
    corpo.appendChild(h("p", { "class": "meta", text: "Vai abrir a janela de impressão. Para gerar o arquivo, escolha “Salvar como PDF” como impressora e papel A4." }));
    corpo.appendChild(h("div", { "class": "btns" }, [
      h("button", { type: "button", "class": "btn ghost", text: "Cancelar", onclick: fecharSheet }),
      h("button", { type: "button", "class": "btn", text: "Gerar PDF", onclick: function () {
        var o = { quem: quem.value, filial: fil.value, ordem: ord.value };
        fecharSheet(); imprimirCam(o);
      } })
    ]));
    abrirSheet("Gerar PDF da relação", "Lista para imprimir em A4, com tamanhos e quarto.", corpo);
  }
  function imprimirCam(o) {
    var L = listaCam().filter(function (p) {
      if (o.filial && p.filial !== o.filial) return false;
      if (o.quem === "falta") return !entregue(p);
      if (o.quem === "hosp") return !!p.quarto;
      if (o.quem === "fora") return !p.quarto;
      return true;
    });
    if (!L.length) { toast("Ninguém nessa seleção.", true); return; }
    function nm(a, b) { return semAcento(a.nome) < semAcento(b.nome) ? -1 : 1; }
    L.sort(function (a, b) {
      if (o.ordem === "quarto") { if (!!a.quarto !== !!b.quarto) return a.quarto ? -1 : 1; var d = Number(a.quarto || 0) - Number(b.quarto || 0); if (d) return d; }
      if (o.ordem === "filial") { var fa = semAcento(a.filial || "~"), fb = semAcento(b.filial || "~"); if (fa !== fb) return fa < fb ? -1 : 1; }
      return nm(a, b);
    });
    var comQ = L.filter(function (p) { return p.quarto; }).length, ret = L.filter(entregue).length;
    function tams(k) {
      var c = {}; L.forEach(function (p) { var t = p[k] || "-"; c[t] = (c[t] || 0) + 1; });
      return Object.keys(c).sort(ordTam).map(function (t) { return t + ": " + c[t]; }).join("   ");
    }
    var titulo = { todos: "Todas as pessoas", falta: "Quem ainda não pegou", hosp: "Quem tem quarto", fora: "Quem não tem quarto" }[o.quem] + (o.filial ? " · " + o.filial : "");
    var tb = h("tbody");
    var grupo = null;
    L.forEach(function (p, i) {
      if (o.ordem === "filial" && (p.filial || "Sem filial") !== grupo) { grupo = p.filial || "Sem filial"; tb.appendChild(h("tr", { "class": "im-g" }, [h("td", { colspan: "7", text: grupo })])); }
      var r = state.cam[p.id], ok = entregue(p);
      tb.appendChild(h("tr", null, [
        h("td", { "class": "im-n", text: String(i + 1) }),
        h("td", { "class": "im-nome" }, [h("b", { text: p.nome }), p.area ? h("small", { text: p.area }) : null]),
        h("td", { text: o.ordem === "filial" ? (p.origem || "") : (p.filial || "–") }),
        p.quarto ? h("td", { "class": "im-q", text: "Quarto " + p.quarto }) : h("td", { "class": "im-sem", text: "Sem quarto" }),
        h("td", { "class": "im-tam", text: p.polo || "–" }),
        h("td", { "class": "im-tam", text: p.tee || "–" }),
        h("td", { "class": "im-ret" }, ok ? [h("span", { "class": "im-box ok", text: "✓" }), r && r.em ? h("small", { text: r.em }) : null] : [h("span", { "class": "im-box" })])
      ]));
    });
    var doc = h("div", { id: "impressao" }, [
      h("div", { "class": "im-cab" }, [
        h("div", null, [h("p", { "class": "im-ev", text: "AOM 2026 · Annual Operations Meeting" }), h("h1", { text: "Relação de camisetas" }), h("p", { "class": "im-sub", text: titulo })]),
        h("p", { "class": "im-data", text: "Gerado em " + agoraTxt() + (eu() ? " por " + eu().nome : "") })
      ]),
      h("div", { "class": "im-res" }, [
        h("span", null, [h("b", { text: String(L.length) }), " pessoas"]),
        h("span", null, [h("b", { text: String(comQ) }), " com quarto"]),
        h("span", null, [h("b", { text: String(L.length - comQ) }), " sem quarto"]),
        h("span", null, [h("b", { text: String(ret) }), ret === 1 ? " já retirou" : " já retiraram"])
      ]),
      h("p", { "class": "im-tams" }, [h("b", { text: "Polo  " }), tams("polo")]),
      h("p", { "class": "im-tams" }, [h("b", { text: "Camiseta  " }), tams("tee")]),
      h("table", { "class": "im-t im-cam" }, [
        h("thead", null, [h("tr", null, [h("th", { text: "Nº" }), h("th", { text: "Nome" }), h("th", { text: o.ordem === "filial" ? "Origem" : "Filial" }), h("th", { text: "Quarto" }), h("th", { text: "Polo" }), h("th", { text: "Camiseta" }), h("th", { text: "Retirou" })])]),
        tb
      ])
    ]);
    imprimirDoc(doc, "AOM 2026 - Relacao de camisetas");
  }
  function imprimirDoc(doc, nome) {
    var velho = $("impressao"); if (velho) velho.parentNode.removeChild(velho);
    document.body.appendChild(doc);
    var tit = document.title;
    document.title = nome;
    document.body.classList.add("imprimindo");
    var limpar = function () { window.removeEventListener("afterprint", limpar); document.title = tit; };
    window.addEventListener("afterprint", limpar);
    window.print();
  }
  function telaCamisas() {
    var w = h("div", { "class": "cam" });
    var L = listaCam();
    if (!L.length) { w.appendChild(h("p", { "class": "empty pad", text: "A relação de camisetas ainda não foi carregada." })); return w; }
    var TL = L;
    if (state.camFilial && !L.some(function (p) { return p.filial === state.camFilial; })) state.camFilial = "";
    var feitos = L.filter(entregue).length, falta = L.length - feitos;
    var hospT = L.filter(function (p) { return p.quarto; }), foraT = L.filter(function (p) { return !p.quarto; });
    if (state.camFilial) L = L.filter(function (p) { return p.filial === state.camFilial; });
    var hosp = L.filter(function (p) { return p.quarto; }), fora = L.filter(function (p) { return !p.quarto; });
    function n(lista) { return lista.filter(entregue).length + "/" + lista.length; }
    w.appendChild(cartao("Entrega das camisetas", null, [
      progresso(feitos, TL.length),
      h("p", { "class": "muted", text: feitos + " de " + TL.length + " pessoas já pegaram." + (falta ? " Faltam " + falta + "." : " Todo mundo pegou!") }),
      h("div", { "class": "cam-res" }, [
        h("div", null, [h("b", { text: n(hospT) }), h("span", { text: "Hospedados" })]),
        h("div", null, [h("b", { text: n(foraT) }), h("span", { text: "Não hospedados" })])
      ])
    ]));
    if (!camOk()) w.appendChild(h("section", { "class": "card cam-alerta" }, [h("p", { text: nomeAdmin()
      ? "Para salvar as entregas, atualize o script da planilha (versão 8): Implantar > Gerenciar implantações > lápis > Versão: Nova versão > Implantar."
      : "As entregas ainda não podem ser salvas. Avise o Kaio para atualizar a planilha." })]));

    var barra = h("div", { "class": "filters", role: "tablist" });
    [["todos", "Todos", L], ["hosp", "Hospedados", hosp], ["fora", "Não hospedados", fora]].forEach(function (g) {
      barra.appendChild(h("button", { type: "button", "class": "fchip" + (state.camGrupo === g[0] ? " on" : ""), role: "tab", "aria-selected": String(state.camGrupo === g[0]),
        onclick: function () { state.camGrupo = g[0]; render(); } }, [g[1], h("span", { text: String(g[2].filter(function (p) { return !entregue(p); }).length) })]));
    });
    w.appendChild(barra);
    var busca = h("input", { type: "search", id: "cam-busca", placeholder: "Buscar por nome, filial ou quarto", autocomplete: "off", enterkeyhint: "search", "aria-label": "Buscar por nome, filial ou número do quarto" });
    busca.value = state.camBusca;
    var fsel = h("select", { id: "cam-filial", "aria-label": "Filtrar por filial" }, [h("option", { value: "", text: "Todas as filiais" })].concat(opcoes(TL, "filial").map(function (f) {
      return h("option", { value: f, text: f + " (" + TL.filter(function (p) { return p.filial === f; }).length + ")" });
    })));
    fsel.value = state.camFilial || "";
    fsel.addEventListener("change", function () { state.camFilial = fsel.value; render(); });
    var chk = h("input", { type: "checkbox", id: "cam-falta" });
    chk.checked = state.camFalta;
    w.appendChild(h("div", { "class": "cam-tools" }, [busca, fsel, h("label", { "class": "chk", "for": "cam-falta" }, [chk, h("span", { text: "Mostrar só quem ainda não pegou" })]),
      h("div", { "class": "cam-acoes" }, [
        h("button", { type: "button", "class": "btn ghost cam-add", text: "+ Adicionar pessoa", onclick: function () { abrirPessoaCam(null); } }),
        h("button", { type: "button", "class": "btn ghost cam-pdf", text: "Gerar PDF (A4)", onclick: function () { abrirImpressaoCam(); } })
      ])]));
    var info = h("p", { "class": "meta cam-n", role: "status" });
    var lista = h("div", { "class": "cam-lista" });
    w.appendChild(info); w.appendChild(lista);
    function desenhar() {
      var q = semAcento(state.camBusca).trim();
      var base = state.camGrupo === "hosp" ? hosp : state.camGrupo === "fora" ? fora : L;
      var itens = base.filter(function (p) {
        if (q) return /^\d+$/.test(q) ? p.quarto === q : (semAcento(p.nome).indexOf(q) >= 0 || semAcento(p.filial).indexOf(q) >= 0);
        return !state.camFalta || !entregue(p) || state.camPend[p.id];
      });
      var porQuarto = state.camGrupo === "hosp";
      itens.sort(function (a, b) {
        if (porQuarto) { var d = Number(a.quarto) - Number(b.quarto); if (d) return d; }
        return semAcento(a.nome) < semAcento(b.nome) ? -1 : 1;
      });
      info.textContent = itens.length ? itens.length + (itens.length === 1 ? " pessoa" : " pessoas") + (q && state.camFalta ? ". Na busca aparece também quem já pegou." : "") : "";
      lista.textContent = "";
      if (!itens.length) lista.appendChild(h("p", { "class": "empty pad", text: q ? "Ninguém encontrado com essa busca. Se a pessoa não está na lista, toque em + Adicionar pessoa." : state.camFalta ? "Todo mundo deste grupo já pegou a camiseta." : "Ninguém neste grupo." }));
      var ultimo = null;
      itens.forEach(function (p) {
        if (porQuarto && p.quarto !== ultimo) { ultimo = p.quarto; lista.appendChild(h("h3", { "class": "cam-q", text: "Quarto " + p.quarto })); }
        lista.appendChild(linhaCam(p));
      });
    }
    busca.addEventListener("input", function () { state.camBusca = busca.value; desenhar(); });
    chk.addEventListener("change", function () { state.camFalta = chk.checked; desenhar(); });
    desenhar();

    var faltam = L.filter(function (p) { return !entregue(p); });
    function contar(k) {
      var c = {}; faltam.forEach(function (p) { if (p[k]) c[p[k]] = (c[p[k]] || 0) + 1; });
      return Object.keys(c).sort(function (a, b) { return (TAM.indexOf(a) + 1 || 99) - (TAM.indexOf(b) + 1 || 99); }).map(function (t) { return h("span", { "class": "cam-chip" }, [h("b", { text: t }), " " + c[t]]); });
    }
    w.appendChild(acordeao("cam-tam", "Falta entregar, por tamanho" + (state.camFilial ? " (" + state.camFilial + ")" : ""), [h("div", { "class": "cam-tams" }, [
      h("h3", { text: "Polo" }), h("div", { "class": "cam-chips" }, contar("polo")),
      h("h3", { text: "Camiseta" }), h("div", { "class": "cam-chips" }, contar("tee"))
    ])], faltam.length + (faltam.length === 1 ? " pessoa" : " pessoas")));
    return w;
  }

  var TELAS = { inicio: telaInicio, tarefas: telaTarefas, camisas: telaCamisas, equipe: telaEquipe, avisos: telaAvisos, cron: telaCron };
  window.AomAviso.config({ inicio: D.evento.inicio });
  var NAV = [["inicio", "Início"], ["tarefas", "Tarefas"], ["camisas", "Camisetas"], ["equipe", "Equipe"], ["avisos", "Avisos"], ["cron", "Programação"]];

  function renderNav() {
    var nav = $("nav"); nav.textContent = "";
    var pend = operacionais().filter(function (t) { return !feito(t); }).length;
    NAV.forEach(function (n) {
      var b = h("button", { type: "button", "class": "nav-b" + (state.view === n[0] ? " on" : ""), "aria-current": state.view === n[0] ? "page" : null, onclick: function () { irPara(n[0]); } },
        [icon(n[0]), h("span", { text: n[1] }), n[0] === "tarefas" && pend ? h("em", { text: String(pend) }) : null]);
      nav.appendChild(b);
    });
  }
  function renderQuem() {
    var b = $("who"); b.textContent = "";
    var e = eu();
    if (e) { b.appendChild(h("span", { "class": "avatar sm" + (admin() ? " adm" : ""), title: admin() ? "Administrador" : null, text: e.rotulo.split(" ").map(function (x) { return x.charAt(0); }).join("") })); b.appendChild(h("span", { "class": "who-n", text: e.nome })); }
    else b.appendChild(h("span", { "class": "who-n", text: state.me === "_" ? "Só leitura" : "Quem é você?" }));
    b.onclick = function () { abrirNome(); };
  }
  function renderConn() {
    var b = $("conn");
    if (state.modo !== "sync") { b.hidden = true; return; }
    var est, txt, info;
    var hora = state.ultimaSync ? state.ultimaSync.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
    if (state.salvando > 0) { est = "salvando"; txt = "Salvando"; info = "Salvando na planilha..."; }
    else if (state.erroSync) { est = "erro"; txt = "Sem conexão"; info = "Sem conexão com a planilha. Toque para tentar de novo."; }
    else if (!state.ultimaSync) { est = "conectando"; txt = "Conectando"; info = "Conectando à planilha..."; }
    else if (Date.now() - state.flashSalvo < 4000) { est = "salvo"; txt = "Salvo"; info = "Salvo na planilha."; }
    else { est = "ok"; txt = "Conectado"; info = "Planilha conectada. Atualizado às " + hora + "."; }
    b.hidden = false; b.className = "conn " + est; b.title = info; b.setAttribute("aria-label", info);
    b.textContent = "";
    b.appendChild(est === "ok" || est === "salvo" ? icon("ok") : h("i", { "class": "dot" }));
    b.appendChild(h("span", { "class": "conn-t", text: txt }));
    b.onclick = function () { toast(info, est === "erro"); sincronizar(); };
  }
  function renderBanner() {
    renderConn();
    var b = $("banner"), msg = "";
    if (state.erroSync) msg = "Sem conexão com a planilha. Você está vendo a última versão carregada.";
    else if (state.modo === "sync" && state.versaoScript !== null && state.versaoScript < VERSAO_SCRIPT && nomeAdmin()) msg = "O script da planilha está desatualizado. Cole o script novo e atualize: Implantar > Gerenciar implantações > lápis > Versão: Nova versão > Implantar.";
    else if (state.modo === "local") msg = "Modo de teste: o que você marcar fica só neste aparelho.";
    b.hidden = !msg; b.textContent = msg; b.className = "banner" + (state.erroSync || msg.indexOf("desatualizado") >= 0 ? " erro" : "");
  }
  function renderRodape() {
    var t = state.modo === "sync" ? (state.ultimaSync ? "Atualizado às " + state.ultimaSync.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "Carregando...") : "Dados de " + D.evento.atualizado;
    $("rodape").textContent = t;
  }
  function render() {
    var y = window.scrollY;
    var ae = document.activeElement, foco = ae && ae.id && ae.tagName === "INPUT" ? ae.id : null, pos = foco && ae.type === "search" ? ae.selectionStart : null;
    renderNav(); renderQuem(); renderBanner(); renderRodape();
    var v = $("view"); v.textContent = "";
    try {
      if (state.modo === "sync" && !state.ultimaSync && !state.temCache && !state.erroSync) {
        v.appendChild(h("section", { "class": "card" }, [h("p", { "class": "muted", text: "Carregando os dados da planilha..." })]));
        $("fab").hidden = true; return;
      }
      var tela = TELAS[state.view]();
      if ((state.view === "equipe" || state.view === "cron" || state.view === "avisos") && !admin()) {
        if (nomeAdmin()) { var cAdm = h("section", { "class": "card full" }, [
          h("p", { "class": "muted", text: "Para editar, criar ou apagar nesta página, entre como administrador." }),
          h("button", { type: "button", "class": "btn", text: "Entrar como administrador", onclick: function () { abrirPin(null, true); } })
        ]); if (state.view === "cron") tela.appendChild(cAdm); else tela.insertBefore(cAdm, tela.firstChild); }
        else tela.appendChild(h("p", { "class": "muted pad", text: state.me ? "Esta página é editada pelos administradores: Kaio, Vini e os coordenadores (Sara, Bruno, Marcel e Geórgia)." : "Para editar, toque em “Quem é você?” no topo e escolha o seu nome. Esta página é editada pelos administradores." }));
      }
      v.appendChild(tela);
      if (foco && $(foco)) { var fe = $(foco); fe.focus({ preventScroll: true }); if (pos !== null) try { fe.setSelectionRange(pos, pos); } catch (x) {} }
    }
    catch (e) {
      v.appendChild(h("div", { "class": "card" }, [
        h("h2", { text: "Algo deu errado nesta tela" }),
        h("p", { "class": "muted", text: String(e && e.message || e) }),
        h("button", { type: "button", "class": "btn", text: "Limpar dados deste aparelho e recarregar", onclick: function () {
          try { LS.removeItem("aom-local"); LS.removeItem("aom-me"); SS.removeItem("aom-cache"); SS.removeItem("aom-cache-adm"); } catch (x) {}
          location.reload();
        } })
      ]));
    }
    $("fab").hidden = state.view !== "tarefas";
    window.scrollTo(0, y);
  }

  function contagem() {
    var c = $("countdown");
    var diff = new Date(D.evento.inicio).getTime() - Date.now();
    if (diff <= 0) { c.innerHTML = ""; c.appendChild(h("strong", { text: Date.now() < new Date("2026-12-04T00:00:00-03:00").getTime() ? "Evento em andamento" : "Evento encerrado" })); return; }
    var d = Math.floor(diff / 864e5), hh = Math.floor(diff % 864e5 / 36e5);
    c.textContent = ""; c.appendChild(h("strong", { text: d + "d " + hh + "h" })); c.appendChild(h("span", { text: "para a abertura" }));
  }

  $("fab").onclick = abrirNova;
  try { carregarBase(); }
  catch (e) { try { LS.removeItem("aom-local"); } catch (x) {} carregarBase(); }
  if (state.modo === "sync") { state.temCache = carregarCache(); if (state.temCache) { state.dadosPlanilha = true; state.chaveDados = chaveCache(); } }
  contagem(); setInterval(contagem, 60000);
  setInterval(function () {
    if (document.hidden || (state.view !== "inicio" && state.view !== "cron") || sheetAberto() || digitando()) return;
    if (chaveProg() !== progChave) { render(); return; }
    [].forEach.call(document.querySelectorAll(".pg-vivo"), function (el) { el.parentNode.replaceChild(cardVivo(el.getAttribute("data-c") === "1"), el); });
  }, 15000);
  render();
  if (state.modo === "sync") {
    sincronizar();
    setInterval(sincronizar, 45000);
    setInterval(function () {
      var mudou = false, agora = Date.now();
      Object.keys(state.salvos).forEach(function (id) { if (agora - state.salvos[id].em > SALVO_MS) { delete state.salvos[id]; mudou = true; } });
      if (mudou && !sheetAberto()) render();
    }, 20000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) sincronizar(); });
  }
  var hash = (location.hash || "").slice(1);
  if (TELAS[hash]) irPara(hash);
};

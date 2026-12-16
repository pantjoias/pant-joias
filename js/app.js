/* =========================================================
   PANT JOIAS — Funcionamento da loja
   Cabeçalho, rodapé, carrinho e cada página.
   ========================================================= */
{
  const L = window.LOJA;
  const CATEGORIAS = window.CATEGORIAS;
  const CHAVE = "pantjoias_sacola_v1";
  let PRODUTOS = [];       // peças visíveis na loja (preenchido por Dados)
  let TODOS = [];          // todas as peças, inclusive ocultas (para o painel)

  /* ---------- utilidades ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const real = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  /* ---------- dados: banco do painel (prévia) ou js/produtos.js (site publicado) ---------- */
  const fotoSrc = (f) => {
    if (!f) return "";
    if (typeof f === "string") return /^(\/?img\/|https:\/\/|\/_blob\/)/.test(f) ? f : "";
    if (f.url && /^(https:\/\/|\/_blob\/)/.test(f.url)) return f.url;
    return f.id ? "/_blob/" + encodeURIComponent(f.id) : "";
  };
  function normalizar(p) {
    const lista = (v) => (Array.isArray(v) ? v : String(v || "").split(/\n|,/)).map((s) => String(s).trim()).filter(Boolean);
    const imagens = (p.imagens || []).map(fotoSrc).filter(Boolean);
    return {
      ...p,
      id: String(p.id),
      nome: String(p.nome || "Peça sem nome"),
      categoria: CATEGORIAS.some((c) => c.id === p.categoria) ? p.categoria : CATEGORIAS[0].id,
      material: String(p.material || ""),
      preco: Number(p.preco) || 0,
      precoAntigo: Number(p.precoAntigo) > Number(p.preco) ? Number(p.precoAntigo) : 0,
      descricao: String(p.descricao || ""),
      detalhes: lista(p.detalhes),
      tamanhos: lista(p.tamanhos).length ? lista(p.tamanhos) : null,
      imagens: imagens.length ? imagens : ["img/sem-foto.svg"],
      ativo: p.ativo !== false,
      ordem: Number(p.ordem) || 0,
    };
  }
  const Dados = {
    modo: "estatico", db: null, aoMudar: () => {},
    brutos: [],
    definir(lista) {
      Dados.brutos = lista;
      TODOS = lista.map(normalizar).sort((a, b) => b.ordem - a.ordem);
      PRODUTOS = TODOS.filter((p) => p.ativo);
    },
    // Resolve quando houver a primeira lista de peças.
    iniciar() {
      const estatico = window.PRODUTOS || [];
      const c = window.claude;
      if (!c || typeof c.use !== "function") { Dados.definir(estatico); return Promise.resolve(); }
      return new Promise((resolve) => {
        let pronto = false;
        const terminar = () => { if (!pronto) { pronto = true; clearTimeout(timer); resolve(); } else Dados.aoMudar(); };
        const timer = setTimeout(() => { Dados.definir(estatico); Dados.semConexao = true; terminar(); }, 10000);
        c.use("db").then((db) => {
          if (!db) { Dados.definir(estatico); terminar(); return; }
          Dados.db = db; Dados.modo = "nuvem"; Dados.semConexao = false;
          db.collection("produtos").onSnapshot((snap) => {
            if (!snap.docs.length && snap.metadata && snap.metadata.fromCache) return; // espera o servidor
            Dados.definir(snap.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id })));
            terminar();
          }, () => { Dados.definir(estatico); terminar(); });
        }).catch(() => { Dados.definir(estatico); terminar(); });
      });
    },
  };
  const acharProduto = (id) => PRODUTOS.find((p) => p.id === id);
  const nomeCategoria = (id) => (CATEGORIAS.find((c) => c.id === id) || {}).nome || "";
  const linkWhats = (texto) => `https://wa.me/${L.whatsapp}${texto ? "?text=" + encodeURIComponent(texto) : ""}`;
  const hashAtual = () => decodeURIComponent(location.hash.replace("#", ""));

  /* ---------- sacola (carrinho) ---------- */
  const Sacola = {
    ler() {
      try {
        const itens = JSON.parse(localStorage.getItem(CHAVE)) || [];
        return itens.filter((i) => { const p = acharProduto(i.id); return p && p.preco > 0; });
      } catch { return Sacola._memoria || []; }
    },
    salvar(itens) {
      Sacola._memoria = itens;
      try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch {}
      atualizarContador();
    },
    adicionar(id, qtd = 1, tamanho = "") {
      const itens = Sacola.ler();
      const existente = itens.find((i) => i.id === id && i.tamanho === tamanho);
      if (existente) existente.qtd = Math.min(existente.qtd + qtd, 20);
      else itens.push({ id, qtd, tamanho });
      Sacola.salvar(itens);
    },
    alterar(indice, qtd) {
      const itens = Sacola.ler();
      if (!itens[indice]) return;
      if (qtd <= 0) itens.splice(indice, 1); else itens[indice].qtd = Math.min(qtd, 20);
      Sacola.salvar(itens);
    },
    total() { return Sacola.ler().reduce((s, i) => s + acharProduto(i.id).preco * i.qtd, 0); },
    quantidade() { return Sacola.ler().reduce((s, i) => s + i.qtd, 0); },
  };

  /* ---------- ícones ---------- */
  const ICONE = {
    sacola: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    whats: '<svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.7 1.9 6.7L3 29l6.9-2.1a12.7 12.7 0 0 0 6.1 1.5c7 0 12.7-5.7 12.7-12.7S23 3 16 3Zm0 23.2c-2 0-3.9-.5-5.5-1.5l-.4-.2-4.1 1.2 1.2-4-.3-.4a10.4 10.4 0 0 1-1.6-5.6C5.3 9.9 10.1 5.2 16 5.2s10.6 4.7 10.6 10.5S21.9 26.2 16 26.2Zm5.8-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.6 8.6 0 0 1-4.3-3.7c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.1-1.2 2.8 1.2 3.2 1.4 3.5 2.4 3.6 5.8 5c2.1.9 3 1 4 .8.7-.1 1.9-.8 2.2-1.5s.3-1.3.2-1.5c-.1-.1-.3-.2-.6-.3Z"/></svg>',
    diamante: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M5 12 10 5h12l5 7-11 15L5 12Z"/><path d="M5 12h22M13 5l-2 7 5 15 5-15-2-7"/></svg>',
    escudo: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M16 4 6 8v7c0 6.5 4.3 11.3 10 13 5.7-1.7 10-6.5 10-13V8L16 4Z"/><path d="m11.5 16 3.2 3.2 6-6.4"/></svg>',
    presente: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="5" y="12" width="22" height="15"/><path d="M3 8h26v4H3zM16 8v19M16 8c-2-4-7-5-7-2s5 2 7 2Zm0 0c2-4 7-5 7-2s-5 2-7 2Z"/></svg>',
    conversa: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M5 7h22v14H13l-6 5v-5H5z"/><path d="M10 12h12M10 16h8"/></svg>',
  };

  /* ---------- cabeçalho e rodapé (iguais em todas as páginas) ---------- */
  function montarCabecalho() {
    const pagina = document.body.dataset.pagina;
    const cat = pagina === "catalogo" ? hashAtual() : "";
    const ativo = (p, c = "") => (p === pagina && c === cat ? ' class="ativo" aria-current="page"' : "");
    const aviso = L.freteGratisAcimaDe ? `Frete grátis em compras acima de ${real(L.freteGratisAcimaDe)}` : L.slogan;
    $("#cabecalho").innerHTML = `
      <div class="aviso">${esc(aviso)} · Atendimento pelo WhatsApp</div>
      <header class="topo">
        <div class="container topo-inner">
          <div class="esquerda">
            <button class="icone-btn btn-menu" aria-label="Abrir menu" aria-expanded="false">${ICONE.menu}</button>
          </div>
          <a href="index.html" class="marca marca-com-logo" aria-label="${esc(L.nome)} — página inicial"><img class="logo-onca" src="img/logo-onca.png" alt="" width="186" height="240"><span class="marca-texto"><b>PANT</b><small>JOIAS</small></span></a>
          <div class="acoes">
            <a href="catalogo.html#busca" class="icone-btn" aria-label="Buscar">${ICONE.busca}</a>
            <a href="carrinho.html" class="icone-btn" aria-label="Sacola de compras">${ICONE.sacola}<span class="contador" hidden>0</span></a>
          </div>
          <nav class="menu" aria-label="Menu principal">
            <a href="index.html"${ativo("inicio")}>Início</a>
            ${CATEGORIAS.map((c) => `<a href="catalogo.html#${c.id}"${ativo("catalogo", c.id)}>${esc(c.nome)}</a>`).join("")}
          </nav>
        </div>
      </header>`;
    const topo = $(".topo"), btn = $(".btn-menu");
    btn.addEventListener("click", () => {
      const aberto = topo.classList.toggle("aberto");
      btn.setAttribute("aria-expanded", aberto);
    });
    topo.querySelectorAll(".menu a").forEach((a) => a.addEventListener("click", () => topo.classList.remove("aberto")));
    mostrarLinkPainel();
  }

  // O link "Painel" só aparece para quem pode editar a loja (você).
  let podeEditar = null;
  async function verificarEditor() {
    if (podeEditar !== null) return podeEditar;
    try {
      const u = window.claude && typeof window.claude.use === "function" ? await window.claude.use("user") : null;
      podeEditar = u ? !!(await u.canEdit()) : false;
    } catch { podeEditar = false; }
    return podeEditar;
  }
  async function mostrarLinkPainel() {
    if (!(await verificarEditor())) return;
    const menu = $(".menu");
    if (menu && !menu.querySelector(".link-painel")) {
      const a = document.createElement("a");
      a.href = "painel.html"; a.className = "link-painel"; a.textContent = "Painel";
      if (document.body.dataset.pagina === "painel") { a.classList.add("ativo"); a.setAttribute("aria-current", "page"); }
      menu.appendChild(a);
    }
  }

  function montarRodape() {
    const ano = new Date().getFullYear();
    $("#rodape").innerHTML = `
      <footer class="rodape">
        <div class="container">
          <div class="rodape-grade">
            <div>
              <div class="marca marca-com-logo"><img class="logo-onca" src="img/logo-onca-clara.png" alt="" width="186" height="240"><span class="marca-texto"><b>PANT</b><small>JOIAS</small></span></div>
              <p style="margin-top:18px;max-width:34ch">${esc(L.slogan)}</p>
            </div>
            <div><h4>Coleções</h4><ul>${CATEGORIAS.map((c) => `<li><a href="catalogo.html#${c.id}">${esc(c.nome)}</a></li>`).join("")}</ul></div>
            <div><h4>Atendimento</h4><ul>
              <li><a href="${linkWhats("Olá! Vim pelo site da Pant Joias.")}" target="_blank" rel="noopener">WhatsApp</a></li>
              <li><a href="${esc(L.instagram)}" target="_blank" rel="noopener">Instagram</a></li>
              <li><a href="mailto:${esc(L.email)}">${esc(L.email)}</a></li></ul></div>
            <div><h4>Compra</h4><ul>
              <li><a href="carrinho.html">Minha sacola</a></li>
              <li>${esc(L.formasPagamento.join(" · "))}</li></ul></div>
          </div>
          <div class="rodape-base"><span>© ${ano} ${esc(L.nome)}. Todos os direitos reservados.</span><span>Aço inoxidável e folheados</span></div>
        </div>
      </footer>
      <a class="whats-flutuante" href="${linkWhats("Olá! Vim pelo site da Pant Joias e gostaria de atendimento.")}" target="_blank" rel="noopener" aria-label="Falar no WhatsApp">${ICONE.whats}</a>
      <div class="toast" role="status" aria-live="polite"></div>`;
  }

  function atualizarContador() {
    const el = $(".contador");
    if (!el) return;
    const n = Sacola.quantidade();
    el.textContent = n;
    el.hidden = n === 0;
  }

  let tempoToast;
  function avisar(texto) {
    const t = $(".toast");
    t.innerHTML = `<span>${esc(texto)}</span><a href="carrinho.html">Ver sacola</a>`;
    t.classList.add("visivel");
    clearTimeout(tempoToast);
    tempoToast = setTimeout(() => t.classList.remove("visivel"), 3200);
  }

  /* ---------- cartão de produto (usado em várias páginas) ---------- */
  function htmlPrecos(p) {
    if (!p.preco) return `<div class="precos"><span class="preco consulte">Preço sob consulta</span></div>`;
    const parcela = L.parcelasSemJuros > 1 ? `<span class="parcela">${L.parcelasSemJuros}x de ${real(p.preco / L.parcelasSemJuros)} sem juros</span>` : "";
    return `<div class="precos"><span class="preco">${real(p.preco)}</span>${p.precoAntigo ? `<span class="preco-antigo">${real(p.precoAntigo)}</span>` : ""}</div>${parcela}`;
  }
  function cartaoProduto(p) {
    const url = `produto.html#${p.id}`;
    const selo = p.selo ? `<span class="selo${p.precoAntigo ? " oferta" : ""}">${esc(p.selo)}</span>` : "";
    const pct = p.preco && p.precoAntigo > p.preco ? Math.round((1 - p.preco / p.precoAntigo) * 100) : 0;
    const desconto = pct >= 1 ? `<span class="desconto">-${pct}%</span>` : "";
    return `
      <article class="produto">
        <a class="produto-foto" href="${url}" aria-label="${esc(p.nome)}">
          ${selo}${desconto}
          ${p.imagens.slice(0, 2).map((src, i) => `<img src="${esc(src)}" alt="${i ? "" : esc(p.nome)}" loading="lazy" width="800" height="800">`).join("")}
        </a>
        <div class="produto-info">
          <span class="material">${esc(p.material)}</span>
          <h3><a href="${url}">${esc(p.nome)}</a></h3>
          ${htmlPrecos(p)}
          ${p.preco ? `<button class="btn-add" data-add="${esc(p.id)}">${p.tamanhos ? "Escolher tamanho" : "Adicionar à sacola"}</button>`
            : `<a class="btn-add" href="${linkWhats(`Olá! Qual o valor da peça *${p.nome}*?`)}" target="_blank" rel="noopener">Consultar preço</a>`}
        </div>
      </article>`;
  }
  // um único ouvinte para todos os botões "Adicionar"
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    const p = acharProduto(b.dataset.add);
    if (p.tamanhos) { location.href = `produto.html#${p.id}`; return; }
    Sacola.adicionar(p.id);
    avisar(`${p.nome} foi adicionado à sacola.`);
  });

  /* =========================================================
     PÁGINAS
     ========================================================= */
  function semPecas() {
    const editar = podeEditar ? `<a class="btn" href="painel.html">Cadastrar peças no painel</a>` : `<a class="btn btn-whats" href="${linkWhats("Olá! Gostaria de ver as peças disponíveis.")}" target="_blank" rel="noopener">Ver peças pelo WhatsApp</a>`;
    return `<div class="vazio" style="grid-column:1/-1"><h3>Novas peças chegando</h3><p>${Dados.semConexao ? "Não foi possível carregar o catálogo agora. Tente recarregar a página." : "O catálogo está sendo preparado com muito carinho."}</p>${editar}</div>`;
  }

  function paginaInicio() {
    // A capa de cada categoria é a foto de uma peça sua (destaque primeiro);
    // sem peças com foto, usa a ilustração de img/categorias/.
    $("#categorias").innerHTML = CATEGORIAS.map((c) => {
      const daCategoria = PRODUTOS.filter((p) => p.categoria === c.id && !p.imagens[0].includes("sem-foto"));
      const capa = daCategoria.find((p) => p.destaque) || daCategoria[0];
      const src = capa ? capa.imagens[0] : `img/categorias/${c.id}.svg`;
      return `<a class="cartao-categoria" href="catalogo.html#${c.id}">
        <span class="foto-cat${capa ? "" : " ilustracao"}"><img src="${esc(src)}" alt="" loading="lazy" width="800" height="800"></span>
        <h3>${esc(c.nome)}</h3></a>`;
    }).join("");
    const marcados = PRODUTOS.filter((p) => p.destaque);
    const destaques = (marcados.length ? marcados : PRODUTOS).slice(0, 8);
    $("#destaques").innerHTML = destaques.length ? destaques.map(cartaoProduto).join("") : semPecas();
    $("#hero-whats").href = linkWhats("Olá! Gostaria de ajuda para escolher uma joia.");
    return paginaInicio;
  }

  function paginaCatalogo() {
    const estado = { cat: "", busca: "", material: "", ordem: "relevancia" };
    const chips = $("#chips"), grade = $("#grade"), info = $("#info");
    chips.innerHTML = [{ id: "", nome: "Todas" }, ...CATEGORIAS].map((c) => `<button class="chip" data-cat="${c.id}" aria-pressed="false">${esc(c.nome)}</button>`).join("");
    function materiais() {
      const lista = [...new Set(PRODUTOS.map((p) => p.material).filter(Boolean))].sort();
      if (estado.material && !lista.includes(estado.material)) estado.material = "";
      $("#material").innerHTML = `<option value="">Todos os materiais</option>` + lista.map((m) => `<option${m === estado.material ? " selected" : ""}>${esc(m)}</option>`).join("");
    }

    const normal = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    function desenhar() {
      const c = CATEGORIAS.find((x) => x.id === estado.cat);
      $("#titulo").textContent = c ? c.nome : "Catálogo";
      $("#frase").textContent = c ? c.frase : "Todas as peças da Pant Joias em aço inoxidável e folheados a ouro 18k.";
      $("#migalha-atual").textContent = c ? c.nome : "Catálogo";
      document.title = `${c ? c.nome : "Catálogo"} | ${L.nome}`;
      chips.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === estado.cat));

      let lista = PRODUTOS.filter((p) =>
        (!estado.cat || p.categoria === estado.cat) &&
        (!estado.material || p.material === estado.material) &&
        (!estado.busca || normal(`${p.nome} ${p.material} ${p.descricao} ${nomeCategoria(p.categoria)}`).includes(normal(estado.busca))));
      if (estado.ordem === "relevancia") lista.sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0));
      if (estado.ordem === "menor") lista.sort((a, b) => (a.preco || 1e9) - (b.preco || 1e9));
      if (estado.ordem === "maior") lista.sort((a, b) => b.preco - a.preco);
      if (estado.ordem === "nome") lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

      info.textContent = PRODUTOS.length ? `${lista.length} ${lista.length === 1 ? "peça encontrada" : "peças encontradas"}` : "";
      grade.innerHTML = !PRODUTOS.length ? semPecas() : lista.length ? lista.map(cartaoProduto).join("") :
        `<div class="vazio" style="grid-column:1/-1"><h3>Nenhuma peça encontrada</h3><p>Tente outra palavra ou limpe os filtros.</p><button class="btn btn-claro" id="limpar">Limpar filtros</button></div>`;
      const limpar = $("#limpar");
      if (limpar) limpar.onclick = () => { estado.busca = estado.material = ""; $("#busca").value = ""; $("#material").value = ""; irPara(""); };
    }
    function irPara(cat) {
      estado.cat = cat;
      history.replaceState(null, "", cat ? `#${cat}` : location.pathname);
      montarCabecalho(); atualizarContador(); desenhar();
    }
    function lerHash() {
      const h = hashAtual();
      if (h === "busca") { estado.cat = ""; setTimeout(() => $("#busca").focus(), 50); }
      else estado.cat = CATEGORIAS.some((c) => c.id === h) ? h : "";
      montarCabecalho(); atualizarContador(); materiais(); desenhar();
    }
    chips.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) irPara(b.dataset.cat); });
    $("#busca").addEventListener("input", (e) => { estado.busca = e.target.value.trim(); desenhar(); });
    $("#material").addEventListener("change", (e) => { estado.material = e.target.value; desenhar(); });
    $("#ordem").addEventListener("change", (e) => { estado.ordem = e.target.value; desenhar(); });
    window.addEventListener("hashchange", lerHash);
    lerHash();
    return () => { materiais(); desenhar(); };
  }

  // Que categorias combinam com cada uma (para o "Compre junto")
  const COMBINA = {
    brincos: ["colares", "aneis", "pulseiras"],
    colares: ["brincos", "pulseiras", "aneis"],
    pulseiras: ["aneis", "brincos", "tornozeleiras"],
    aneis: ["pulseiras", "brincos", "colares"],
    tornozeleiras: ["pulseiras", "brincos", "aneis"],
    conjuntos: ["aneis", "pulseiras", "brincos"],
  };
  function escolherCompreJunto(p) {
    const ok = (x) => x.id !== p.id && x.preco > 0 && !x.tamanhos;
    const escolhidos = [];
    for (const cat of COMBINA[p.categoria] || []) {
      const op = PRODUTOS.filter((x) => x.categoria === cat && ok(x));
      if (!op.length) continue;
      // varia a sugestão de peça para peça, priorizando destaques
      const dest = op.filter((x) => x.destaque);
      const lista = dest.length ? dest : op;
      const n = [...p.id].reduce((s, ch) => s + ch.charCodeAt(0), 0);
      escolhidos.push(lista[n % lista.length]);
      if (escolhidos.length === 2) break;
    }
    return escolhidos;
  }

  function paginaProduto() {
    function desenhar() {
      const p = acharProduto(hashAtual());
      const alvo = $("#produto");
      if (!p) {
        alvo.innerHTML = `<div class="vazio" style="grid-column:1/-1"><h3>Produto não encontrado</h3><p>Esta peça pode ter saído do catálogo.</p><a class="btn" href="catalogo.html">Ver catálogo</a></div>`;
        return;
      }
      document.title = `${p.nome} | ${L.nome}`;
      $("#migalha-cat").textContent = nomeCategoria(p.categoria);
      $("#migalha-cat").href = `catalogo.html#${p.categoria}`;
      $("#migalha-atual").textContent = p.nome;
      let qtd = 1, tamanho = "";

      alvo.innerHTML = `
        <div class="galeria">
          <div class="miniaturas">${p.imagens.map((src, i) => `<button data-foto="${i}" aria-label="Foto ${i + 1}" aria-current="${i === 0}"><img src="${esc(src)}" alt="" width="800" height="800"></button>`).join("")}</div>
          <div class="foto-principal"><img id="foto" src="${esc(p.imagens[0])}" alt="${esc(p.nome)}" width="800" height="800"></div>
        </div>
        <div class="detalhe">
          <div class="sobretitulo">${esc(nomeCategoria(p.categoria))} · ${esc(p.material)}</div>
          <h1>${esc(p.nome)}</h1>
          ${htmlPrecos(p)}
          ${p.preco && p.precoAntigo > p.preco ? `<span class="economia">Você economiza ${real(p.precoAntigo - p.preco)}</span>` : ""}
          <p class="descricao">${esc(p.descricao)}</p>
          ${p.tamanhos ? `<div class="opcao"><div class="opcao-titulo">Tamanho do aro</div>
            <div class="tamanhos">${p.tamanhos.map((t) => `<button data-tam="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join("")}</div>
            <div class="erro-tamanho" id="erro-tam" hidden>Escolha um tamanho para continuar.</div></div>` : ""}
          <div class="compra"${p.preco ? "" : " hidden"}>
            <div class="qtd"><button data-q="-1" aria-label="Diminuir">−</button><output id="qtd">1</output><button data-q="1" aria-label="Aumentar">+</button></div>
            <button class="btn" id="adicionar">Adicionar à sacola</button>
          </div>
          <a class="btn btn-whats btn-bloco" id="whats-produto" target="_blank" rel="noopener">${ICONE.whats.replace("<svg", '<svg width="20" height="20"')} ${p.preco ? "Comprar pelo WhatsApp" : "Consultar preço pelo WhatsApp"}</a>
          <ul class="lista-detalhes">${p.detalhes.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
          <div class="garantias"><span>◆ Embalagem pronta para presente</span><span>◆ Dúvidas sobre a peça? Fale com a gente no WhatsApp</span></div>
        </div>`;

      const atualizarWhats = () => {
        $("#whats-produto").href = linkWhats(p.preco
          ? `Olá! Tenho interesse na peça *${p.nome}*${p.material ? ` (${p.material})` : ""}${tamanho ? `, tamanho ${tamanho}` : ""}, quantidade ${qtd}, valor ${real(p.preco)}.`
          : `Olá! Tenho interesse na peça *${p.nome}*${tamanho ? `, tamanho ${tamanho}` : ""}. Qual o valor?`);
      };
      atualizarWhats();

      alvo.querySelectorAll("[data-foto]").forEach((b) => b.addEventListener("click", () => {
        $("#foto").src = p.imagens[b.dataset.foto];
        alvo.querySelectorAll("[data-foto]").forEach((x) => x.setAttribute("aria-current", x === b));
      }));
      alvo.querySelectorAll("[data-tam]").forEach((b) => b.addEventListener("click", () => {
        tamanho = b.dataset.tam;
        alvo.querySelectorAll("[data-tam]").forEach((x) => x.setAttribute("aria-pressed", x === b));
        $("#erro-tam").hidden = true; atualizarWhats();
      }));
      alvo.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => {
        qtd = Math.max(1, Math.min(20, qtd + Number(b.dataset.q)));
        $("#qtd").textContent = qtd; atualizarWhats();
      }));
      $("#adicionar").addEventListener("click", () => {
        if (p.tamanhos && !tamanho) { $("#erro-tam").hidden = false; return; }
        Sacola.adicionar(p.id, qtd, tamanho);
        avisar(`${p.nome}${tamanho ? ` (aro ${tamanho})` : ""} foi adicionado à sacola.`);
      });

      // ---- Compre junto: a peça + até 2 que combinam (de outras categorias) ----
      const juntos = p.preco ? escolherCompreJunto(p) : [];
      const caixa = $("#compre-junto");
      caixa.hidden = !juntos.length;
      if (juntos.length) {
        const todos = [p, ...juntos];
        caixa.innerHTML = `
          <div class="cabeca-secao"><div><div class="sobretitulo">Combina com esta peça</div><h2>Compre junto</h2></div></div>
          <div class="cj">
            <div class="cj-itens">${todos.map((x, i) => `
              ${i ? '<span class="cj-mais" aria-hidden="true">+</span>' : ""}
              <label class="cj-item">
                <span class="cj-foto">${i === 0 ? '<span class="cj-tag">Esta peça</span>' : ""}<img src="${esc(x.imagens[0])}" alt="" loading="lazy" width="800" height="800"></span>
                <span class="cj-info">
                  <input type="checkbox" data-cj="${i}" checked ${i === 0 ? "disabled" : ""} aria-label="Incluir ${esc(x.nome)}">
                  <span><span class="cj-nome">${esc(x.nome)}</span><span class="preco">${real(x.preco)}</span></span>
                </span>
              </label>`).join("")}
            </div>
            <div class="cj-total">
              <span class="pequeno" id="cj-qtd"></span>
              <span class="cj-valor" id="cj-valor"></span>
              <span class="pequeno" id="cj-parcela"></span>
              <button class="btn" id="cj-add">Adicionar à sacola</button>
              <span class="erro-tamanho" id="cj-erro" hidden>Escolha o tamanho do aro acima.</span>
            </div>
          </div>`;
        const marcados = () => todos.filter((_, i) => i === 0 || caixa.querySelector(`[data-cj="${i}"]`).checked);
        const somar = () => {
          const sel = marcados(), total = sel.reduce((s, x) => s + x.preco, 0);
          $("#cj-qtd").textContent = `Total de ${sel.length} ${sel.length === 1 ? "peça" : "peças"}`;
          $("#cj-valor").textContent = real(total);
          $("#cj-parcela").textContent = L.parcelasSemJuros > 1 ? `ou ${L.parcelasSemJuros}x de ${real(total / L.parcelasSemJuros)} sem juros` : "";
          $("#cj-add").textContent = sel.length > 1 ? `Adicionar as ${sel.length} à sacola` : "Adicionar à sacola";
        };
        caixa.querySelectorAll("[data-cj]").forEach((c) => c.addEventListener("change", somar));
        $("#cj-add").addEventListener("click", () => {
          if (p.tamanhos && !tamanho) { $("#cj-erro").hidden = false; $("#erro-tam").hidden = false; document.querySelector(".tamanhos").scrollIntoView({ block: "center" }); return; }
          $("#cj-erro").hidden = true;
          const sel = marcados();
          sel.forEach((x) => Sacola.adicionar(x.id, 1, x === p ? tamanho : ""));
          avisar(sel.length > 1 ? `${sel.length} peças foram adicionadas à sacola.` : `${p.nome} foi adicionado à sacola.`);
        });
        somar();
      }

      // ---- Confira também: mesma categoria primeiro, depois outras peças ----
      const usados = new Set([p.id, ...juntos.map((x) => x.id)]);
      const mesma = PRODUTOS.filter((x) => x.categoria === p.categoria && !usados.has(x.id));
      const outras = PRODUTOS.filter((x) => x.categoria !== p.categoria && !usados.has(x.id)).sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0));
      const confira = [...mesma, ...outras].slice(0, 8);
      $("#secao-confira").hidden = !confira.length;
      $("#relacionados").innerHTML = confira.map(cartaoProduto).join("");
    }
    window.addEventListener("hashchange", () => { desenhar(); window.scrollTo(0, 0); });
    desenhar();
    return desenhar;
  }

  // Endereço de retirada (dados em js/config.js)
  const textoRetirada = () => { const r = L.retirada || {}; return [r.endereco, r.cidade, r.cep && `CEP ${r.cep}`].filter(Boolean).join(", "); };
  function htmlRetirada(oculto) {
    const r = L.retirada;
    if (!r || !r.endereco) return "";
    const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(textoRetirada())}`;
    return `<div class="info-retirada" id="info-retirada" ${oculto ? "hidden" : ""}>
      <div class="opcao-titulo">Local de retirada</div>
      <p><b>${esc(r.endereco)}</b><br>${esc(r.cidade)}${r.cep ? ` · CEP ${esc(r.cep)}` : ""}</p>
      ${r.referencia ? `<p class="pequeno">Referência: ${esc(r.referencia)}</p>` : ""}
      ${r.horario ? `<p class="pequeno">Horário: ${esc(r.horario)}</p>` : ""}
      ${r.observacao ? `<p class="aviso-retirada">${esc(r.observacao)}</p>` : ""}
      <a class="link-sublinhado" href="${mapa}" target="_blank" rel="noopener">Ver no mapa</a>
    </div>`;
  }

  function paginaCarrinho() {
    const alvo = $("#carrinho");
    let entrega = "Entrega", pagamento = L.formasPagamento[0];

    function desenhar() {
      const itens = Sacola.ler();
      if (!itens.length) {
        alvo.innerHTML = `<div class="vazio" style="grid-column:1/-1"><h3>Sua sacola está vazia</h3><p>Que tal começar pelas peças mais amadas?</p><a class="btn" href="catalogo.html">Explorar o catálogo</a></div>`;
        return;
      }
      const total = Sacola.total();
      const falta = L.freteGratisAcimaDe ? Math.max(0, L.freteGratisAcimaDe - total) : 0;
      const pct = L.freteGratisAcimaDe ? Math.min(100, (total / L.freteGratisAcimaDe) * 100) : 0;

      alvo.innerHTML = `
        <div>
          <ul class="itens">${itens.map((i, n) => {
            const p = acharProduto(i.id);
            return `<li class="item">
              <a href="produto.html#${p.id}"><img src="${esc(p.imagens[0])}" alt="${esc(p.nome)}" width="800" height="800"></a>
              <div><span class="meta">${esc(p.material)}${i.tamanho ? ` · Aro ${esc(i.tamanho)}` : ""}</span>
                <h3><a href="produto.html#${p.id}">${esc(p.nome)}</a></h3>
                <span class="meta">${real(p.preco)} cada</span></div>
              <div class="direita">
                <div class="qtd"><button data-alt="${n}" data-d="-1" aria-label="Diminuir">−</button><output>${i.qtd}</output><button data-alt="${n}" data-d="1" aria-label="Aumentar">+</button></div>
                <span class="preco">${real(p.preco * i.qtd)}</span>
                <button class="remover" data-rem="${n}">Remover</button>
              </div></li>`;
          }).join("")}</ul>
          <p style="margin-top:20px"><a class="link-sublinhado" href="catalogo.html">← Continuar comprando</a></p>
        </div>
        <aside class="resumo">
          <h2>Resumo</h2>
          <div class="linha-resumo"><span>Subtotal (${Sacola.quantidade()} ${Sacola.quantidade() === 1 ? "item" : "itens"})</span><span class="preco">${real(total)}</span></div>
          <div class="linha-resumo"><span>Frete</span><span>${falta === 0 && L.freteGratisAcimaDe ? "Grátis" : "A combinar"}</span></div>
          ${L.freteGratisAcimaDe ? `<div class="barra-frete"><i style="width:${pct}%"></i></div>
          <div class="msg-frete">${falta > 0 ? `Faltam ${real(falta)} para o frete grátis.` : "Você ganhou frete grátis!"}</div>` : `<div class="msg-frete">${esc(L.textoFrete)}</div>`}
          <div class="linha-resumo total"><span>Total</span><span>${real(total)}</span></div>
          ${L.parcelasSemJuros > 1 ? `<div class="pequeno" style="text-align:right">ou ${L.parcelasSemJuros}x de ${real(total / L.parcelasSemJuros)} sem juros</div>` : ""}

          <form class="form-pedido" id="form" novalidate>
            <label>Seu nome<input class="campo" id="nome" autocomplete="name" required></label>
            <div><div class="opcao-titulo">Como prefere receber?</div>
              <div class="radios">${["Entrega", "Retirada"].map((o) => `<label><input type="radio" name="entrega" value="${o}" ${o === entrega ? "checked" : ""}>${o}</label>`).join("")}</div></div>
            ${htmlRetirada(entrega !== "Retirada")}
            <label id="campo-end" ${entrega === "Retirada" ? "hidden" : ""}>Endereço com CEP<textarea class="campo" id="endereco" autocomplete="street-address" placeholder="Rua, número, bairro, cidade, CEP"></textarea></label>
            <label>Forma de pagamento<select class="campo" id="pagamento">${L.formasPagamento.map((f) => `<option ${f === pagamento ? "selected" : ""}>${esc(f)}</option>`).join("")}</select></label>
            ${L.avisoCartao ? `<p class="aviso-cartao" id="aviso-cartao" ${/cart/i.test(pagamento) ? "" : "hidden"}>${esc(L.avisoCartao)}</p>` : ""}
            <label>Observações (opcional)<input class="campo" id="obs" placeholder="Ex.: é para presente"></label>
            <button class="btn btn-whats btn-bloco" type="submit">${ICONE.whats.replace("<svg", '<svg width="20" height="20"')} Finalizar pedido pelo WhatsApp</button>
            <p class="pequeno" id="erro-form" style="color:#a23b2a" hidden></p>
            <p class="pequeno">Você será levada(o) ao WhatsApp com o pedido pronto. A compra é confirmada no atendimento.</p>
          </form>
        </aside>`;
    }

    alvo.addEventListener("click", (e) => {
      const a = e.target.closest("[data-alt]"), r = e.target.closest("[data-rem]");
      if (a) { const i = Sacola.ler()[a.dataset.alt]; Sacola.alterar(+a.dataset.alt, i.qtd + Number(a.dataset.d)); desenhar(); }
      if (r) { Sacola.alterar(+r.dataset.rem, 0); desenhar(); }
    });
    alvo.addEventListener("change", (e) => {
      if (e.target.name === "entrega") { entrega = e.target.value; $("#campo-end").hidden = entrega === "Retirada"; const r = $("#info-retirada"); if (r) r.hidden = entrega !== "Retirada"; }
      if (e.target.id === "pagamento") { pagamento = e.target.value; const av = $("#aviso-cartao"); if (av) av.hidden = !/cart/i.test(pagamento); }
    });
    alvo.addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = $("#nome").value.trim(), end = $("#endereco").value.trim(), obs = $("#obs").value.trim();
      const erro = $("#erro-form");
      if (!nome || (entrega === "Entrega" && !end)) {
        erro.textContent = !nome ? "Informe seu nome." : "Informe o endereço de entrega.";
        erro.style.color = "#a23b2a"; erro.hidden = false; return;
      }
      erro.hidden = true;
      const linhas = Sacola.ler().map((i) => {
        const p = acharProduto(i.id);
        return `• ${i.qtd}x ${p.nome}${i.tamanho ? ` (aro ${i.tamanho})` : ""} — ${real(p.preco * i.qtd)}`;
      });
      const msg = [
        `Olá, *${L.nome}*! Gostaria de fazer um pedido:`, "", ...linhas, "",
        `*Total: ${real(Sacola.total())}*`, "",
        `Nome: ${nome}`, `Recebimento: ${entrega}`, entrega === "Entrega" ? `Endereço: ${end}` : (L.retirada ? `Local de retirada: ${textoRetirada()}` : ""),
        `Pagamento: ${pagamento}${/cart/i.test(pagamento) ? " (combinar link ou maquininha)" : ""}`, obs ? `Obs.: ${obs}` : "",
      ].filter((l, i, arr) => l !== "" || arr[i - 1] !== "").join("\n");
      // abre o WhatsApp; se o navegador bloquear, mostra um link para tocar
      erro.innerHTML = `<a class="link-sublinhado" style="color:var(--whats)" href="${linkWhats(msg)}" target="_blank" rel="noopener">Pedido pronto — toque aqui para abrir o WhatsApp</a>`;
      erro.style.color = ""; erro.hidden = false;
      try { window.open(linkWhats(msg), "_blank", "noopener"); } catch {}
    });
    desenhar();
    return desenhar;
  }

  /* ---------- inicialização ---------- */
  window.PJ = { Dados, CATEGORIAS, esc, real, normalizar, fotoSrc, verificarEditor, todos: () => TODOS };
  montarCabecalho();
  montarRodape();
  const paginas = { inicio: paginaInicio, catalogo: paginaCatalogo, produto: paginaProduto, carrinho: paginaCarrinho };
  const iniciarPagina = paginas[document.body.dataset.pagina];
  verificarEditor().then(() => {});
  Dados.iniciar().then(() => {
    atualizarContador();
    Dados.pronto = true;
    document.dispatchEvent(new Event("pj:dados"));
    const redesenhar = iniciarPagina ? iniciarPagina() : null;
    Dados.aoMudar = () => { atualizarContador(); redesenhar && redesenhar(); document.dispatchEvent(new Event("pj:dados")); };
  });
}

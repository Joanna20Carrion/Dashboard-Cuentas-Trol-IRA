// Dashboard con vistas enlazadas: cuentas trol de la Internet Research Agency (2015-2017)
// Versión web estática: todos los filtros se calculan en el navegador.
"use strict";

// ---------------------------------------------------------------- Datos
const G = window.DATOS_GENERAL, T = window.DATOS_TUITS, R = window.DATOS_RED, X = window.DATOS_TEXTO;

function decodificar(b64, Tipo) {
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Tipo(bytes.buffer);
}

const N = T.n;
const CATEGORIAS = G.categorias, COLORES = G.colores, TOPICOS = G.topicos, COLORES_TOPICOS = G.colores_topicos;
const NT = TOPICOS.length, K = CATEGORIAS.length;
const GRIS = "#DDDDDD";
const autor = decodificar(T.autor, Uint16Array);
const semana = decodificar(T.semana, Uint8Array);
const mes = decodificar(T.mes, Uint8Array);
const banderas = decodificar(T.banderas, Uint8Array);
const tono = decodificar(T.tono, Int8Array);
const catAutor = Uint8Array.from(G.cat_autor);
const cat = new Uint8Array(N), topico = new Int8Array(N), retuit = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  cat[i] = catAutor[autor[i]];
  topico[i] = (banderas[i] & 15) - 1;
  retuit[i] = (banderas[i] >> 4) & 1;
}
const SEMANAS = G.semanas, MESES_DATOS = G.meses;

// Red
const nodos = R.nodos, NN = nodos.cuenta.length;
const aristaFila = decodificar(R.arista_fila, Uint32Array), aristaDestino = decodificar(R.arista_destino, Uint16Array);
const indiceNodo = new Map(nodos.cuenta.map((c, i) => [c, i]));
const indiceAutor = new Map(G.autores.map((c, i) => [c, i]));
const autorDeNodo = Int32Array.from(nodos.cuenta.map(c => indiceAutor.has(c) ? indiceAutor.get(c) : -1));
const nodoDeAutor = new Int32Array(G.autores.length).fill(-1);
autorDeNodo.forEach((a, n) => { if (a >= 0) nodoDeAutor[a] = n; });

// Muestra con texto
const posMuestra = new Int32Array(N).fill(-1);
X.fila.forEach((f, j) => { posMuestra[f] = j; });
const NM = X.fila.length;
const textoMin = X.texto.map(t => t.toLowerCase());

// Mapa
const MAPA = G.mapa;

// ---------------------------------------------------------------- Formato en español
const fmt = v => Math.round(v).toLocaleString("de-DE");
const dec = (v, d) => v.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const signo = (v, d) => (v >= 0 ? "+" : "−") + dec(Math.abs(v), d);
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MARCAS = ["2015-01-01", "2015-07-01", "2016-01-01", "2016-07-01", "2017-01-01", "2017-07-01", "2018-01-01"];
const EJE_FECHAS = { tickvals: MARCAS, ticktext: MARCAS.map(d => MESES[+d.slice(5, 7) - 1] + " " + d.slice(0, 4)), hoverformat: "%d/%m/%Y" };
const EVENTOS = [["2016-07-18", "Convención republicana"], ["2016-11-08", "Elección"], ["2017-01-20", "Investidura"]];
const ESTILO = { plot_bgcolor: "#ffffff", paper_bgcolor: "#ffffff", separators: ",.", font: { family: "sans-serif" } };
const CONFIG = { displaylogo: false, responsive: true };
const fechaCorta = s => s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
const escapar = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function titulo(texto, subtitulo) {
  return { text: "<b>" + texto + "</b>" + (subtitulo ? "<br><sup>" + subtitulo + "</sup>" : ""), font: { size: 13 }, x: 0.01 };
}
function transparente(color, alfa) {
  const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alfa})`;
}
function eventos(layout, periodo) {
  layout.shapes = EVENTOS.map(([f]) => ({ type: "line", x0: f, x1: f, y0: 0, y1: 1, yref: "paper", line: { color: "#777", dash: "dot", width: 1 } }));
  layout.annotations = EVENTOS.map(([f, t]) => ({ x: f, y: 1, yref: "paper", text: t, showarrow: false, xanchor: t === "Investidura" ? "left" : "right", font: { size: 10, color: "#555" } }));
  if (periodo) layout.shapes.push({ type: "rect", x0: SEMANAS[periodo[0]], x1: SEMANAS[periodo[1]], y0: 0, y1: 1, yref: "paper", fillcolor: "#999999", opacity: 0.15, line: { width: 0 } });
}

// ---------------------------------------------------------------- Estado y filtros
const VACIO = () => ({ periodo: null, cuentas: [], topico: null, filas: [], tuit: null });
let estado = VACIO();
let categorias = new Set(CATEGORIAS);
let buscar = "";
let mascaraCuentas = null, mascaraFilas = null, mascaraBuscar = null;

function actualizarMascaras() {
  mascaraCuentas = null;
  if (estado.cuentas.length) {
    // Tuits publicados por esas cuentas o que las nombran
    mascaraCuentas = new Uint8Array(N);
    const autores = new Set(estado.cuentas.map(c => indiceAutor.get(c)).filter(a => a !== undefined));
    const destinos = new Set(estado.cuentas.map(c => indiceNodo.get(c)).filter(n => n !== undefined));
    for (let i = 0; i < N; i++) if (autores.has(autor[i])) mascaraCuentas[i] = 1;
    for (let e = 0; e < aristaFila.length; e++) if (destinos.has(aristaDestino[e])) mascaraCuentas[aristaFila[e]] = 1;
  }
  mascaraFilas = null;
  if (estado.filas.length) {
    mascaraFilas = new Uint8Array(N);
    estado.filas.forEach(f => { mascaraFilas[f] = 1; });
  }
  mascaraBuscar = null;
  const b = buscar.trim().toLowerCase();
  if (b) {
    mascaraBuscar = new Uint8Array(N);
    for (let j = 0; j < NM; j++) if (textoMin[j].includes(b)) mascaraBuscar[X.fila[j]] = 1;
  }
}

// Selección con todos los filtros menos los de «sin» (cada vista ignora el suyo)
function seleccion(sin = []) {
  const s = new Uint8Array(N);
  const catOk = CATEGORIAS.map(c => categorias.has(c));
  const usaCat = !sin.includes("categoria") && catOk.some(v => !v);
  const per = !sin.includes("periodo") ? estado.periodo : null;
  const cue = !sin.includes("cuentas") ? mascaraCuentas : null;
  const top = !sin.includes("topico") ? estado.topico : null;
  const fil = !sin.includes("filas") ? mascaraFilas : null;
  const bus = mascaraBuscar;
  for (let i = 0; i < N; i++) {
    if (usaCat && !catOk[cat[i]]) continue;
    if (per && (semana[i] < per[0] || semana[i] > per[1])) continue;
    if (cue && !cue[i]) continue;
    if (top !== null && topico[i] !== top) continue;
    if (fil && !fil[i]) continue;
    if (bus && !bus[i]) continue;
    s[i] = 1;
  }
  return s;
}

function describir() {
  const partes = [];
  if (categorias.size < K) partes.push("categorías: " + (CATEGORIAS.filter(c => categorias.has(c)).join(", ") || "ninguna"));
  if (estado.periodo) partes.push(`semanas del ${fechaCorta(SEMANAS[estado.periodo[0]])} al ${fechaCorta(SEMANAS[estado.periodo[1]])}`);
  if (estado.cuentas.length) {
    const c = estado.cuentas.slice(0, 4).map(x => "@" + x).join(", ");
    partes.push("cuentas " + c + (estado.cuentas.length > 4 ? ` y ${estado.cuentas.length - 4} más` : ""));
  }
  if (estado.topico !== null) partes.push(`tópico «${TOPICOS[estado.topico]}»`);
  if (estado.filas.length) partes.push(`${fmt(estado.filas.length)} tuits elegidos con el lazo en el mapa`);
  if (buscar.trim()) partes.push(`texto con «${escapar(buscar.trim())}» (búsqueda sobre la muestra de ${fmt(NM)} tuits)`);
  return "<b>Selección activa:</b> " + (partes.length ? partes.join(" · ") : "ninguna (todos los tuits)");
}

// ---------------------------------------------------------------- Vista 1: grafo
function figuraGrafo() {
  const sel = seleccion(["cuentas"]);
  const publicados = new Float64Array(G.autores.length);
  for (let i = 0; i < N; i++) if (sel[i]) publicados[autor[i]]++;
  const nombrada = new Float64Array(NN);
  const pares = new Map();
  for (let e = 0; e < aristaFila.length; e++) {
    const f = aristaFila[e];
    if (!sel[f]) continue;
    const d = aristaDestino[e];
    nombrada[d]++;
    const o = nodoDeAutor[autor[f]];
    if (o >= 0) { const k = o * 4096 + d; pares.set(k, (pares.get(k) || 0) + 1); }
  }
  const actividad = nodos.cuenta.map((c, n) => nodos.es_trol[n] ? (autorDeNodo[n] >= 0 ? publicados[autorDeNodo[n]] : 0) : nombrada[n]);
  const maxAct = Math.max(1, ...actividad);
  const tam = actividad.map(v => 4 + 26 * Math.sqrt(v / maxAct));
  const elegidas = new Set(estado.cuentas);

  const top = [...pares.entries()].sort((a, b) => b[1] - a[1]).slice(0, 1500);
  const ex = [], ey = [], sx = [], sy = [];
  for (const [k] of top) {
    const o = Math.floor(k / 4096), d = k % 4096;
    const destino = (elegidas.has(nodos.cuenta[o]) || elegidas.has(nodos.cuenta[d])) ? [sx, sy] : [ex, ey];
    destino[0].push(nodos.x[o], nodos.x[d], null); destino[1].push(nodos.y[o], nodos.y[d], null);
  }
  const trazas = [
    { type: "scattergl", x: ex, y: ey, mode: "lines", line: { color: "#BBBBBB", width: 0.5 }, opacity: 0.35, hoverinfo: "skip", showlegend: false },
    { type: "scattergl", x: sx, y: sy, mode: "lines", line: { color: "#333333", width: 1 }, hoverinfo: "skip", showlegend: false },
  ];
  for (const c of ["Cuenta externa", ...CATEGORIAS]) {
    const idx = nodos.categoria.map((x, n) => x === c ? n : -1).filter(n => n >= 0);
    const nombre = c === "Cuenta externa" ? "Cuenta externa (no trol)" : c;
    trazas.push({ type: "scatter", x: [null], y: [null], mode: "markers", name: nombre, legendgroup: c, marker: { size: 10, color: COLORES[c] } });
    trazas.push({
      type: "scatter", x: idx.map(n => nodos.x[n]), y: idx.map(n => nodos.y[n]), mode: "markers", name: nombre,
      legendgroup: c, showlegend: false, customdata: idx.map(n => nodos.cuenta[n]),
      text: idx.map(n => `<b>@${nodos.cuenta[n]}</b><br>${nombre}<br>` +
        (c !== "Cuenta externa" ? `Seguidores: ${fmt(nodos.seguidores[n])}<br>Tuits en la selección: ${fmt(actividad[n])}<br>`
                                : `Veces nombrada en la selección: ${fmt(actividad[n])}<br>`) +
        `Grado: ${nodos.grado[n]} cuentas conectadas<br>Intermediación: ${dec(nodos.intermediacion[n], 3)}<br>` +
        `PageRank: ${dec(nodos.pagerank[n], 4)}<br>Comunidad ${nodos.comunidad[n]}`),
      hovertemplate: "%{text}<extra></extra>",
      marker: {
        size: idx.map(n => tam[n]), color: idx.map(n => actividad[n] > 0 ? COLORES[c] : GRIS),
        line: { color: idx.map(n => elegidas.has(nodos.cuenta[n]) ? "#000000" : "white"), width: idx.map(n => elegidas.has(nodos.cuenta[n]) ? 2 : 0.5) },
      },
    });
  }
  const etiquetas = actividad.map((v, n) => [v, n]).sort((a, b) => b[0] - a[0]).slice(0, 10).map(p => p[1]);
  if (elegidas.size <= 5) elegidas.forEach(c => { if (indiceNodo.has(c) && !etiquetas.includes(indiceNodo.get(c))) etiquetas.push(indiceNodo.get(c)); });
  trazas.push({ type: "scatter", x: etiquetas.map(n => nodos.x[n]), y: etiquetas.map(n => nodos.y[n]), mode: "text",
    text: etiquetas.map(n => "@" + nodos.cuenta[n]), textposition: "top center", textfont: { size: 10, color: "#222" }, hoverinfo: "skip", showlegend: false });
  const layout = Object.assign({
    title: titulo("Vista 1: Red de menciones y retuits · clic en una cuenta o lazo para varias",
      "tamaño = tuits publicados (trol) o veces nombrada (externa) en la selección; gris = sin actividad; posición = ForceAtlas2"),
    dragmode: "lasso", legend: { title: { text: "Tipo de cuenta" }, font: { size: 10 }, itemsizing: "constant" },
    margin: { l: 10, r: 10, t: 55, b: 10 }, uirevision: "grafo",
    xaxis: { visible: false }, yaxis: { visible: false },
  }, ESTILO);
  return [trazas, layout];
}

// ---------------------------------------------------------------- Vista 2: términos
function barras(terminos, valores, colores, texto, eje, sub) {
  const orden = valores.map((v, i) => i).sort((a, b) => valores[a] - valores[b]);
  const traza = {
    type: "bar", orientation: "h", x: orden.map(i => valores[i]), y: orden.map(i => terminos[i]),
    marker: { color: Array.isArray(colores) ? orden.map(i => colores[i]) : colores },
    customdata: orden.map(i => terminos[i].split(" (")[0]), hovertemplate: "<b>%{customdata}</b><br>%{x}<extra></extra>",
  };
  const layout = Object.assign({ title: titulo(texto, sub), xaxis: { title: { text: eje }, gridcolor: "#f0f0f0" },
    margin: { l: 10, r: 20, t: 55, b: 40 }, yaxis: { automargin: true } }, ESTILO);
  if (!terminos.length) layout.annotations = [{ text: "No hay tuits con esta selección", x: 0.5, y: 0.5, xref: "paper", yref: "paper", showarrow: false }];
  return [[traza], layout];
}

function figuraTerminos(sel) {
  const unaCat = categorias.size === 1 ? [...categorias][0] : null;
  const otros = estado.periodo || estado.cuentas.length || estado.topico !== null || estado.filas.length || buscar.trim();
  const SUB = "clic en un término para buscarlo en los tuits";
  if (estado.cuentas.length === 1 && G.tfidf[estado.cuentas[0]]) {
    const c = estado.cuentas[0], [t, v] = G.tfidf[c];
    const n = indiceNodo.get(c), color = n !== undefined ? COLORES[nodos.categoria[n]] || "#0072B2" : "#0072B2";
    return barras(t, v, color, `Vista 2: Términos distintivos de @${c} (TF-IDF por cuenta)`, "Puntaje TF-IDF [adimensional]", SUB);
  }
  if (unaCat && !otros && G.tfidf["CATEGORIA_" + unaCat]) {
    const [t, v] = G.tfidf["CATEGORIA_" + unaCat];
    return barras(t, v, COLORES[unaCat], `Vista 2: Términos distintivos de «${unaCat}» (TF-IDF por categoría)`, "Puntaje TF-IDF [adimensional]", SUB);
  }
  if (!otros && categorias.size === K) {
    const t = [], v = [], col = [];
    for (const c of CATEGORIAS) {
      const d = G.tfidf["CATEGORIA_" + c];
      if (!d) continue;
      for (let i = 0; i < 3; i++) { t.push(`${d[0][i]} (${c.split(" ").pop()})`); v.push(d[1][i]); col.push(COLORES[c]); }
    }
    return barras(t, v, col, "Vista 2: Términos que distinguen a cada categoría (TF-IDF)", "Puntaje TF-IDF [adimensional]",
      "color = categoría · clic en un término para buscarlo en los tuits");
  }
  // Cualquier otra selección: términos sobrerrepresentados (sobre la muestra con texto)
  const conteo = new Map();
  let total = 0;
  for (let j = 0; j < NM; j++) {
    if (!sel[X.fila[j]]) continue;
    for (const p of X.limpio[j].split(" ")) { if (!p) continue; conteo.set(p, (conteo.get(p) || 0) + 1); total++; }
  }
  const puntajes = [];
  for (const [p, c] of conteo) {
    const razon = (c / Math.max(1, total)) / (((G.ref[p] || 0) + 1) / G.total_ref);
    if (c >= 3 && razon > 1) puntajes.push([p, c * Math.log2(razon)]);
  }
  puntajes.sort((a, b) => b[1] - a[1]);
  const top = puntajes.slice(0, 15);
  return barras(top.map(p => p[0]), top.map(p => Math.round(p[1] * 10) / 10), unaCat ? COLORES[unaCat] : "#0072B2",
    "Vista 2: Términos que distinguen a la selección", "Sobrerrepresentación [veces × log2(frec. selección / frec. total)]",
    `calculado sobre la muestra de ${fmt(NM)} tuits con texto · ${SUB}`);
}

// ---------------------------------------------------------------- Vista 3: serie temporal
function figuraSerie() {
  const sel = seleccion(["periodo"]);
  const NS = SEMANAS.length, conteo = new Float64Array(NS * K);
  for (let i = 0; i < N; i++) if (sel[i]) conteo[semana[i] * K + cat[i]]++;
  let maximo = 1;
  const trazas = CATEGORIAS.map((c, k) => {
    const y = SEMANAS.map((s, w) => conteo[w * K + k]);
    maximo = Math.max(maximo, ...y);
    return { type: "scatter", x: SEMANAS, y, name: c, mode: "lines+markers", line: { color: COLORES[c], width: 1.6 }, marker: { size: 3 },
      hovertemplate: "%{x|%d/%m/%Y}<br>%{y:,} tuits/semana<extra>" + c + "</extra>" };
  });
  const layout = Object.assign({
    title: titulo("Vista 3: Volumen semanal por categoría · arrastra en horizontal para elegir un periodo"),
    xaxis: Object.assign({ title: { text: "Semana [fecha]" } }, EJE_FECHAS),
    yaxis: { title: { text: "Tuits [tuits/semana]" }, range: [0, maximo * 1.08], gridcolor: "#f0f0f0" },
    dragmode: "select", selectdirection: "h", legend: { orientation: "h", y: -0.3, font: { size: 10 } },
    margin: { l: 55, r: 15, t: 40, b: 40 }, uirevision: "serie", hovermode: "x unified",
  }, ESTILO);
  eventos(layout, estado.periodo);
  return [trazas, layout];
}

// ---------------------------------------------------------------- Vista 4: estrategia
function figuraEstrategia() {
  const sel = seleccion(["categoria"]);
  const n = new Float64Array(K), rt = new Float64Array(K), suma = new Float64Array(K);
  for (let i = 0; i < N; i++) if (sel[i]) { n[cat[i]]++; rt[cat[i]] += retuit[i]; suma[cat[i]] += tono[i] / 100; }
  const total = Math.max(1, n.reduce((a, b) => a + b, 0));
  const pct = [...n].map((v, k) => v ? rt[k] * 100 / v : 0), med = [...n].map((v, k) => v ? suma[k] / v : 0), parte = [...n].map(v => v * 100 / total);
  const traza = {
    type: "bar", x: CATEGORIAS, y: pct,
    marker: { color: CATEGORIAS.map(c => categorias.has(c) ? COLORES[c] : transparente(COLORES[c], 0.25)), line: { color: "#333", width: 1 } },
    text: CATEGORIAS.map((c, k) => n[k] ? `${dec(pct[k], 0)} % RT<br>tono ${signo(med[k], 3)}<br>${dec(parte[k], 0)} % de la selección` : "sin tuits"),
    textposition: "outside", customdata: CATEGORIAS.map((c, k) => [fmt(n[k]), signo(med[k], 3), dec(parte[k], 1)]),
    hovertemplate: "<b>%{x}</b><br>Retuits: %{y:.1f} % de sus tuits<br>Tuits: %{customdata[0]} (%{customdata[2]} % de la selección)<br>Tono promedio: %{customdata[1]}<extra></extra>",
  };
  const layout = Object.assign({
    title: titulo("Vista 4: Estrategia de cada categoría · clic en una barra para dejar solo esa",
      "altura = % de sus tuits que son retuits; etiqueta = tono VADER (−1 a 1) y parte de la selección"),
    yaxis: { title: { text: "Retuits [% de los tuits]" }, range: [0, 125], gridcolor: "#f0f0f0" }, xaxis: { tickfont: { size: 10 } },
    margin: { l: 55, r: 15, t: 55, b: 40 },
  }, ESTILO);
  return [[traza], layout];
}

// ---------------------------------------------------------------- Vista 5: río temático
function figuraRio() {
  const sel = seleccion(["topico", "periodo"]);
  const NMS = MESES_DATOS.length, conteo = new Float64Array(NMS * NT);
  for (let i = 0; i < N; i++) if (sel[i] && topico[i] >= 0) conteo[mes[i] * NT + topico[i]]++;
  const desde = MESES_DATOS.findIndex(m => m >= "2015-01-01");
  const x = MESES_DATOS.slice(desde);
  let abajo = x.map((m, j) => { let s = 0; for (let k = 0; k < NT; k++) s += conteo[(j + desde) * NT + k]; return -s / 2; });
  const trazas = [], centros = [];
  TOPICOS.forEach((nombre, k) => {
    const valores = x.map((m, j) => conteo[(j + desde) * NT + k]);
    const arriba = abajo.map((v, j) => v + valores[j]);
    const relleno = (estado.topico === null || estado.topico === k) ? COLORES_TOPICOS[k] : transparente(COLORES_TOPICOS[k], 0.2);
    trazas.push({ type: "scatter", x, y: abajo, mode: "lines", line: { width: 0 }, showlegend: false, hoverinfo: "skip" });
    trazas.push({ type: "scatter", x, y: arriba, mode: "lines", line: { width: 0 }, fill: "tonexty", fillcolor: relleno, name: nombre, hoverinfo: "skip" });
    centros.push([k, nombre, abajo.map((v, j) => (v + arriba[j]) / 2), valores]);
    abajo = arriba;
  });
  // Puntos invisibles en el centro de cada banda: reciben el hover y el clic
  for (const [k, nombre, y, valores] of centros) {
    trazas.push({ type: "scatter", x, y, mode: "markers", marker: { size: 10, opacity: 0 }, showlegend: false,
      customdata: x.map(() => k), text: valores.map(v => fmt(v)),
      hovertemplate: "%{x|%m/%Y}<br>%{text} tuits/mes del tópico<extra>" + nombre + "</extra>" });
  }
  const layout = Object.assign({
    title: titulo("Vista 5: Río temático, tópicos LDA por mes · clic en una banda para filtrar",
      "ancho de la banda = tuits del mes cuyo tópico principal es ese [tuits/mes]"),
    xaxis: Object.assign({ title: { text: "Mes [fecha]" } }, EJE_FECHAS), yaxis: { visible: false },
    legend: { title: { text: "Tópico" }, font: { size: 10 } }, margin: { l: 15, r: 10, t: 55, b: 40 },
    uirevision: "rio", hovermode: "closest", hoverdistance: -1,
  }, ESTILO);
  eventos(layout, estado.periodo);
  return [trazas, layout];
}

// ---------------------------------------------------------------- Vista 6: mapa de tuits
function figuraMapa() {
  const sel = seleccion(["filas"]);
  const fuera = { x: [], y: [], f: [] }, por = CATEGORIAS.map(() => ({ x: [], y: [], f: [], t: [] }));
  MAPA.fila.forEach((f, j) => {
    if (sel[f]) { const p = por[cat[f]]; p.x.push(MAPA.x[j]); p.y.push(MAPA.y[j]); p.f.push(f); p.t.push(escapar(X.texto[posMuestra[f]].slice(0, 90))); }
    else { fuera.x.push(MAPA.x[j]); fuera.y.push(MAPA.y[j]); fuera.f.push(f); }
  });
  const trazas = [{ type: "scattergl", x: fuera.x, y: fuera.y, mode: "markers", name: "Fuera de la selección", marker: { size: 3, color: GRIS }, customdata: fuera.f, hoverinfo: "skip" }];
  CATEGORIAS.forEach((c, k) => trazas.push({ type: "scattergl", x: por[k].x, y: por[k].y, mode: "markers", name: c, customdata: por[k].f,
    marker: { size: 4, color: COLORES[c], opacity: 0.75 }, text: por[k].t, hovertemplate: "%{text}<extra>" + c + "</extra>" }));
  if (estado.tuit !== null) {
    const j = MAPA.fila.indexOf(estado.tuit);
    if (j >= 0) trazas.push({ type: "scatter", x: [MAPA.x[j]], y: [MAPA.y[j]], mode: "markers", showlegend: false, hoverinfo: "skip",
      marker: { size: 14, color: "rgba(0,0,0,0)", line: { color: "#000", width: 2 } } });
  }
  const layout = Object.assign({
    title: titulo(`Vista 6: Mapa de tuits (${fmt(MAPA.fila.length)} de muestra) · lazo para elegir, clic para leer`,
      "TF-IDF → TruncatedSVD → UMAP (distancia coseno): los tuits parecidos quedan cerca; los ejes no tienen unidades"),
    dragmode: "lasso", legend: { title: { text: "Categoría" }, itemsizing: "constant", font: { size: 10 } },
    margin: { l: 10, r: 10, t: 55, b: 10 }, uirevision: "mapa", xaxis: { visible: false }, yaxis: { visible: false },
  }, ESTILO);
  return [trazas, layout];
}

// ---------------------------------------------------------------- Vista 7: tabla de tuits
function marcarTexto(texto, marca) {
  if (!marca) return escapar(texto);
  const minus = texto.toLowerCase();
  let out = "", pos = 0, k;
  while ((k = minus.indexOf(marca, pos)) >= 0) {
    out += escapar(texto.slice(pos, k)) + "<b>" + escapar(texto.slice(k, k + marca.length)) + "</b>";
    pos = k + marca.length;
  }
  return out + escapar(texto.slice(pos));
}

function tablaTuits(sel, total) {
  let candidatos = [];
  for (let j = 0; j < NM; j++) if (sel[X.fila[j]]) candidatos.push(j);
  // Muestra fija de 40 (siempre la misma para la misma selección)
  if (candidatos.length > 40) {
    let semilla = 12345;
    const azar = () => (semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = candidatos.length - 1; i > 0; i--) { const r = Math.floor(azar() * (i + 1)); [candidatos[i], candidatos[r]] = [candidatos[r], candidatos[i]]; }
    candidatos = candidatos.slice(0, 40).sort((a, b) => a - b);
  }
  const elegido = estado.tuit !== null && posMuestra[estado.tuit] >= 0 ? [posMuestra[estado.tuit]] : [];
  const orden = elegido.concat(candidatos.filter(j => !elegido.includes(j)));
  const marca = buscar.trim().toLowerCase();
  let cab = `Vista 7: Tuits de la selección (${fmt(total)} tuits; se muestran hasta 40 de la muestra con texto, en orden de fecha)`;
  if (elegido.length) cab += ". La primera fila es el tuit elegido en el mapa.";
  if (!orden.length) cab = "Vista 7: No hay tuits de la muestra con texto en esta selección.";
  document.getElementById("cabecera-tabla").textContent = cab;
  document.getElementById("cuerpo-tabla").innerHTML = orden.map((j, r) => {
    const f = X.fila[j], c = CATEGORIAS[cat[f]];
    return `<tr class="${r === 0 && elegido.length ? "elegido" : ""}"><td>${X.hora[j]}</td><td>@${G.autores[autor[f]]}</td>` +
      `<td style="color:${COLORES[c]};font-weight:bold">${c}</td><td>${retuit[f] ? "Sí" : "No"}</td>` +
      `<td>${topico[f] >= 0 ? TOPICOS[topico[f]] : ""}</td><td>${signo(tono[f] / 100, 2)}</td><td class="texto">${marcarTexto(X.texto[j], marca)}</td></tr>`;
  }).join("");
}

// ---------------------------------------------------------------- Dibujar todo
let ocupado = false;
function dibujar() {
  actualizarMascaras();
  const sel = seleccion();
  let n = 0, rt = 0, suma = 0;
  const autores = new Set();
  for (let i = 0; i < N; i++) if (sel[i]) { n++; rt += retuit[i]; suma += tono[i] / 100; autores.add(autor[i]); }
  document.getElementById("filtros").innerHTML = describir();
  document.getElementById("kpi-tuits").textContent = `${fmt(n)} de ${fmt(N)}`;
  document.getElementById("kpi-cuentas").textContent = fmt(autores.size);
  document.getElementById("kpi-retuits").textContent = n ? `${dec(rt * 100 / n, 0)} %` : "—";
  document.getElementById("kpi-tono").textContent = n ? signo(suma / n, 3) : "—";
  ocupado = true;
  const vistas = [["grafo", figuraGrafo()], ["terminos", figuraTerminos(sel)], ["serie", figuraSerie()],
                  ["estrategia", figuraEstrategia()], ["rio", figuraRio()], ["mapa", figuraMapa()]];
  tablaTuits(sel, n);
  return Promise.all(vistas.map(([id, [trazas, layout]]) => Plotly.react(id, trazas, layout, CONFIG)))
    .then(() => { setTimeout(() => { ocupado = false; }, 50); });
}

// ---------------------------------------------------------------- Interacciones
function conectar() {
  const g = id => document.getElementById(id);
  g("grafo").on("plotly_click", ev => {
    const p = ev.points[0];
    if (!p || typeof p.customdata !== "string") return;
    estado.cuentas = (estado.cuentas.length === 1 && estado.cuentas[0] === p.customdata) ? [] : [p.customdata];
    dibujar();
  });
  g("grafo").on("plotly_selected", ev => {
    if (ocupado || !ev) return;
    const c = [...new Set(ev.points.map(p => p.customdata).filter(x => typeof x === "string"))].sort();
    if (!c.length) return;
    estado.cuentas = c; dibujar();
  });
  g("serie").on("plotly_selected", ev => {
    if (ocupado || !ev || !ev.range) return;
    const [a, b] = ev.range.x.map(v => String(v).slice(0, 10)).sort();
    // Semana del lunes anterior a «a» hasta la última semana que empieza antes de «b»
    let w0 = SEMANAS.findIndex(s => s > a); w0 = w0 < 0 ? SEMANAS.length - 1 : Math.max(0, w0 - 1);
    let w1 = SEMANAS.length - 1; while (w1 > 0 && SEMANAS[w1] > b) w1--;
    if (w1 < w0) return;
    estado.periodo = [w0, w1]; dibujar();
  });
  g("estrategia").on("plotly_click", ev => {
    const p = ev.points[0];
    if (!p) return;
    categorias = (categorias.size === 1 && categorias.has(p.x)) ? new Set(CATEGORIAS) : new Set([p.x]);
    pintarCasillas(); dibujar();
  });
  g("rio").on("plotly_click", ev => {
    const p = ev.points[0];
    if (!p || typeof p.customdata !== "number") return;
    estado.topico = estado.topico === p.customdata ? null : p.customdata; dibujar();
  });
  g("terminos").on("plotly_click", ev => {
    const p = ev.points[0];
    if (!p || !p.customdata) return;
    buscar = buscar === p.customdata ? "" : p.customdata;
    g("buscar").value = buscar; dibujar();
  });
  g("mapa").on("plotly_click", ev => {
    const p = ev.points[0];
    if (!p || typeof p.customdata !== "number" || p.curveNumber === 0) return;
    estado.tuit = estado.tuit === p.customdata ? null : p.customdata; dibujar();
  });
  g("mapa").on("plotly_selected", ev => {
    if (ocupado || !ev) return;
    const f = [...new Set(ev.points.filter(p => p.curveNumber > 0).map(p => p.customdata))];
    if (!f.length) return;
    estado.filas = f; dibujar();
  });
  g("buscar").addEventListener("keydown", e => { if (e.key === "Enter") { buscar = g("buscar").value; dibujar(); } });
  g("buscar").addEventListener("change", () => { if (buscar !== g("buscar").value) { buscar = g("buscar").value; dibujar(); } });
  g("limpiar").addEventListener("click", () => {
    estado = VACIO(); categorias = new Set(CATEGORIAS); buscar = ""; g("buscar").value = "";
    pintarCasillas(); dibujar();
  });
}

function pintarCasillas() {
  document.getElementById("categorias").innerHTML = CATEGORIAS.map((c, k) =>
    `<label><input type="checkbox" data-k="${k}" ${categorias.has(c) ? "checked" : ""}> <span style="color:${COLORES[c]}">●</span> ${c}</label>`).join("");
  document.querySelectorAll("#categorias input").forEach(el => el.addEventListener("change", () => {
    const c = CATEGORIAS[+el.dataset.k];
    if (el.checked) categorias.add(c); else categorias.delete(c);
    dibujar();
  }));
}

// ---------------------------------------------------------------- Inicio
document.getElementById("subtitulo").textContent =
  `${fmt(N)} tuits en inglés de 1.148 cuentas. Fuente: Linvill y Warren (Clemson University), FiveThirtyEight.`;
document.getElementById("cargando").style.display = "none";
document.getElementById("tablero").style.display = "block";
pintarCasillas();
dibujar().then(conectar);

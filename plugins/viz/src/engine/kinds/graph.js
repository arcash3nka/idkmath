// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД graph — графы и отношения (КиТГ). В конспекте:
//      ```viz
//      graph: a-b, b-c, c-a, c-d
//      ```
//  Рёбра: a-b — ребро · a>b (или a->b) — дуга · a<->b — две дуги · a-b:4 — вес / пропускная
//         способность · a-b-c-d — путь одной строкой · a>a — петля. Списком YAML — тоже можно.
//  graph: debruijn 2 3 — граф де Брюина (алфавит 0…1, слова длины 3)
//  graph: words + words: [abc, bcd, …] — граф по подстрокам (вершины — подстроки на 1 короче)
//  nodes  — вершины по порядку (и изолированные)     layout — auto | circle | tree | layers |
//  pos    — { a: [0, 0], b: [2, 1] } руками            hasse | flow | bipartite | force
//  root   — корень для дерева                        directed — true: «a-b» тоже дуга
//
//  algo (без algo — просто граф, панель-разбор выезжает по язычку справа):
//    bfs, dfs (from)       — обход: за итерацию один push или pop (как на паре)
//    topo                  — топологическая сортировка: извлекаем минимальный элемент
//    warshall              — транзитивное замыкание: граф + матрица, новые пары подсвечены
//    kosaraju              — КСС: DFS с временами выхода, затем DFS по Gᵀ
//    prufer                — код Прюфера дерева (метки 1…n);  prufer-decode + code: [..]
//    euler (from)          — эйлеров путь/цикл (Хирхольцер), для де Брюина — слово
//    maxflow (from, to)    — Форд — Фалкерсон: цепи в остаточной сети (BFS), мин. разрез
//    matching (left)       — наибольшее паросочетание: жадно + дополняющие цепи
//    color (order: degree) — жадная раскраска
//    dijkstra, prim (from), kruskal — взвешенные графы
//    bellman (from)        — Форд — Беллман: таблица по числу дуг в пути, метка «25F» = расстояние + откуда
//    floyd (cycles: true)  — Флойд: матрица расстояний; cycles — кратчайший цикл через каждую вершину (диагональ ∞)
//  steps — свои кадры: [{ text, nodes: "a b" | { a: orange }, edges: "a-b b-c" | { "a-b": teal } }]
//  Соседи перебираются по возрастанию меток — «наименьший первым», как в задачах.
// ══════════════════════════════════════════════════════════════════════════

// ══ разбор графа ═════════════════════════════════════════════════════════
const natural = (a, b) => String(a).localeCompare(String(b), "ru", { numeric: true });
const CONN = /(<->|->|<-|>|<|--|-)/;

function parseGraph(spec) {
	let src = spec.graph;
	const items = [];
	let gen = null;
	if (typeof src === "string" && /^\s*debruijn\b/i.test(src)) {
		const m = src.match(/debruijn\s*\(?\s*(\d+)\s*[, ]\s*(\d+)/i);
		if (!m) throw new Error("graph: debruijn <алфавит> <длина слова>, например «debruijn 2 3»");
		const a = Number(m[1]), k = Number(m[2]);
		if (a < 2 || a > 10 || k < 2 || a ** k > 256) throw new Error("graph: debruijn — алфавит 2…10, не больше 256 слов");
		const words = [];
		const rec = s => { if (s.length === k) { words.push(s); return; } for (let d = 0; d < a; d++) rec(s + d); };
		rec("");
		gen = { kind: "debruijn", words };
	} else if (typeof src === "string" && src.trim() === "words") {
		if (!Array.isArray(spec.words) || !spec.words.length) throw new Error("graph: words — нужен список words: [abc, bcd, …]");
		gen = { kind: "words", words: spec.words.map(String) };
	}
	const nodes = [], seen = new Set();
	const addNode = v => { v = String(v); if (!seen.has(v)) { seen.add(v); nodes.push(v); } return v; };
	for (const v of spec.nodes ?? []) addNode(v);
	const edges = [];
	let anyArrow = !!spec.directed;
	if (gen) {
		anyArrow = true;
		for (const w of gen.words) { const u = addNode(w.slice(0, -1)), v = addNode(w.slice(1)); edges.push({ u, v, dir: true, w: null, word: w }); }
	} else {
		if (src === null || src === undefined || src === "") src = [];
		const list = Array.isArray(src) ? src : String(src).split(/[,;\n]/);
		for (const raw of list) {
			const s = String(raw).trim();
			if (!s) continue;
			let body = s, w = null, lab = null;
			const mw = s.match(/^(.*?)\s*:\s*(\S+)\s*$/);
			if (mw) { body = mw[1]; if (/^-?[\d.]+$/.test(mw[2])) w = Number(mw[2]); else lab = mw[2]; }
			const parts = body.split(CONN).map(x => x.trim());
			if (parts.length === 1) { if (parts[0]) addNode(parts[0]); continue; }
			for (let k = 0; k + 2 < parts.length; k += 2) {
				const a = parts[k], op = parts[k + 1], b = parts[k + 2];
				if (!a || !b) throw new Error(`graph: не понял ребро «${s}»`);
				const u = addNode(a), v = addNode(b), ww = parts.length === 3 ? w : null, ll = parts.length === 3 ? lab : null;
				if (op === "-" || op === "--") edges.push({ u, v, dir: false, w: ww, lab: ll });
				else if (op === ">" || op === "->") { edges.push({ u, v, dir: true, w: ww, lab: ll }); anyArrow = true; }
				else if (op === "<" || op === "<-") { edges.push({ u: v, v: u, dir: true, w: ww, lab: ll }); anyArrow = true; }
				else { edges.push({ u, v, dir: true, w: ww }, { u: v, v: u, dir: true, w: ww }); anyArrow = true; }
			}
		}
	}
	// в ориентированном графе «a-b» — две дуги
	const E = [];
	for (const e of edges) {
		if (anyArrow && !e.dir) { E.push({ ...e, dir: true, pair: true }, { ...e, u: e.v, v: e.u, dir: true, pair: true }); }
		else E.push(e);
	}
	E.forEach((e, i) => { e.id = i; });
	const directed = anyArrow;
	const weighted = E.some(e => e.w !== null);
	const out = new Map(nodes.map(v => [v, []])), inn = new Map(nodes.map(v => [v, []]));
	for (const e of E) {
		out.get(e.u).push(e);
		inn.get(e.v).push(e);
		if (!directed && e.u !== e.v) out.get(e.v).push(e);
	}
	const G = { nodes, edges: E, directed, weighted, out, inn, gen };
	G.other = (e, v) => (e.u === v ? e.v : e.u);
	G.nb = v => [...new Set((out.get(v) ?? []).map(e => (directed ? e.v : G.other(e, v))))].sort(natural);
	G.edgeBetween = (a, b) => E.find(e => (e.u === a && e.v === b) || (!directed && e.u === b && e.v === a));
	return G;
}

// ══ анализ: свойства графа и отношения ════════════════════════════════════
function components(G, nodes = G.nodes, adj = v => G.nb(v)) {
	const comp = new Map(); let c = 0;
	for (const s of nodes) {
		if (comp.has(s)) continue;
		const st = [s]; comp.set(s, c);
		while (st.length) { const v = st.pop(); for (const u of adj(v)) if (!comp.has(u)) { comp.set(u, c); st.push(u); } }
		c++;
	}
	return { comp, count: c, groups: Array.from({ length: c }, (_, k) => nodes.filter(v => comp.get(v) === k)) };
}
const undirectedNb = G => v => [...new Set([...(G.out.get(v) ?? []).map(e => e.v), ...(G.inn.get(v) ?? []).map(e => e.u)])].filter(u => u !== v);
function scc(G) {   // Косарайю без шагов — для панели
	const used = new Set(), order = [];
	const dfs1 = s => { const st = [[s, 0]]; used.add(s); while (st.length) { const top = st[st.length - 1], nb = G.nb(top[0]); if (top[1] < nb.length) { const u = nb[top[1]++]; if (!used.has(u)) { used.add(u); st.push([u, 0]); } } else { order.push(top[0]); st.pop(); } } };
	for (const v of G.nodes) if (!used.has(v)) dfs1(v);
	const rin = v => [...new Set((G.inn.get(v) ?? []).map(e => e.u))].sort(natural);
	const comp = new Map(), groups = [];
	for (const s of order.reverse()) {
		if (comp.has(s)) continue;
		const g = [], st = [s]; comp.set(s, groups.length);
		while (st.length) { const v = st.pop(); g.push(v); for (const u of rin(v)) if (!comp.has(u)) { comp.set(u, groups.length); st.push(u); } }
		groups.push(g.sort(natural));
	}
	return groups;
}
function bipartite(G) {
	const col = new Map(), nb = undirectedNb(G);
	for (const s of G.nodes) {
		if (col.has(s)) continue;
		col.set(s, 0);
		const q = [s], par = new Map([[s, null]]);
		while (q.length) {
			const v = q.shift();
			for (const u of nb(v)) {
				if (!col.has(u)) { col.set(u, 1 - col.get(v)); par.set(u, v); q.push(u); }
				else if (col.get(u) === col.get(v)) {
					// нечётный цикл: пути до общего предка
					const path = x => { const p = []; while (x !== null) { p.push(x); x = par.get(x); } return p; };
					const a = path(v), b = path(u), lca = a.find(x => b.includes(x));
					const cyc = [...a.slice(0, a.indexOf(lca) + 1), ...b.slice(0, b.indexOf(lca)).reverse()];
					return { ok: false, cycle: cyc };
				}
			}
		}
	}
	return { ok: true, parts: [G.nodes.filter(v => col.get(v) === 0), G.nodes.filter(v => col.get(v) === 1)], col };
}
function relation(G) {
	const has = (a, b) => G.edges.some(e => e.u === a && e.v === b);
	const V = G.nodes, r = {};
	const noLoop = V.find(v => !has(v, v));
	r.refl = { ok: !noLoop, why: noLoop ? `нет петли у ${noLoop}` : "петли у всех" };
	const loop = V.find(v => has(v, v));
	r.irrefl = { ok: !loop, why: loop ? `петля у ${loop}` : "петель нет" };
	const ns = G.edges.find(e => !has(e.v, e.u));
	r.sym = { ok: !ns, why: ns ? `${ns.u}→${ns.v} есть, ${ns.v}→${ns.u} нет` : "у каждой дуги есть обратная" };
	const na = G.edges.find(e => e.u !== e.v && has(e.v, e.u));
	r.antisym = { ok: !na, why: na ? `${na.u}→${na.v} и ${na.v}→${na.u}` : "встречных дуг нет" };
	let nt = null;
	for (const e of G.edges) { for (const f of G.edges) if (f.u === e.v && !has(e.u, f.v)) { nt = [e.u, e.v, f.v]; break; } if (nt) break; }
	r.trans = { ok: !nt, why: nt ? `${nt[0]}→${nt[1]}→${nt[2]}, а ${nt[0]}→${nt[2]} нет` : "все пути длины 2 замкнуты" };
	return r;
}
function topoOrder(G) {
	const left = new Set(G.nodes), out = [];
	while (left.size) {
		const min = [...left].filter(v => !G.edges.some(e => e.v === v && e.u !== v && left.has(e.u))).sort(natural)[0];
		if (min === undefined) return null;
		out.push(min); left.delete(min);
	}
	return out;
}
function pruferCode(G) {
	if (G.directed || G.nodes.length < 3 || G.edges.length !== G.nodes.length - 1) return null;
	if (!G.nodes.every(v => /^\d+$/.test(v))) return null;
	if (components(G).count !== 1) return null;
	const deg = new Map(G.nodes.map(v => [v, G.nb(v).length])), alive = new Set(G.nodes), code = [];
	while (alive.size > 2) {
		const leaf = [...alive].filter(v => deg.get(v) === 1).sort(natural)[0];
		const u = G.nb(leaf).find(x => alive.has(x));
		code.push(u); alive.delete(leaf); deg.set(u, deg.get(u) - 1);
	}
	return code;
}
function eulerInfo(G) {
	const used = G.nodes.filter(v => (G.out.get(v)?.length ?? 0) + (G.inn.get(v)?.length ?? 0) > 0);
	if (!G.edges.length) return { kind: "none", why: "рёбер нет" };
	const conn = components(G, used, undirectedNb(G)).count === 1;
	if (!conn) return { kind: "none", why: "рёбра в разных компонентах" };
	if (!G.directed) {
		const odd = G.nodes.filter(v => G.out.get(v).reduce((s, e) => s + (e.u === e.v ? 2 : 1), 0) % 2);
		if (!odd.length) return { kind: "cycle", why: "все степени чётные" };
		if (odd.length === 2) return { kind: "path", why: `нечётные степени только у ${odd.join(" и ")}`, from: odd.sort(natural)[0], to: odd[1] };
		return { kind: "none", why: `нечётных вершин ${odd.length}: ${odd.slice(0, 6).join(", ")}` };
	}
	const bal = v => G.out.get(v).length - G.inn.get(v).length;
	const plus = G.nodes.filter(v => bal(v) === 1), minus = G.nodes.filter(v => bal(v) === -1), bad = G.nodes.filter(v => Math.abs(bal(v)) > 1);
	if (!bad.length && !plus.length && !minus.length) return { kind: "cycle", why: "у всех deg⁺ = deg⁻" };
	if (!bad.length && plus.length === 1 && minus.length === 1) return { kind: "path", why: `старт ${plus[0]} (deg⁺ − deg⁻ = 1), финиш ${minus[0]}`, from: plus[0], to: minus[0] };
	return { kind: "none", why: `несбалансированы: ${[...plus, ...minus, ...bad].slice(0, 6).join(", ")}` };
}

// ══ раскладка вершин ═════════════════════════════════════════════════════
function layoutOf(G, spec) {
	const n = G.nodes.length, P = new Map();
	if (!n) return { P, w: 1, h: 1 };
	let mode = spec.layout ?? "auto";
	const isTree = !G.directed && G.edges.length === n - 1 && components(G).count === 1;
	const algo = spec.algo;
	if (spec.pos) mode = "manual";
	else if (mode === "auto") {
		if (algo === "maxflow") mode = "flow";
		else if (algo === "matching") mode = "bipartite";
		else if (isTree || algo === "prufer-decode") mode = "tree";
		else if (G.directed && topoOrder(G) && !G.gen && n > 3) mode = "layers";
		else mode = n <= 10 ? "circle" : "force";
	}
	if (mode === "manual") {
		for (const v of G.nodes) { const p = spec.pos[v]; P.set(v, Array.isArray(p) ? [Number(p[0]), Number(p[1])] : null); }
		const miss = G.nodes.filter(v => !P.get(v));
		miss.forEach((v, k) => P.set(v, [k, -1.5]));
	} else if (mode === "circle") {
		G.nodes.forEach((v, k) => { const a = -Math.PI / 2 + 2 * Math.PI * k / n; P.set(v, [Math.cos(a), Math.sin(a)]); });
	} else if (mode === "tree") {
		const root = String(spec.root ?? (algo === "prufer-decode" ? G.nodes[0] : G.nodes[0]));
		const nb = undirectedNb(G), depth = new Map([[root, 0]]), kids = new Map(), order = [root];
		for (let k = 0; k < order.length; k++) { const v = order[k]; kids.set(v, []); for (const u of nb(v).sort(natural)) if (!depth.has(u)) { depth.set(u, depth.get(v) + 1); kids.get(v).push(u); order.push(u); } }
		let leaf = 0;
		const place = v => { const ch = kids.get(v) ?? []; if (!ch.length) { P.set(v, [leaf++, depth.get(v)]); return; } ch.forEach(place); P.set(v, [(P.get(ch[0])[0] + P.get(ch[ch.length - 1])[0]) / 2, depth.get(v)]); };
		place(root);
		G.nodes.filter(v => !P.has(v)).forEach(v => P.set(v, [leaf++, 0]));
	} else if (mode === "layers" || mode === "hasse" || mode === "flow") {
		const lvl = new Map();
		if (mode === "flow") {
			const s = String(spec.from ?? (G.nodes.includes("s") ? "s" : G.nodes[0])), t = String(spec.to ?? (G.nodes.includes("t") ? "t" : G.nodes[n - 1]));
			const nb = undirectedNb(G);
			lvl.set(s, 0); const q = [s];
			while (q.length) { const v = q.shift(); for (const u of nb(v)) if (!lvl.has(u) && u !== t) { lvl.set(u, lvl.get(v) + 1); q.push(u); } }
			let mx = 0; for (const [, l] of lvl) mx = Math.max(mx, l);
			lvl.set(t, mx + 1);
			G.nodes.filter(v => !lvl.has(v)).forEach(v => lvl.set(v, Math.max(1, mx)));
		} else {
			const arcs = G.edges.filter(e => e.u !== e.v);
			for (const v of G.nodes) lvl.set(v, 0);
			for (let it = 0; it < n; it++) for (const e of arcs) if (lvl.get(e.v) < lvl.get(e.u) + 1 && lvl.get(e.u) + 1 < n) lvl.set(e.v, lvl.get(e.u) + 1);
		}
		const layers = [];
		for (const v of G.nodes) (layers[lvl.get(v)] ??= []).push(v);
		const pos = new Map();
		layers.forEach((L, li) => L.forEach((v, k) => pos.set(v, k)));
		// один проход «барицентров»: вершина встаёт под своих соседей сверху
		for (let li = 1; li < layers.length; li++) {
			const L = layers[li] ?? [];
			const bc = v => { const ps = G.edges.filter(e => e.v === v && lvl.get(e.u) < li).map(e => pos.get(e.u)); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : pos.get(v); };
			L.sort((a, b) => bc(a) - bc(b) || natural(a, b)).forEach((v, k) => pos.set(v, k));
		}
		const W = Math.max(...layers.map(L => L?.length ?? 0));
		layers.forEach((L, li) => (L ?? []).forEach(v => {
			const k = pos.get(v), x = (k - ((L.length - 1) / 2)) + (W - 1) / 2;
			if (mode === "flow") P.set(v, [li, x]);
			else if (mode === "hasse") P.set(v, [x, layers.length - 1 - li]);
			else P.set(v, [x, li]);
		}));
	} else if (mode === "bipartite") {
		const L = spec.left ? spec.left.map(String) : (bipartite(G).parts?.[0] ?? G.nodes);
		const R = G.nodes.filter(v => !L.includes(v));
		L.forEach((v, k) => P.set(v, [0, k - (L.length - 1) / 2]));
		R.forEach((v, k) => P.set(v, [1.6, k - (R.length - 1) / 2]));
		const s = Math.max(L.length, R.length);
		for (const [v, p] of P) P.set(v, [p[0] * Math.max(2, s * 0.55), p[1]]);
	} else {   // force: пружины (Фрухтерман — Рейнгольд), старт с круга — детерминированно
		G.nodes.forEach((v, k) => { const a = 2 * Math.PI * k / n; P.set(v, [Math.cos(a), Math.sin(a)]); });
		const nb = undirectedNb(G), k0 = Math.sqrt(4 / n);
		for (let it = 0; it < 300; it++) {
			const t = 0.1 * (1 - it / 300), D = new Map(G.nodes.map(v => [v, [0, 0]]));
			for (const a of G.nodes) for (const b of G.nodes) if (a !== b) {
				const [ax, ay] = P.get(a), [bx, by] = P.get(b), dx = ax - bx, dy = ay - by, d = Math.hypot(dx, dy) || 0.01, f = k0 * k0 / d;
				D.get(a)[0] += dx / d * f; D.get(a)[1] += dy / d * f;
			}
			for (const a of G.nodes) for (const b of nb(a)) {
				const [ax, ay] = P.get(a), [bx, by] = P.get(b), dx = ax - bx, dy = ay - by, d = Math.hypot(dx, dy) || 0.01, f = d * d / k0;
				D.get(a)[0] -= dx / d * f; D.get(a)[1] -= dy / d * f;
			}
			for (const a of G.nodes) { const [dx, dy] = D.get(a), d = Math.hypot(dx, dy) || 1, p = P.get(a); P.set(a, [p[0] + dx / d * Math.min(d, t), p[1] + dy / d * Math.min(d, t)]); }
		}
	}
	const xs = [...P.values()].map(p => p[0]), ys = [...P.values()].map(p => p[1]);
	const x0 = Math.min(...xs), y0 = Math.min(...ys);
	for (const [v, p] of P) P.set(v, [p[0] - x0, p[1] - y0]);
	return { P, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0, mode };
}

// ══ шаги алгоритмов ══════════════════════════════════════════════════════
//  шаг: { text, n: {v: роль}, e: {id: роль}, lab: {id: подпись ребра}, sub: {v: подпись под вершиной},
//         rev: true (рисовать Gᵀ), mat: { cells, hl: {i,j: роль} }, extra, vars, stats }
const ROLE = { cur: "orange", done: "green", open: "sky", look: "amber", path: "amber", tree: "teal", new: "teal",
	back: "rose", cut: "red", sel: "pink", dim: null, hide: null };
const COMP = ["teal", "orange", "sky", "pink", "lime", "lavender", "amber", "coral", "mint", "purple"];
const chipList = (title, arr, c = "sky") => `<div class="gx"><span>${title}</span>${arr.length ? arr.map(v => `<b style="--lc:var(--arc-${c})">${v}</b>`).join("") : "<em>∅</em>"}</div>`;

function makeRec(G) {
	const steps = [];
	return { steps, snap: (text, o = {}) => steps.push({ text, n: {}, e: {}, ...o }) };
}
const edgeId = (G, a, b) => G.edgeBetween(a, b)?.id;

const ALG = {};

// ── обходы: как на паре — за итерацию одно действие, push или pop ──────────
function traverse(G, spec, kind) {
	const R = makeRec(G), s0 = String(spec.from ?? G.nodes[0]);
	if (!G.nodes.includes(s0)) throw new Error(`graph: нет вершины «${s0}» для from`);
	const L = [s0], C = [s0], tree = new Map(), lvl = new Map([[s0, 0]]);
	const nm = kind === "bfs" ? "Q" : "s";
	const state = (cur, look) => {
		const n = {}, e = {};
		for (const v of L) n[v] = "done";
		for (const v of C) n[v] = "open";
		if (cur) n[cur] = "cur";
		for (const [v, id] of tree) e[id] = "tree";
		if (look !== undefined) e[look] = "look";
		const sub = kind === "bfs" ? Object.fromEntries([...lvl].map(([v, d]) => [v, `d=${d}`])) : {};
		return { n, e, sub, extra: chipList("L", L, "green") + chipList(kind === "bfs" ? "Q (начало слева)" : "s (верх справа)", C, "sky") };
	};
	R.snap(`Кладём ${s0} в ${kind === "bfs" ? "очередь" : "стек"} и в L.`, state(s0));
	let guard = 0;
	while (C.length && guard++ < 4 * G.nodes.length + 10) {
		const V = kind === "bfs" ? C[0] : C[C.length - 1];
		const u = G.nb(V).find(x => !L.includes(x));
		if (u !== undefined) {
			C.push(u); L.push(u); const id = edgeId(G, V, u); tree.set(u, id); lvl.set(u, lvl.get(V) + 1);
			R.snap(`V = ${V}: сосед <b>${u}</b> не посещён → <code>push(${u})</code>, L += ${u}.`, state(V, id));
		} else {
			kind === "bfs" ? C.shift() : C.pop();
			R.snap(`V = ${V}: непосещённых соседей нет → <code>pop()</code>.`, state(C.length ? (kind === "bfs" ? C[0] : C[C.length - 1]) : null));
		}
	}
	const miss = G.nodes.filter(v => !L.includes(v));
	R.steps.at(-1).text += ` Обход закончен: L = ${L.join(", ")}.${miss.length ? ` Недостижимы из ${s0}: ${miss.join(", ")}.` : " Достижимы все вершины."}`;
	return R.steps;
}
ALG.bfs = (G, spec) => traverse(G, spec, "bfs");
ALG.dfs = (G, spec) => traverse(G, spec, "dfs");

// ── топологическая сортировка: L_i — минимальный элемент M_i ──────────────
ALG.topo = G => {
	const R = makeRec(G), left = new Set(G.nodes), L = [];
	const st = (cands, pick) => {
		const n = {}, e = {};
		for (const v of L) n[v] = "dim";
		for (const v of cands) n[v] = "open";
		if (pick) n[pick] = "cur";
		for (const ed of G.edges) if (!left.has(ed.u) || !left.has(ed.v)) e[ed.id] = "dim";
		return { n, e, extra: chipList("L", L, "green") };
	};
	R.snap("Исходное отношение. На каждом шаге берём минимальный элемент — в него не входит ни одна дуга из оставшихся (петли не считаем).", st([]));
	for (let i = 1; left.size; i++) {
		const cands = [...left].filter(v => !G.edges.some(e => e.v === v && e.u !== v && left.has(e.u))).sort(natural);
		if (!cands.length) { R.snap(`Минимальных элементов нет — в оставшейся части есть цикл: топологическая сортировка невозможна.`, st([])); return R.steps; }
		const pick = cands[0];
		R.snap(`i = ${i}: минимальные в M<sub>${i}</sub> — ${cands.join(", ")}. Берём <b>L<sub>${i}</sub> = ${pick}</b>${cands.length > 1 ? " (наименьший)" : ""}.`, st(cands, pick));
		left.delete(pick); L.push(pick);
	}
	R.snap(`Готово: линейный порядок ${L.join(" < ")}.`, st([]));
	return R.steps;
};

// ── Уоршелл: a_jk := a_jk ∨ (a_ji ∧ a_ik) ─────────────────────────────────
ALG.warshall = G => {
	const R = makeRec(G), V = G.nodes, n = V.length;
	const A = V.map(a => V.map(b => G.edges.some(e => e.u === a && e.v === b) ? 1 : 0));
	const added = [];
	const st = (i, fresh = []) => {
		const hl = {};
		if (i !== null) for (let k = 0; k < n; k++) { hl[`${i},${k}`] = "look"; hl[`${k},${i}`] = "look"; }
		for (const [j, k] of fresh) hl[`${j},${k}`] = "new";
		const n2 = i !== null ? { [V[i]]: "cur" } : {};
		return { n: n2, e: {}, mat: { cells: A.map(r => r.slice()), hl }, ghost: added.map(([j, k]) => ({ u: V[j], v: V[k], role: fresh.some(f => f[0] === j && f[1] === k) ? "new" : "tree" })) };
	};
	R.snap("Исходная матрица смежности A. Внешний цикл — промежуточная вершина i.", st(null));
	for (let i = 0; i < n; i++) {
		R.snap(`i = ${V[i]}: строка и столбец ${V[i]}. Где a<sub>j${V[i]}</sub> = 1 и a<sub>${V[i]}k</sub> = 1 — ставим a<sub>jk</sub> = 1.`, st(i));
		const fresh = [];
		for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (!A[j][k] && A[j][i] && A[i][k]) { A[j][k] = 1; fresh.push([j, k]); added.push([j, k]); }
		R.snap(fresh.length ? `Через ${V[i]} появились пары: ${fresh.map(([j, k]) => `(${V[j]}, ${V[k]})`).join(", ")}.` : `Через ${V[i]} новых пар нет.`, st(i, fresh));
	}
	R.snap(`Готово: матрица достижимости — транзитивное замыкание. Добавлено пар: ${added.length}.`, st(null));
	return R.steps;
};

// ── Косарайю ──────────────────────────────────────────────────────────────
ALG.kosaraju = G => {
	if (!G.directed) throw new Error("graph: kosaraju — для ориентированного графа (дуги a>b)");
	const R = makeRec(G), used = new Set(), tout = new Map(), tin = new Map();
	let time = 0;
	const sub = () => Object.fromEntries(G.nodes.filter(v => tin.has(v)).map(v => [v, `${tin.get(v)}/${tout.get(v) ?? "·"}`]));
	const st1 = (stack, cur) => { const n = {}; for (const v of used) n[v] = tout.has(v) ? "done" : "open"; if (cur) n[cur] = "cur"; return { n, e: {}, sub: sub(), extra: chipList("стек", stack, "sky") }; };
	R.snap("Шаг 1: DFS по исходному графу, у вершин пишем время входа/выхода.", st1([]));
	for (const s of G.nodes) {
		if (used.has(s)) continue;
		const stack = [s]; used.add(s); tin.set(s, ++time);
		R.snap(`Новый запуск DFS из ${s}: вход ${s} в момент ${time}.`, st1(stack, s));
		while (stack.length) {
			const V = stack[stack.length - 1], u = G.nb(V).find(x => !used.has(x));
			if (u !== undefined) { stack.push(u); used.add(u); tin.set(u, ++time); R.snap(`${V} → ${u}: вход в ${u} (${time}).`, st1(stack, u)); }
			else { stack.pop(); tout.set(V, ++time); R.snap(`Из ${V} идти некуда — выход из ${V} в момент ${time}.`, st1(stack, stack[stack.length - 1])); }
		}
	}
	const order = [...G.nodes].sort((a, b) => tout.get(b) - tout.get(a));
	const comp = new Map(), groups = [];
	const st2 = cur => { const n = {}; for (const [v, c] of comp) n[v] = `c${c}`; if (cur) n[cur] = "cur"; return { n, e: {}, rev: true, sub: sub(), extra: chipList("порядок (убыв. выход)", order, "amber") + groups.map((g, k) => chipList(`КСС ${k + 1}`, g, COMP[k % COMP.length])).join("") }; };
	R.snap(`Шаг 2: строим Gᵀ — разворачиваем все дуги. Запускаем DFS в порядке убывания времени выхода: ${order.join(", ")}.`, st2(null));
	for (const s of order) {
		if (comp.has(s)) continue;
		const c = groups.length, g = [s], stack = [s]; comp.set(s, c); groups.push(g);
		R.snap(`DFS по Gᵀ из ${s} (выход ${tout.get(s)}) — новая КСС ${c + 1}.`, st2(s));
		while (stack.length) {
			const V = stack.pop();
			for (const u of [...new Set(G.inn.get(V).map(e => e.u))].sort(natural)) if (!comp.has(u)) { comp.set(u, c); g.push(u); stack.push(u); R.snap(`В Gᵀ из ${V} достижима ${u} → в КСС ${c + 1}.`, st2(u)); }
		}
	}
	R.snap(`Готово: ${groups.length} КСС — ${groups.map(g => `{${g.sort(natural).join(", ")}}`).join(", ")}. Сжав каждую в точку, получим граф конденсации без циклов.`, { ...st2(null), rev: false });
	return R.steps;
};

// ── код Прюфера ───────────────────────────────────────────────────────────
ALG.prufer = G => {
	if (pruferCode(G) === null) throw new Error("graph: prufer — нужно дерево с вершинами 1…n (n ≥ 3)");
	const R = makeRec(G), deg = new Map(G.nodes.map(v => [v, G.nb(v).length])), alive = new Set(G.nodes), code = [], gone = [];
	const st = (leaf, u) => { const n = {}, e = {}; for (const v of gone) n[v] = "hide"; for (const ed of G.edges) if (!alive.has(ed.u) || !alive.has(ed.v)) e[ed.id] = "hide"; if (leaf) { n[leaf] = "cur"; n[u] = "look"; e[edgeId(G, leaf, u)] = "look"; } return { n, e, extra: chipList("код P", code, "amber") }; };
	R.snap("Дерево. Ищем наименьший лист (вершину степени 1).", st());
	while (alive.size > 2) {
		const leaves = [...alive].filter(v => deg.get(v) === 1).sort(natural), leaf = leaves[0], u = G.nb(leaf).find(x => alive.has(x));
		R.snap(`Листья: ${leaves.join(", ")}. Наименьший — <b>${leaf}</b>, его сосед ${u} → пишем ${u} в код.`, st(leaf, u));
		code.push(u); alive.delete(leaf); gone.push(leaf); deg.set(u, deg.get(u) - 1);
		R.snap(`Удаляем ${leaf} и ребро {${leaf}, ${u}}. P = (${code.join(", ")}).`, st());
	}
	R.snap(`Осталось ребро {${[...alive].join(", ")}} — стоп. Код Прюфера: <b>(${code.join(", ")})</b>, длина n − 2 = ${code.length}.`, st());
	return R.steps;
};
ALG["prufer-decode"] = (G, spec) => {
	const code = (spec.code ?? []).map(String), n = code.length + 2;
	const S = Array.from({ length: n }, (_, k) => String(k + 1)), R = makeRec(G), built = [];
	const st = (v, p) => { const n2 = {}, e = {}; for (const ed of G.edges) e[ed.id] = built.includes(ed.id) ? "tree" : "hide"; if (v) { n2[v] = "cur"; n2[p] = "look"; } return { n: n2, e, extra: chipList("S", S, "sky") + chipList("код", code.slice(built.length), "amber") }; };
	R.snap(`Код (${code.join(", ")}), вершины 1…${n}. На каждом шаге берём наименьшую вершину из S, которой нет в оставшемся коде.`, st());
	for (let i = 0; i < code.length; i++) {
		const rest = code.slice(i), v = S.filter(x => !rest.includes(x)).sort(natural)[0], p = code[i];
		const id = edgeId(G, v, p);
		R.snap(`p<sub>${i + 1}</sub> = ${p}. Наименьшая в S, которой нет в (${rest.join(", ")}), — <b>${v}</b> → ребро {${v}, ${p}}.`, st(v, p));
		built.push(id); S.splice(S.indexOf(v), 1);
		R.snap(`Убираем ${v} из S.`, st());
	}
	built.push(edgeId(G, S[0], S[1]));
	R.snap(`В S остались ${S.join(" и ")} — последнее ребро {${S.join(", ")}}. Дерево восстановлено.`, st());
	return R.steps;
};

// ── эйлеров путь (Хирхольцер), для де Брюина — слово ──────────────────────
ALG.euler = (G, spec) => {
	const info = eulerInfo(G), R = makeRec(G);
	if (info.kind === "none") { R.snap(`Эйлерова пути нет: ${info.why}.`, {}); return R.steps; }
	const start = String(spec.from ?? info.from ?? G.nodes.filter(v => G.out.get(v).length).sort(natural)[0]);
	const used = new Set(), stack = [start], circ = [], pathE = [];
	const word = vs => G.gen || vs.every(v => v.length === vs[0].length && v.length > 1) ? vs[0] + vs.slice(1).map(v => v.slice(-1)).join("") : null;
	const st = cur => { const n = { [cur]: "cur" }, e = {}; for (const id of used) e[id] = "done"; for (const id of pathE) e[id] = "tree"; return { n, e, extra: chipList("стек", stack, "sky") + chipList("ответ (с конца)", circ, "green") }; };
	R.snap(`Эйлеров ${info.kind === "cycle" ? "цикл" : "путь"} есть: ${info.why}. Старт — ${start}. Идём по неиспользованным рёбрам, выбирая наименьшее.`, st(start));
	let guard = 0;
	while (stack.length && guard++ < 4 * G.edges.length + 10) {
		const V = stack[stack.length - 1];
		const e = G.out.get(V).filter(x => !used.has(x.id)).sort((a, b) => natural(G.directed ? a.v : G.other(a, V), G.directed ? b.v : G.other(b, V)))[0];
		if (e) { used.add(e.id); const u = G.directed ? e.v : G.other(e, V); stack.push(u); R.snap(`${V} → ${u}${e.word ? ` (дуга ${e.word})` : ""}.`, st(u)); }
		else { circ.unshift(stack.pop()); R.snap(`Из ${V} неиспользованных рёбер нет — ${V} в ответ.`, st(stack[stack.length - 1] ?? V)); }
	}
	const w = word(circ);
	R.snap(`Готово: ${circ.join(" → ")}.${w ? ` Слово: <b>${w}</b>.` : ""}`, { ...st(circ[0]), extra: chipList("путь", circ, "green") + (w ? `<div class="gx"><span>слово</span><b style="--lc:var(--arc-amber)">${w}</b></div>` : "") });
	return R.steps;
};

// ── максимальный поток: Форд — Фалкерсон, цепи в остаточной сети (BFS) ─────
ALG.maxflow = (G, spec) => {
	if (!G.directed) throw new Error("graph: maxflow — нужна сеть с дугами a>b:пропускная способность");
	const s = String(spec.from ?? (G.nodes.includes("s") ? "s" : G.nodes[0])), t = String(spec.to ?? (G.nodes.includes("t") ? "t" : G.nodes.at(-1)));
	const R = makeRec(G), f = new Map(G.edges.map(e => [e.id, 0])), cap = e => e.w ?? 1;
	let F = 0;
	const lab = () => Object.fromEntries(G.edges.map(e => [e.id, `${f.get(e.id)}/${cap(e)}`]));
	const st = (path = [], extra = "") => { const e = {}; for (const ed of G.edges) if (f.get(ed.id) === cap(ed)) e[ed.id] = "cut"; else if (f.get(ed.id) > 0) e[ed.id] = "tree"; for (const [id] of path) e[id] = "path"; return { n: { [s]: "open", [t]: "open" }, e, lab: lab(), extra: `<div class="gx"><span>поток F</span><b style="--lc:var(--arc-green)">${F}</b></div>` + extra }; };
	R.snap(`Сеть: источник ${s}, сток ${t}. Начинаем с нулевого потока; на дугах — поток/пропускная способность.`, st());
	for (let it = 0; it < 50; it++) {
		// BFS в остаточной сети: прямые дуги с запасом, обратные — где есть поток
		const prev = new Map([[s, null]]), q = [s];
		while (q.length && !prev.has(t)) {
			const v = q.shift();
			const moves = [...G.out.get(v).filter(e => f.get(e.id) < cap(e)).map(e => [e.v, e, +1]), ...G.inn.get(v).filter(e => f.get(e.id) > 0).map(e => [e.u, e, -1])].sort((a, b) => natural(a[0], b[0]));
			for (const [u, e, d] of moves) if (!prev.has(u)) { prev.set(u, [v, e, d]); q.push(u); }
		}
		if (!prev.has(t)) {
			const S = [...prev.keys()], T = G.nodes.filter(v => !prev.has(v)), cut = G.edges.filter(e => prev.has(e.u) && !prev.has(e.v));
			const n = {}; for (const v of S) n[v] = "open"; for (const v of T) n[v] = "sel";
			const e = {}; for (const ed of cut) e[ed.id] = "cut";
			R.snap(`Сток ${t} недостижим в остаточной сети — поток максимален: <b>F = ${F}</b>. Минимальный разрез: S = {${S.join(", ")}}, T = {${T.join(", ")}}, дуги ${cut.map(x => `${x.u}→${x.v}`).join(", ")} — сумма ${cut.reduce((a, x) => a + cap(x), 0)}.`, { n, e, lab: lab(), extra: `<div class="gx"><span>F</span><b style="--lc:var(--arc-green)">${F}</b></div>` });
			return R.steps;
		}
		const path = []; let v = t;
		while (v !== s) { const [p, e, d] = prev.get(v); path.unshift([e.id, d, p, v, e]); v = p; }
		const delta = Math.min(...path.map(([id, d, , , e]) => d > 0 ? cap(e) - f.get(id) : f.get(id)));
		const desc = path.map(([, d, a, b]) => d > 0 ? `${a}→${b}` : `${a}⇢${b} (обратная)`).join(", ");
		R.snap(`Цепь ${s} ⇝ ${t}: ${desc}. Запас по цепи Δ = ${delta}.`, st(path));
		for (const [id, d] of path) f.set(id, f.get(id) + d * delta);
		F += delta;
		R.snap(`Пускаем Δ = ${delta}: на прямых дугах поток +${delta}${path.some(p => p[1] < 0) ? `, на обратных −${delta}` : ""}. F = ${F}.`, st());
	}
	return R.steps;
};

// ── наибольшее паросочетание: жадно, затем дополняющие цепи ───────────────
ALG.matching = (G, spec) => {
	const bp = bipartite(G);
	if (!bp.ok && !spec.left) throw new Error("graph: matching — граф не двудольный (есть нечётный цикл)");
	const X = spec.left ? spec.left.map(String) : bp.parts[0], Y = G.nodes.filter(v => !X.includes(v));
	const nb = undirectedNb(G), mate = new Map(), R = makeRec(G);
	const mEdges = () => [...mate].filter(([a]) => X.includes(a)).map(([a, b]) => edgeId(G, a, b));
	const st = (path = []) => { const n = {}, e = {}; for (const v of G.nodes) if (mate.has(v)) n[v] = "done"; for (const id of mEdges()) e[id] = "tree"; for (const id of path) e[id] = "path"; return { n, e, extra: `<div class="gx"><span>|M|</span><b style="--lc:var(--arc-teal)">${mEdges().length}</b></div>` }; };
	R.snap(`Доли: X = {${X.join(", ")}}, Y = {${Y.join(", ")}}. Сначала жадно: каждой вершине X — первого свободного соседа.`, st());
	for (const x of X) { const y = nb(x).sort(natural).find(u => !mate.has(u)); if (y !== undefined) { mate.set(x, y); mate.set(y, x); R.snap(`${x} — ${y}.`, st()); } }
	R.snap(`Жадное паросочетание: ${mEdges().length} рёбер. Ищем дополняющую цепь: из свободной вершины X по ненасыщенным рёбрам в Y, назад — по насыщенным.`, st());
	for (let it = 0; it < X.length; it++) {
		let found = null;
		for (const x0 of X.filter(x => !mate.has(x))) {
			const prev = new Map([[x0, null]]), q = [x0];
			while (q.length && !found) {
				const x = q.shift();
				for (const y of nb(x).sort(natural)) {
					if (prev.has(y) || mate.get(x) === y) continue;
					prev.set(y, x);
					if (!mate.has(y)) { found = y; break; }
					const x2 = mate.get(y); if (!prev.has(x2)) { prev.set(x2, y); q.push(x2); }
				}
			}
			if (found) {
				const chain = [found]; let v = found; while (prev.get(v) !== null) { v = prev.get(v); chain.unshift(v); }
				const ids = chain.slice(1).map((v2, k) => edgeId(G, chain[k], v2));
				R.snap(`Дополняющая цепь ${chain.join(" — ")}: концы свободны, рёбра чередуются. Меняем насыщенные ↔ ненасыщенные.`, st(ids));
				for (let k = 0; k + 1 < chain.length; k += 2) { mate.set(chain[k], chain[k + 1]); mate.set(chain[k + 1], chain[k]); }
				R.snap(`Паросочетание выросло до ${mEdges().length}.`, st());
				break;
			}
		}
		if (!found) break;
	}
	R.snap(`Дополняющих цепей нет — по теореме Бержа паросочетание наибольшее: <b>|M| = ${mEdges().length}</b>.`, st());
	return R.steps;
};

// ── жадная раскраска ──────────────────────────────────────────────────────
ALG.color = (G, spec) => {
	const nb = undirectedNb(G), R = makeRec(G), col = new Map();
	const order = spec.order === "degree" ? [...G.nodes].sort((a, b) => nb(b).length - nb(a).length || natural(a, b)) : Array.isArray(spec.order) ? spec.order.map(String) : G.nodes;
	const st = cur => { const n = {}; for (const [v, c] of col) n[v] = `c${c}`; if (cur && !col.has(cur)) n[cur] = "cur"; return { n, e: {}, sub: Object.fromEntries([...col].map(([v, c]) => [v, `цвет ${c + 1}`])) }; };
	R.snap(`Красим по порядку ${order.join(", ")}${spec.order === "degree" ? " (по убыванию степени)" : ""}: каждой вершине — наименьший цвет, которого нет у соседей.`, st());
	for (const v of order) {
		const busy = new Set(nb(v).filter(u => col.has(u)).map(u => col.get(u)));
		let c = 0; while (busy.has(c)) c++;
		R.snap(`${v}: у соседей цвета {${[...busy].map(x => x + 1).sort((a, b) => a - b).join(", ") || "—"}} → цвет <b>${c + 1}</b>.`, st(v));
		col.set(v, c);
	}
	const k = new Set(col.values()).size;
	R.snap(`Готово: ${k} цвет${k === 1 ? "" : k < 5 ? "а" : "ов"}, значит χ(G) ≤ ${k}. Жадный способ не всегда даёт минимум — зависит от порядка.`, st());
	return R.steps;
};

// ── взвешенные: Дейкстра, Прим, Краскал ───────────────────────────────────
const W = e => e.w ?? 1;
ALG.dijkstra = (G, spec) => {
	const s = String(spec.from ?? G.nodes[0]), dist = new Map(G.nodes.map(v => [v, Infinity])), prev = new Map(), done = new Set(), R = makeRec(G);
	if (G.edges.some(e => W(e) < 0)) throw new Error("graph: dijkstra — веса должны быть неотрицательными");
	dist.set(s, 0);
	const sub = () => Object.fromEntries(G.nodes.map(v => [v, dist.get(v) === Infinity ? "∞" : String(dist.get(v))]));
	const st = (cur, look = [], upd = []) => { const n = {}, e = {}; for (const v of done) n[v] = "done"; for (const v of upd) n[v] = "open"; if (cur) n[cur] = "cur"; for (const [v, id] of prev) e[id] = "tree"; for (const id of look) e[id] = "look"; return { n, e, sub: sub() }; };
	R.snap(`d(${s}) = 0, остальные ∞. Берём непосещённую вершину с наименьшим d и ослабляем рёбра из неё.`, st(s));
	while (done.size < G.nodes.length) {
		const v = G.nodes.filter(x => !done.has(x)).sort((a, b) => dist.get(a) - dist.get(b) || natural(a, b))[0];
		if (dist.get(v) === Infinity) { R.snap(`Остальные вершины недостижимы из ${s}.`, st()); break; }
		const look = [], upd = [], txt = [];
		for (const e of G.out.get(v)) {
			const u = G.directed ? e.v : G.other(e, v);
			if (done.has(u)) continue;
			look.push(e.id);
			const nd = dist.get(v) + W(e);
			if (nd < dist.get(u)) { txt.push(`d(${u}) = ${dist.get(u) === Infinity ? "∞" : dist.get(u)} → ${nd}`); dist.set(u, nd); prev.set(u, e.id); upd.push(u); }
		}
		done.add(v);
		R.snap(`Наименьшее d у <b>${v}</b> (${dist.get(v)}) — фиксируем. ${txt.length ? `Ослабляем: ${txt.join(", ")}.` : "Улучшений нет."}`, st(v, look, upd));
	}
	R.snap(`Готово: кратчайшие расстояния от ${s} — под вершинами, бирюзовые рёбра — дерево кратчайших путей.`, st());
	return R.steps;
};
// ── Форд — Беллман: строка r — кратчайшие пути не длиннее r дуг; считаем только по строке r − 1 ──
ALG.bellman = (G, spec) => {
	const s = String(spec.from ?? G.nodes[0]), V = G.nodes, R = makeRec(G);
	if (!V.includes(s)) throw new Error(`graph: нет вершины «${s}» для from`);
	const arcs = G.edges.flatMap(e => G.directed ? [[e.u, e.v, e]] : [[e.u, e.v, e], [e.v, e.u, e]]);
	let d = new Map(V.map(v => [v, v === s ? 0 : Infinity]));
	const from = new Map(), rows = [];
	const lab = v => d.get(v) === Infinity ? "∞" : `${d.get(v)}${from.has(v) ? from.get(v)[0] : ""}`;
	const st = (fresh = [], look = []) => {
		const r = rows.length - 1, hl = {}, n = {}, e = {};
		for (const v of fresh) { hl[`${r},${V.indexOf(v)}`] = "new"; n[v] = "open"; }
		n[s] = "cur";
		for (const [, id] of from.values()) e[id] = "tree";
		for (const id of look) e[id] = "path";
		return { n, e, sub: Object.fromEntries(V.map(v => [v, lab(v)])), mat: { cells: rows.map(x => x.slice()), hl, cols: V, rows: rows.map((_, k) => String(k)), cw: 40, title: "r — число дуг в пути" } };
	};
	rows.push(V.map(lab));
	R.snap(`Строка 0: d(${s}) = 0, остальные ∞.`, st());
	for (let k = 1; k <= V.length; k++) {
		const nd = new Map(d), nf = new Map(), txt = [];
		for (const v of V) for (const [a, b, e] of arcs) if (b === v && d.get(a) + W(e) < nd.get(v)) { nd.set(v, d.get(a) + W(e)); nf.set(v, [a, e.id, W(e)]); }
		const fresh = [...nf.keys()];
		for (const v of fresh) { const [a, , w] = nf.get(v); txt.push(`${v}: ${d.get(a)} ${w < 0 ? "−" : "+"} ${Math.abs(w)} = <b>${nd.get(v)}</b> через ${a}`); }
		if (k === V.length && fresh.length) { R.snap(`Строка ${k} всё ещё меняется (${fresh.join(", ")}) — есть достижимый цикл отрицательного веса, кратчайших путей нет.`, st()); return R.steps; }
		d = nd;
		for (const [v, x] of nf) from.set(v, x);
		rows.push(V.map(lab));
		if (!fresh.length) { R.snap(`Строка ${k} не изменилась — останавливаемся. Расстояния от ${s}: ${V.map(v => `${v} = ${d.get(v) === Infinity ? "∞" : d.get(v)}`).join(", ")}.`, st()); return R.steps; }
		R.snap(`Строка ${k}: ${txt.join("; ")}.`, st(fresh, fresh.map(v => nf.get(v)[1])));
	}
	return R.steps;
};

// ── Флойд: a_ij := min(a_ij, a_ik + a_kj) ─────────────────────────────────
ALG.floyd = (G, spec) => {
	const V = G.nodes, n = V.length, R = makeRec(G), cyc = !!spec.cycles;
	const A = V.map((a, i) => V.map((b, j) => i === j && !cyc ? 0 : Infinity));
	for (const e of G.edges) { const i = V.indexOf(e.u), j = V.indexOf(e.v); if (i !== j || cyc) { A[i][j] = Math.min(A[i][j], W(e)); if (!G.directed) A[j][i] = Math.min(A[j][i], W(e)); } }
	const sh = x => x === Infinity ? "∞" : x;
	const st = (k, fresh = []) => {
		const hl = {};
		if (k !== null) for (let i = 0; i < n; i++) { hl[`${k},${i}`] = "look"; hl[`${i},${k}`] = "look"; }
		for (const [i, j] of fresh) hl[`${i},${j}`] = "new";
		return { n: k !== null ? { [V[k]]: "cur" } : {}, e: {}, mat: { cells: A.map(r => r.map(sh)), hl, cw: 34, title: k === null ? "матрица расстояний" : `после шага ${V[k]}` } };
	};
	R.snap(`Матрица весов: на диагонали ${cyc ? "∞ (ищем циклы)" : "0"}, нет дуги — ∞.`, st(null));
	for (let k = 0; k < n; k++) {
		const B = A.map(r => r.slice()), fresh = [], txt = [];
		for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (B[i][k] + B[k][j] < A[i][j]) { A[i][j] = B[i][k] + B[k][j]; fresh.push([i, j]); txt.push(`${V[i]}${V[j]}: ${sh(B[i][k])} + ${sh(B[k][j])} = <b>${A[i][j]}</b>`); }
		R.snap(`Через ${V[k]}: строка и столбец ${V[k]} подсвечены. ${fresh.length ? txt.join("; ") + "." : "Улучшений нет."}`, st(k, fresh));
	}
	const neg = V.filter((_, i) => A[i][i] < 0);
	R.snap(neg.length ? `На диагонали отрицательное число (${neg.join(", ")}) — есть цикл отрицательного веса.` : cyc ? `На диагонали — длины кратчайших циклов: ${V.map((v, i) => `${v} — ${sh(A[i][i])}`).join(", ")}.` : "Готово: в клетке (i, j) — длина кратчайшего пути из i в j.", st(null));
	return R.steps;
};
ALG.prim = (G, spec) => {
	if (G.directed) throw new Error("graph: prim — для неориентированного графа");
	const s = String(spec.from ?? G.nodes[0]), inT = new Set([s]), T = [], R = makeRec(G);
	let sum = 0;
	const st = (cand = [], pick) => { const n = {}, e = {}; for (const v of inT) n[v] = "done"; for (const id of T) e[id] = "tree"; for (const id of cand) e[id] = "look"; if (pick !== undefined) e[pick] = "path"; return { n, e, extra: `<div class="gx"><span>вес</span><b style="--lc:var(--arc-teal)">${sum}</b></div>` }; };
	R.snap(`Дерево начинается с ${s}. На каждом шаге — самое лёгкое ребро из дерева наружу.`, st());
	while (inT.size < G.nodes.length) {
		const cand = G.edges.filter(e => inT.has(e.u) !== inT.has(e.v));
		if (!cand.length) { R.snap("Граф несвязный — остовного дерева нет, получился остов компоненты.", st()); break; }
		const best = [...cand].sort((a, b) => W(a) - W(b) || natural(a.u + a.v, b.u + b.v))[0];
		R.snap(`Кандидаты: ${cand.map(e => `${e.u}-${e.v}:${W(e)}`).join(", ")}. Лёгкое — <b>${best.u}-${best.v}</b> (${W(best)}).`, st(cand.map(e => e.id), best.id));
		T.push(best.id); sum += W(best); inT.add(inT.has(best.u) ? best.v : best.u);
	}
	R.snap(`Готово: минимальное остовное дерево, вес ${sum}.`, st());
	return R.steps;
};
ALG.kruskal = G => {
	if (G.directed) throw new Error("graph: kruskal — для неориентированного графа");
	const par = new Map(G.nodes.map(v => [v, v])), find = v => par.get(v) === v ? v : (par.set(v, find(par.get(v))), par.get(v));
	const order = [...G.edges].filter(e => e.u !== e.v).sort((a, b) => W(a) - W(b) || natural(a.u + a.v, b.u + b.v)), T = [], skip = [], R = makeRec(G);
	let sum = 0;
	const st = cur => { const n = {}, e = {}; const comp = new Map(); let c = 0; for (const v of G.nodes) { const r = find(v); if (!comp.has(r)) comp.set(r, c++); } for (const v of G.nodes) if (T.some(id => G.edges[id].u === v || G.edges[id].v === v)) n[v] = `c${comp.get(find(v))}`; for (const id of T) e[id] = "tree"; for (const id of skip) e[id] = "dim"; if (cur !== undefined) e[cur] = e[cur] === "dim" ? "back" : "path"; return { n, e, extra: `<div class="gx"><span>вес</span><b style="--lc:var(--arc-teal)">${sum}</b></div>` }; };
	R.snap(`Рёбра по возрастанию веса: ${order.map(e => `${e.u}-${e.v}:${W(e)}`).join(", ")}. Берём ребро, если оно не замыкает цикл.`, st());
	for (const e of order) {
		if (T.length === G.nodes.length - 1) break;
		const a = find(e.u), b = find(e.v);
		if (a !== b) { par.set(a, b); T.push(e.id); sum += W(e); R.snap(`${e.u}-${e.v} (${W(e)}): концы в разных деревьях → берём.`, st(e.id)); }
		else { skip.push(e.id); R.snap(`${e.u}-${e.v} (${W(e)}): замкнёт цикл → пропускаем.`, st(e.id)); }
	}
	R.snap(`Готово: минимальное остовное дерево, вес ${sum}.`, st());
	return R.steps;
};

// ── свои кадры: steps: [{ text, nodes, edges, sub }]; статичная подсветка: mark: { nodes, edges }, sub ──
function marks(G, s, where) {
	const parseMap = (x, isEdge) => {
		if (!x) return {};
		if (typeof x === "string") return Object.fromEntries(x.split(/[\s,]+/).filter(Boolean).map(k => [k, isEdge ? "path" : "cur"]));
		return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v ?? "cur"]));
	};
	const n = parseMap(s?.nodes, false), em = parseMap(s?.edges, true), e = {};
	for (const [key, r] of Object.entries(em)) {
		const p = key.split(CONN).map(x => x.trim());
		const id = p.length === 3 ? edgeId(G, p[0], p[2]) : undefined;
		if (id === undefined) throw new Error(`graph: ${where}: нет ребра «${key}»`);
		e[id] = r;
	}
	for (const v of Object.keys(n)) if (!G.nodes.includes(v)) throw new Error(`graph: ${where}: нет вершины «${v}»`);
	return { n, e };
}
function customSteps(G, spec) {
	return spec.steps.map((s, k) => ({ text: String(s.text ?? ""), ...marks(G, s, `шаг ${k + 1}`), sub: s.sub ? Object.fromEntries(Object.entries(s.sub).map(([a, b]) => [a, String(b)])) : undefined }));
}
// ══ связь с движком ══════════════════════════════════════════════════════
const NAMES = {
	bfs: ["🌊", "Обход в ширину (BFS)"], dfs: ["⬇️", "Обход в глубину (DFS)"], topo: ["📶", "Топологическая сортировка"],
	warshall: ["🔁", "Алгоритм Уоршелла · транзитивное замыкание"], kosaraju: ["🧩", "Алгоритм Косарайю · КСС"],
	prufer: ["🔢", "Код Прюфера"], "prufer-decode": ["🌳", "Декодирование кода Прюфера"], euler: ["✏️", "Эйлеров путь"],
	maxflow: ["🚰", "Максимальный поток · Форд — Фалкерсон"], matching: ["💞", "Наибольшее паросочетание"],
	color: ["🎨", "Жадная раскраска"], dijkstra: ["📍", "Алгоритм Дейкстры"], bellman: ["📋", "Алгоритм Форда — Беллмана"], floyd: ["🧮", "Алгоритм Флойда"], prim: ["🌲", "Алгоритм Прима"], kruskal: ["🌲", "Алгоритм Краскала"],
};
const LEGEND = {
	bfs: [["orange", "V — начало очереди"], ["sky", "в очереди"], ["green", "отработана"], ["teal", "ребро обхода"]],
	dfs: [["orange", "V — верх стека"], ["sky", "в стеке"], ["green", "отработана"], ["teal", "ребро обхода"]],
	topo: [["sky", "минимальные"], ["orange", "берём"]],
	warshall: [["amber", "строка и столбец i"], ["teal", "новая пара"]],
	kosaraju: [["orange", "текущая"], ["sky", "в стеке"], ["green", "вышли"]],
	prufer: [["orange", "наименьший лист"], ["amber", "его сосед"]], "prufer-decode": [["orange", "v"], ["amber", "pᵢ"], ["teal", "ребро дерева"]],
	euler: [["orange", "где стоим"], ["green", "пройдено"]],
	maxflow: [["amber", "цепь"], ["teal", "есть поток"], ["red", "насыщена / разрез"], ["sky", "S"], ["pink", "T"]],
	matching: [["teal", "в паросочетании"], ["amber", "дополняющая цепь"]],
	color: [["orange", "красим"]], dijkstra: [["orange", "фиксируем"], ["sky", "улучшили d"], ["green", "готово"], ["teal", "дерево путей"]],
	bellman: [["orange", "источник"], ["sky", "улучшили"], ["amber", "по какой дуге"], ["teal", "откуда пришли"]], floyd: [["orange", "промежуточная k"], ["amber", "строка и столбец k"], ["teal", "улучшили"]],
	prim: [["amber", "кандидаты"], ["pink", "берём"], ["teal", "в дереве"]], kruskal: [["pink", "берём"], ["rose", "цикл — мимо"], ["teal", "в дереве"]],
};
const getG = spec => {
	if (spec.algo === "prufer-decode") {   // дерево строим по коду, рёбра проявляются по шагам
		const code = (spec.code ?? []).map(String), n = code.length + 2, S = Array.from({ length: n }, (_, k) => String(k + 1)), E = [];
		for (let i = 0; i < code.length; i++) { const v = S.filter(x => !code.slice(i).includes(x)).sort(natural)[0]; E.push(`${v}-${code[i]}`); S.splice(S.indexOf(v), 1); }
		E.push(`${S[0]}-${S[1]}`);
		return parseGraph({ ...spec, graph: E, nodes: Array.from({ length: n }, (_, k) => String(k + 1)) });
	}
	return parseGraph(spec);
};

function steps(spec) {
	const G = getG(spec);
	if (!G.nodes.length) throw new Error("graph: пустой граф — напиши рёбра: graph: a-b, b-c");
	const L = layoutOf(G, spec);
	if (spec.next === "clockwise") {   // сосед «сверху и дальше по часовой»: угол от направления вверх
		const ang = (v, u) => { const [x, y] = L.P.get(v), [a, b] = L.P.get(u); return ((Math.atan2(a - x, -(b - y)) * 180 / Math.PI) + 360) % 360; };
		const base = G.nb;
		G.nb = v => base(v).sort((a, b) => ang(v, a) - ang(v, b));
	}
	let out;
	if (Array.isArray(spec.steps)) out = customSteps(G, spec);
	else if (spec.algo) {
		const f = ALG[spec.algo];
		if (!f) throw new Error(`graph: неизвестный algo «${spec.algo}». Есть: ${Object.keys(ALG).join(", ")}`);
		out = f(G, spec);
	} else out = [{ text: "", ...marks(G, spec.mark, "mark"), sub: spec.sub ? Object.fromEntries(Object.entries(spec.sub).map(([a, b]) => [String(a), String(b)])) : undefined }];
	out.G = G;
	out.L = L;
	return out;
}
const isStatic = spec => !spec.algo && !Array.isArray(spec.steps);
const title = spec => {
	if (spec.algo && NAMES[spec.algo]) return { icon: NAMES[spec.algo][0], name: NAMES[spec.algo][1] };
	try { const G = getG(spec); return { icon: "🕸️", name: `${G.gen ? "Граф де Брюина" : G.directed ? "Орграф" : "Граф"} · ${G.nodes.length} верш., ${G.edges.length} ${G.directed ? "дуг" : "рёбер"}` }; }
	catch { return { icon: "🕸️", name: "Граф" }; }
};
const legend = spec => LEGEND[spec.algo] ?? [];
const info = st => ({ extra: st.extra ?? "", vars: st.vars ?? [] });

// ══ сцена ════════════════════════════════════════════════════════════════
const C = c => `var(--arc-${c})`;
const colorOf = r => r && r.startsWith("c") && /^c\d+$/.test(r) ? COMP[Number(r.slice(1)) % COMP.length] : ROLE[r] !== undefined ? ROLE[r] : r;
function stage(el, spec, stepsArr) {
	const G = stepsArr.G, L = stepsArr.L;
	const hasMat = stepsArr.some(s => s.mat);
	const dots = spec.names === false;   // безымянные вершины — точки
	const R0 = dots ? 7 : Math.max(...G.nodes.map(v => v.length)) > 2 ? 16 : 18;
	const nodeW = v => !dots && v.length > 2 ? 14 + v.length * 8.5 : R0 * 2;
	// диаграмма Хассе: без петель и транзитивных дуг, без стрелок (меньшие — внизу)
	const hasse = spec.layout === "hasse";
	const hasseHide = new Set(hasse ? G.edges.filter(e => e.u === e.v || G.edges.some(f => f.u === e.u && f.v !== e.u && f.v !== e.v && G.edges.some(g => g.u === f.v && g.v === e.v))).map(e => e.id) : []);
	// масштаб: ширина под граф ~ 560 (или 460 рядом с матрицей)
	// таблица рядом: у Уоршелла и Флойда n × n, у Форда — Беллмана строк столько, сколько шагов; широкая — под графом
	const mats = stepsArr.filter(s => s.mat).map(s => s.mat), mCols = mats[0]?.cols ?? G.nodes, mRows = Math.max(0, ...mats.map(m => m.cells.length)), cw = mats[0]?.cw ?? 30;
	const below = hasMat && mCols.length > 8;
	const GW = hasMat && !below ? 440 : 600, pad = 46;
	const sx = L.w ? Math.min((GW - 2 * pad) / L.w, 120) : 0, sy = L.h ? Math.min(sx || 120, 110) : 0;
	const gw = L.w * sx + 2 * pad, gh = Math.max(L.h * sy + 2 * pad, 140);
	const ox = (GW - gw) / 2 + pad;
	const XY = v => { const p = L.P.get(v); return [ox + p[0] * sx, pad + p[1] * sy]; };
	const cell = 30, mx = below ? 30 : GW + 30, matW = hasMat ? (mCols.length + 1) * cw + 20 : 0, matH = hasMat ? (mRows + 1) * cell + 40 : 0;
	const Wt = below ? Math.max(GW, matW + 40) : GW + (hasMat ? matW + 30 : 0), Ht = (below ? gh + matH : Math.max(gh, matH)) + 10;
	const center = [ox + L.w * sx / 2, pad + L.h * sy / 2];
	const showLab = spec.labels !== false;

	function edgePath(e, rev, bendIdx) {
		let a = rev ? e.v : e.u, b = rev ? e.u : e.v;
		const [x1, y1] = XY(a), [x2, y2] = XY(b);
		if (a === b) {   // петля — наружу от центра графа
			let dx = x1 - center[0], dy = y1 - center[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
			if (d < 1) { dx = 0; dy = -1; }
			const r = 14, cx = x1 + dx * (R0 + r - 4), cy = y1 + dy * (R0 + r - 4), px = -dy, py = dx;
			const sA = [x1 + (dx * 0.6 + px * 0.8) * R0, y1 + (dy * 0.6 + py * 0.8) * R0], sB = [x1 + (dx * 0.6 - px * 0.8) * R0, y1 + (dy * 0.6 - py * 0.8) * R0];
			return { d: `M${sA[0]},${sA[1]} C${cx + px * r * 1.6 + dx * r},${cy + py * r * 1.6 + dy * r} ${cx - px * r * 1.6 + dx * r},${cy - py * r * 1.6 + dy * r} ${sB[0]},${sB[1]}`, end: sB, dir: [-(dx * 0.6 - px * 0.8), -(dy * 0.6 - py * 0.8)], mid: [cx + dx * r, cy + dy * r] };
		}
		const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
		const bend = bendIdx * 20;
		const ra = nodeW(a) / 2 > R0 ? Math.min(nodeW(a) / 2, R0 + 6) : R0, rb = nodeW(b) / 2 > R0 ? Math.min(nodeW(b) / 2, R0 + 6) : R0;
		if (!bend) {
			const s = [x1 + ux * ra, y1 + uy * ra], t = [x2 - ux * (rb + 2), y2 - uy * (rb + 2)];
			return { d: `M${s[0]},${s[1]} L${t[0]},${t[1]}`, end: t, dir: [ux, uy], mid: [(x1 + x2) / 2, (y1 + y2) / 2] };
		}
		const mxp = (x1 + x2) / 2 - uy * bend, myp = (y1 + y2) / 2 + ux * bend;
		const s = [x1 + ux * ra - uy * bend * 0.25, y1 + uy * ra + ux * bend * 0.25];
		const tdx = x2 - mxp, tdy = y2 - myp, tl = Math.hypot(tdx, tdy) || 1, t = [x2 - tdx / tl * (rb + 2), y2 - tdy / tl * (rb + 2)];
		return { d: `M${s[0]},${s[1]} Q${mxp},${myp} ${t[0]},${t[1]}`, end: t, dir: [tdx / tl, tdy / tl], mid: [(x1 + x2) / 2 - uy * bend / 2, (y1 + y2) / 2 + ux * bend / 2] };
	}
	const arrow = (end, dir, col) => { const [x, y] = end, [ux, uy] = dir, bx = x - ux * 10, by = y - uy * 10; return `<polygon points="${x},${y} ${bx - uy * 4.6},${by + ux * 4.6} ${bx + uy * 4.6},${by - ux * 4.6}" style="fill:${col}"/>`; };

	// изгибы: встречные дуги и кратные рёбра расходятся дугами
	const bendOf = new Map();
	const pairKey = e => [e.u, e.v].sort(natural).join("|");
	const groups = new Map();
	for (const e of G.edges) if (e.u !== e.v) (groups.get(pairKey(e)) ?? groups.set(pairKey(e), []).get(pairKey(e))).push(e);
	for (const [, g] of groups) {
		if (g.length === 1) { bendOf.set(g[0].id, 0); continue; }
		if (G.directed && g.every(e => e.pair)) { g.forEach(e => bendOf.set(e.id, 0.0001)); continue; }   // «a-b» в орграфе — одна линия с двумя стрелками
		g.forEach((e, k) => { const sgn = e.u === g[0].u ? 1 : -1; bendOf.set(e.id, (k % 2 ? -1 : 1) * Math.ceil((k + 1) / 2) * sgn * (G.directed ? 1 : 1)); });
		if (g.length === 2 && g[0].u !== g[1].u) { bendOf.set(g[0].id, 1); bendOf.set(g[1].id, 1); }
	}

	function draw(st) {
		let s = "";
		const rev = !!st.rev, drawnPair = new Set();
		const edgeSvg = (e, role, labText) => {
			const hide = role === "hide" || hasseHide.has(e.id), dim = role === "dim";
			if (hide) return "";
			const col = role && colorOf(role) ? C(colorOf(role)) : "color-mix(in srgb, var(--arc-text) 34%, transparent)";
			const b = bendOf.get(e.id) ?? 0;
			let pth, both = false;
			if (b === 0.0001) {   // пара a-b в орграфе: одна линия, стрелки на обоих концах
				const k = pairKey(e); if (drawnPair.has(k)) return ""; drawnPair.add(k); both = true;
				pth = edgePath(e, rev, 0);
			} else pth = edgePath(e, rev, Math.round(b));
			const wdt = role && !dim ? 3 : 2;
			const glow = role && !dim && colorOf(role) && colorOf(role) !== "green" ? `;filter:drop-shadow(0 0 6px color-mix(in srgb, ${col} 55%, transparent))` : "";
			let o = `<path d="${pth.d}" style="fill:none;stroke:${col};stroke-width:${wdt};stroke-linecap:round;${dim ? "opacity:.25;" : ""}${role === "back" ? "stroke-dasharray:6 5;" : ""}${glow}"/>`;
			if (G.directed && !hasse) {
				o += arrow(pth.end, pth.dir, col);
				if (both) { const p2 = edgePath({ ...e, u: e.v, v: e.u }, rev, 0); o += arrow(p2.end, p2.dir, col); }
			}
			const t = labText ?? (e.lab && showLab ? e.lab : e.w !== null && e.w !== undefined && showLab ? String(e.w) : e.word && spec.wordLabels ? e.word : null);
			if (t !== null && t !== undefined && !dim) {
				const [mxx, myy] = pth.mid, tw = String(t).length * 7 + 12;
				o += `<rect x="${mxx - tw / 2}" y="${myy - 10}" width="${tw}" height="19" rx="9.5" style="fill:var(--arc-bg-2);stroke:${role && colorOf(role) ? col : "color-mix(in srgb, var(--arc-text) 20%, transparent)"};stroke-width:1"/><text class="gw" x="${mxx}" y="${myy + 4}" text-anchor="middle" style="fill:${role && colorOf(role) ? col : "var(--arc-text)"}">${t}</text>`;
			}
			return o;
		};
		for (const e of G.edges) s += edgeSvg(e, st.e?.[e.id], st.lab?.[e.id]);
		for (const gh of st.ghost ?? []) {   // новые дуги (замыкание): пунктир
			if (G.edges.some(e => e.u === gh.u && e.v === gh.v)) continue;
			const pth = edgePath({ u: gh.u, v: gh.v, id: -1 }, false, G.edges.some(e => e.u === gh.v && e.v === gh.u) ? 1 : 0), col = C(colorOf(gh.role));
			s += `<path d="${pth.d}" style="fill:none;stroke:${col};stroke-width:2;stroke-dasharray:6 5;opacity:.9"/>` + arrow(pth.end, pth.dir, col);
		}
		for (const v of G.nodes) {
			const role = st.n?.[v], [x, y] = XY(v), c = role && colorOf(role) ? C(colorOf(role)) : null;
			if (role === "hide") { s += `<circle cx="${x}" cy="${y}" r="${R0}" style="fill:none;stroke:color-mix(in srgb, var(--arc-text) 14%, transparent);stroke-dasharray:3 4"/>`; continue; }
			const fill = c ? `color-mix(in srgb, ${c} ${role === "cur" ? 45 : 28}%, var(--arc-bg-2))` : "color-mix(in srgb, var(--arc-text) 8%, var(--arc-bg-2))";
			const stroke = c ?? "color-mix(in srgb, var(--arc-text) 38%, transparent)";
			const glow = c && role !== "done" && !/^c\d+$/.test(role ?? "") ? `;filter:drop-shadow(0 0 8px color-mix(in srgb, ${c} 55%, transparent))` : "";
			const w = nodeW(v), op = role === "dim" ? "opacity:.3;" : "";
			s += w > R0 * 2 ? `<rect x="${x - w / 2}" y="${y - R0}" width="${w}" height="${R0 * 2}" rx="${R0}" style="${op}fill:${fill};stroke:${stroke};stroke-width:2${glow}"/>`
				: `<circle cx="${x}" cy="${y}" r="${R0}" style="${op}fill:${fill};stroke:${stroke};stroke-width:2${glow}"/>`;
			if (!dots) s += `<text class="gn" x="${x}" y="${y + 4.5}" text-anchor="middle" style="${op}">${v}</text>`;
			if (st.sub?.[v] !== undefined) s += `<text class="gs" x="${x}" y="${y + R0 + 15}" text-anchor="middle" style="fill:${c ?? "var(--arc-text-dim)"}">${st.sub[v]}</text>`;
		}
		if (st.mat) {   // матрица рядом: заголовки — вершины, подсветка строк/столбцов и новых единиц
			const { cells, hl } = st.mat, rows = st.mat.rows ?? G.nodes, y0 = below ? gh + 24 : Math.max(20, (Ht - (mRows + 1) * cell) / 2);
			s += `<text class="gs" x="${mx}" y="${y0 - 6}" style="fill:var(--arc-text-dim)">${st.mat.title ?? "матрица A"}</text>`;
			mCols.forEach((v, k) => { s += `<text class="gm h" x="${mx + (k + 1.5) * cw}" y="${y0 + cell * 0.68}" text-anchor="middle">${v}</text>`; });
			cells.forEach((row, j) => {
				s += `<text class="gm h" x="${mx + cw * 0.5}" y="${y0 + (j + 1.68) * cell}" text-anchor="middle">${rows[j]}</text>`;
				row.forEach((val, k) => {
					const r = hl[`${j},${k}`], c = r ? C(colorOf(r)) : null, x = mx + (k + 1) * cw, y = y0 + (j + 1) * cell;
					const dimmed = st.mat.cw ? val === "∞" : !val;
					s += `<rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${cell - 2}" rx="5" style="fill:${c ? `color-mix(in srgb, ${c} ${r === "new" ? 40 : 16}%, var(--arc-bg-2))` : "color-mix(in srgb, var(--arc-text) 5%, var(--arc-bg-2))"};stroke:${r === "new" ? c : "transparent"}"/>`;
					s += `<text class="gm" x="${x + cw / 2}" y="${y + cell * 0.68}" text-anchor="middle" style="fill:${!dimmed ? (r === "new" ? c : "var(--arc-text)") : "color-mix(in srgb, var(--arc-text) 30%, transparent)"}">${val}</text>`;
				});
			});
		}
		el.innerHTML = `<svg class="av-graph" viewBox="0 0 ${Wt} ${Ht}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
	}
	return { draw };
}

// ══ панель-разбор: свойства графа (static — за язычком, у плеера — «📊») ══
function side(body, spec, stepsArr) {
	const G = stepsArr.G, V = G.nodes;
	const row = (k, v, ok) => `<div class="pf-row"><span>${k}</span><em class="w"${ok === true ? ' style="color:var(--arc-green)"' : ok === false ? ' style="color:var(--arc-rose)"' : ""}>${v}</em></div>`;
	const card = (title, rows, c = "sky") => `<div class="pf" style="--lc:var(--arc-${c})"><div class="pf-h"><i></i><b>${title}</b></div>${rows}</div>`;
	let h = "";
	// степени
	const degRows = G.directed
		? V.map(v => `${v}: ${G.out.get(v).length}/${G.inn.get(v).length}`).join(" · ")
		: V.map(v => `${v}: ${G.out.get(v).reduce((s, e) => s + (e.u === e.v ? 2 : 1), 0)}`).join(" · ");
	h += card(`${G.directed ? "Орграф" : "Граф"}: ${V.length} верш., ${G.edges.length} ${G.directed ? "дуг" : "рёбер"}`,
		row(G.directed ? "deg⁺/deg⁻" : "степени", degRows), "sky");
	// связность
	const weak = components(G, V, undirectedNb(G));
	let cr = row("компоненты", weak.count === 1 ? "связный" : `${weak.count}: ${weak.groups.map(g => `{${g.join(", ")}}`).join(" ")}`, weak.count === 1);
	if (G.directed) { const S = scc(G); cr += row("КСС", S.length === 1 ? "сильно связный" : `${S.length}: ${S.map(g => `{${g.join(", ")}}`).join(" ")}`, S.length === 1); }
	h += card("Связность", cr, "teal");
	// отношение
	if (G.directed) {
		const r = relation(G), yn = x => x.ok ? "да" : "нет";
		h += card("Как отношение", [["рефлексивно", r.refl], ["антирефлексивно", r.irrefl], ["симметрично", r.sym], ["антисимметрично", r.antisym], ["транзитивно", r.trans]]
			.map(([k, x]) => row(k, `${yn(x)} — ${x.why}`, x.ok)).join("")
			+ (r.refl.ok && r.sym.ok && r.trans.ok ? row("итог", "отношение эквивалентности", true) : r.refl.ok && r.antisym.ok && r.trans.ok ? row("итог", "нестрогий порядок", true) : r.irrefl.ok && r.trans.ok ? row("итог", "строгий порядок", true) : ""), "lavender");
		const t = topoOrder(G);
		h += card("Циклы", row("ацикличен (петли не в счёт)", t ? `да — топ. порядок: ${t.join(" < ")}` : "нет — есть цикл", !!t), "amber");
	}
	// эйлеровость, двудольность, дерево
	const eu = eulerInfo(G);
	let sr = row("эйлеров", eu.kind === "cycle" ? `цикл — ${eu.why}` : eu.kind === "path" ? `путь — ${eu.why}` : `нет — ${eu.why}`, eu.kind !== "none");
	const bp = bipartite(G);
	sr += row("двудольный", bp.ok ? `да — X = {${bp.parts[0].join(", ")}}, Y = {${bp.parts[1].join(", ")}}` : `нет — нечётный цикл ${bp.cycle.join("–")}`, bp.ok);
	if (!G.directed) {
		const isTree = G.edges.length === V.length - 1 && weak.count === 1;
		sr += row("дерево", isTree ? "да (связный, рёбер n − 1)" : `нет — ${weak.count > 1 ? "несвязный" : `рёбер ${G.edges.length}, а n − 1 = ${V.length - 1}`}`, isTree);
		const pc = pruferCode(G);
		if (pc) sr += row("код Прюфера", `(${pc.join(", ")})`, true);
	}
	h += card("Структура", sr, "pink");
	if (!G.directed && weak.count === 1 && V.length > 1 && V.length <= 60) {
		// эксцентриситеты BFS-ом от каждой вершины
		const nb = undirectedNb(G), ecc = new Map();
		let far = null;
		for (const s of V) { const d = new Map([[s, 0]]), q = [s]; while (q.length) { const v = q.shift(); for (const u of nb(v)) if (!d.has(u)) { d.set(u, d.get(v) + 1); q.push(u); } } const m = Math.max(...d.values()); ecc.set(s, m); if (!far || m > far[2]) far = [s, [...d].find(([, x]) => x === m)[0], m]; }
		const r = Math.min(...ecc.values()), dmax = Math.max(...ecc.values());
		h += card("Расстояния", row("ε(v)", V.map(v => `${v}: ${ecc.get(v)}`).join(" · ")) + row("диаметр", `${dmax} (${far[0]} — ${far[1]})`) + row("радиус", String(r)) + row("центр", `{${V.filter(v => ecc.get(v) === r).join(", ")}}`), "amber");
	}
	if (!G.directed && V.length >= 2) {
		// мосты и точки сочленения (Тарьян: tin / low)
		const nb = undirectedNb(G), tin = new Map(), low = new Map(), cut = new Set(), bridges = [];
		let tm = 0;
		const dfs = (v, p) => {
			tin.set(v, tm); low.set(v, tm); tm++; let kids = 0;
			for (const u of nb(v)) {
				if (u === p) continue;
				if (tin.has(u)) low.set(v, Math.min(low.get(v), tin.get(u)));
				else { dfs(u, v); kids++; low.set(v, Math.min(low.get(v), low.get(u))); if (low.get(u) > tin.get(v)) bridges.push(`${v}–${u}`); if (p !== null && low.get(u) >= tin.get(v)) cut.add(v); }
			}
			if (p === null && kids > 1) cut.add(v);
		};
		for (const v of V) if (!tin.has(v)) dfs(v, null);
		h += card("2-связность", row("мосты", bridges.length ? bridges.join(", ") : "нет", !bridges.length) + row("точки сочл.", cut.size ? [...cut].sort(natural).join(", ") : "нет", !cut.size)
			+ (weak.count === 1 && V.length >= 3 ? row("итог", !cut.size ? "вершинно 2-связный" : !bridges.length ? "рёберно 2-связный, но не вершинно" : "не 2-связный", !cut.size) : ""), "coral");
	}
	// матрица смежности
	if (V.length <= 12) {
		const A = V.map(a => V.map(b => G.edges.filter(e => (e.u === a && e.v === b) || (!G.directed && e.u === b && e.v === a)).length));
		h += `<div class="pf"><div class="pf-h"><i style="--lc:var(--arc-gray)"></i><b>Матрица смежности</b></div><table class="gmx"><tr><th></th>${V.map(v => `<th>${v}</th>`).join("")}</tr>${V.map((a, j) => `<tr><th>${a}</th>${A[j].map(x => `<td class="${x ? "on" : ""}">${x}</td>`).join("")}</tr>`).join("")}</table></div>`;
	}
	body.innerHTML = h;
	return {};
}
function more(el, spec, stepsArr) {
	let done = false;
	const render = () => { if (!done && el.closest("details")?.open) { done = true; side(el, spec, stepsArr); } };
	el.closest("details")?.addEventListener("toggle", render);
	return { title: "Свойства графа", step() { render(); } };
}

module.exports = { title, steps, stage, info, legend, isStatic, side, more, parseGraph, layoutOf, ALG };

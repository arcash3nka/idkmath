// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД tree — перенос tree-viz.js в новый плеер.
//  В конспекте: ```viz ⏎ tree: bfs ⏎ ```  или  tree: find, keys: [8, 3, 10], key: 7
//  tree:  find  — поиск в BST           { algo: "find", keys: [8, 3, 10, ...], key: 7 }
//         bfs   — обход в ширину, очередь
//         pre / in / post — рекурсивный обход в глубину, видно стек вызовов
//         stack — итеративный прямой обход со стеком
//         inorder — итеративный симметричный обход со стеком
//  Без keys — пример из ЛЕК06 (дерево 1…10); для find — BST 8, 3, 10, 1, 6, 14, 4, 7, 13.
//  🎲 — случайное дерево (для find — случайный BST и ключ). Шаги повторяют код ЛЕК06.
//  Меняющиеся деревья (см. makeDyn ниже) — keys: с чего начать, key: ключ или список:
//         insert / remove         — BST: вставка, удаление (лист, один сын, два сына)
//         rotate                  — повороты L, R, RL, LR на схеме с T1…T4  { rot: RL }
//         avl-insert / avl-remove — АВЛ (ЛЕК08): высоты, bf и повороты на обратном ходе
//         rb-insert / rb-remove   — красно-чёрное (ЛЕК09): fixInsert, fixDelete по случаям
//  Шаги и рисунок кадра — те же, что в tree-viz.js (повторяют код лекций).
// ══════════════════════════════════════════════════════════════════════════

function make(input) {
	const algo = input?.algo ?? "bfs";
	const ALGO = {
		find:    { name: "Поиск в двоичном дереве поиска", ico: "🔎" },
		bfs:     { name: "Обход в ширину (BFS) · очередь", ico: "🌊" },
		pre:     { name: "Прямой обход (рекурсия)", ico: "⬇️" },
		in:      { name: "Симметричный обход (рекурсия)", ico: "↔️" },
		post:    { name: "Обратный обход (рекурсия)", ico: "⬆️" },
		stack:   { name: "Прямой обход · явный стек", ico: "📚" },
		inorder: { name: "Симметричный обход · явный стек", ico: "📚" },
	};
	const C = c => `var(--arc-${c})`;
	// новый стиль: мягкая заливка, свечение активных, скругления — как столбики sort
	const BG = `color-mix(in srgb, ${C("text")} 8%, ${C("bg-2")})`;
	const LINE = `color-mix(in srgb, ${C("text")} 26%, transparent)`;
	const GLOW = c => c && c !== "green" ? `;filter:drop-shadow(0 0 7px color-mix(in srgb, ${C(c)} 50%, transparent))` : "";
	const LEGEND = {
		find:    [["orange", "текущий узел"], ["amber", "пройденный путь"], ["green", "нашли"], ["red", "nullptr — нет"]],
		bfs:     [["orange", "извлекли"], ["sky", "в очереди"], ["green", "обработан"]],
		pre:     [["orange", "текущий вызов"], ["lavender", "в стеке вызовов"], ["green", "обработан"]],
		in:      [["orange", "текущий вызов"], ["lavender", "в стеке вызовов"], ["green", "обработан"]],
		post:    [["orange", "текущий вызов"], ["lavender", "в стеке вызовов"], ["green", "обработан"]],
		stack:   [["orange", "извлекли"], ["sky", "в стеке"], ["green", "обработан"]],
		inorder: [["orange", "current"], ["sky", "в стеке"], ["green", "обработан"]],
	};

	// ── деревья: узел → [левый, правый] ───────────────────────────────────────
	const EXAMPLE = { root: 1, t: { 1: [2, 3], 2: [4, 5], 3: [6, 7], 4: [8, null], 5: [9, 10], 6: [null, null], 7: [null, null], 8: [null, null], 9: [null, null], 10: [null, null] } };
	function bst(keys) {
		const t = {};
		let root = null;
		for (const k of keys) {
			if (k in t) continue;
			t[k] = [null, null];
			if (root === null) { root = k; continue; }
			let v = root;
			for (;;) {
				const side = k < v ? 0 : 1;
				if (t[v][side] === null) { t[v][side] = k; break; }
				v = t[v][side];
			}
		}
		return { root, t };
	}
	function randomTree() {
		const n = 7 + Math.floor(Math.random() * 6), t = { 1: [null, null] };
		for (let v = 2; v <= n; v++) {
			for (;;) {
				const p = 1 + Math.floor(Math.random() * (v - 1)), side = Math.random() < 0.5 ? 0 : 1;
				if (t[p][side] === null) { t[p][side] = v; t[v] = [null, null]; break; }
			}
		}
		return { root: 1, t };
	}
	const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
	function gen() {
		if (algo === "find") {
			const keys = shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, 9);
			return { tree: bst(keys), key: Math.random() < 0.7 ? keys[Math.floor(Math.random() * 9)] : 31 + Math.floor(Math.random() * 5) };
		}
		return { tree: randomTree() };
	}
	function first() {
		if (algo === "find") return { tree: bst(input?.keys ?? [8, 3, 10, 1, 6, 14, 4, 7, 13]), key: input?.key ?? 7 };
		return { tree: input?.keys ? bst(input.keys) : EXAMPLE };
	}

	// ── шаги ──────────────────────────────────────────────────────────────────
	const RUN = {
		find({ tree: { root, t }, key }) {
			const S = [], path = [];
			let v = root, cmp = 0;
			S.push({ text: `Ищем ${key}. Начинаем с корня ${root}.`, cur: root, path: [], cmp });
			while (v !== null) {
				cmp++;
				if (key === v) { S.push({ text: `${key} = ${v} — нашли за ${cmp} сравн.`, found: v, path: [...path], cmp }); return S; }
				const side = key < v ? 0 : 1, nxt = t[v][side];
				S.push({ text: `${key} ${side ? ">" : "<"} ${v} → идём ${side ? "вправо" : "влево"}${nxt === null ? ", а там nullptr" : `, в узел ${nxt}`}`, cur: v, path: [...path], cmp });
				if (nxt !== null) path.push([v, nxt]);
				if (nxt === null) { S.push({ text: `Дошли до nullptr — ключа ${key} в дереве нет (find вернул false).`, miss: v, missSide: side, path: [...path], cmp }); return S; }
				v = nxt;
				S.push({ text: `Переходим в ${v}.`, cur: v, path: [...path], cmp });
			}
			return S;
		},
		bfs({ tree: { root, t } }) {
			const S = [], q = [root], done = [];
			S.push({ text: `Кладём корень ${root} в очередь.`, box: [...q], boxName: "очередь", done: [], out: [] });
			while (q.length) {
				const el = q.shift();
				done.push(el);
				const kids = t[el].filter(x => x !== null);
				S.push({ text: `Извлекаем ${el} из начала очереди и обрабатываем.`, cur: el, box: [...q], boxName: "очередь", done: [...done], out: [...done] });
				if (kids.length) {
					q.push(...kids);
					S.push({ text: `Дети ${el} — ${kids.join(", ")} — встают в конец очереди.`, cur: el, box: [...q], boxName: "очередь", done: [...done], out: [...done] });
				}
			}
			S.push({ text: "Очередь пуста — обход окончен: узлы шли по уровням.", box: [], boxName: "очередь", done: [...done], out: [...done] });
			return S;
		},
		rec({ tree: { root, t } }, order) {
			const S = [], calls = [], done = [];
			const where = { pre: "до вызовов", in: "между вызовами", post: "после вызовов" }[order];
			S.push({ text: `traverse(${root}): process стоит ${where}.`, calls: [], done: [], out: [] });
			const visit = v => {
				calls.push(v);
				S.push({ text: `вызов traverse(${v})`, cur: v, calls: [...calls], done: [...done], out: [...done] });
				const proc = () => { done.push(v); S.push({ text: `process(${v})`, cur: v, calls: [...calls], done: [...done], out: [...done] }); };
				const [l, r] = t[v];
				if (order === "pre") proc();
				if (l !== null) visit(l); else S.push({ text: `у ${v} левого ребёнка нет — traverse(nullptr) сразу возвращается`, cur: v, calls: [...calls], done: [...done], out: [...done] });
				if (order === "in") proc();
				if (r !== null) visit(r); else S.push({ text: `у ${v} правого ребёнка нет — traverse(nullptr) сразу возвращается`, cur: v, calls: [...calls], done: [...done], out: [...done] });
				if (order === "post") proc();
				calls.pop();
				S.push({ text: `traverse(${v}) завершён, возврат${calls.length ? ` в traverse(${calls[calls.length - 1]})` : ""}`, cur: calls[calls.length - 1] ?? null, calls: [...calls], done: [...done], out: [...done] });
			};
			visit(root);
			S.push({ text: "Обход окончен.", calls: [], done: [...done], out: [...done] });
			return S;
		},
		pre(o) { return RUN.rec(o, "pre"); },
		in(o) { return RUN.rec(o, "in"); },
		post(o) { return RUN.rec(o, "post"); },
		stack({ tree: { root, t } }) {
			const S = [], s = [root], done = [];
			S.push({ text: `Кладём корень ${root} в стек.`, box: [...s], boxName: "стек", top: true, done: [], out: [] });
			while (s.length) {
				const el = s.pop();
				done.push(el);
				S.push({ text: `Снимаем ${el} с вершины стека и обрабатываем.`, cur: el, box: [...s], boxName: "стек", top: true, done: [...done], out: [...done] });
				const [l, r] = t[el], put = [r, l].filter(x => x !== null);
				if (put.length) {
					s.push(...put);
					S.push({ text: `Кладём ${r !== null ? `правого ${r}` : ""}${r !== null && l !== null ? ", потом " : ""}${l !== null ? `левого ${l}` : ""} — левый окажется сверху.`, cur: el, box: [...s], boxName: "стек", top: true, done: [...done], out: [...done] });
				}
			}
			S.push({ text: "Стек пуст — обход окончен (порядок как у рекурсивного прямого).", box: [], boxName: "стек", top: true, done: [...done], out: [...done] });
			return S;
		},
		inorder({ tree: { root, t } }) {
			const S = [], s = [], done = [];
			let cur = root;
			S.push({ text: `current = ${root}, стек пуст.`, cur, box: [], boxName: "стек", top: true, done: [], out: [] });
			while (s.length || cur !== null) {
				if (cur !== null) {
					s.push(cur);
					const nx = t[cur][0];
					S.push({ text: `current = ${cur} ≠ nullptr: кладём в стек и идём влево${nx === null ? " — там nullptr" : ` в ${nx}`}.`, cur, box: [...s], boxName: "стек", top: true, done: [...done], out: [...done] });
					cur = nx;
				} else {
					cur = s.pop();
					done.push(cur);
					const nx = t[cur][1];
					S.push({ text: `current = nullptr: снимаем ${cur}, обрабатываем и идём вправо${nx === null ? " — там nullptr" : ` в ${nx}`}.`, cur, box: [...s], boxName: "стек", top: true, done: [...done], out: [...done] });
					cur = nx;
				}
			}
			S.push({ text: "Стек пуст и current = nullptr — обход окончен.", box: [], boxName: "стек", top: true, done: [...done], out: [...done] });
			return S;
		},
	};

	// ── отрисовка ─────────────────────────────────────────────────────────────
	function layout({ root, t }) {
		const pos = {};
		let k = 0, depth = 0;
		const go = (v, d) => { if (v === null) return; go(t[v][0], d + 1); pos[v] = [k++, d]; depth = Math.max(depth, d); go(t[v][1], d + 1); };
		go(root, 0);
		return { pos, n: k, depth };
	}
	function draw(step, tree, L) {
		const W = 600, dy = 62, top = 26, r = 18;
		const dx = Math.min(54, (W - 60) / Math.max(L.n - 1, 1)), ox = (W - dx * (L.n - 1)) / 2;
		const P = v => [ox + L.pos[v][0] * dx, top + L.pos[v][1] * dy];
		const treeH = top + L.depth * dy + r + 14;
		const done = new Set(step.done ?? []), inBox = new Set(step.box ?? []), calls = new Set(step.calls ?? []);
		const onPath = new Set((step.path ?? []).map(([a, b]) => `${a}-${b}`));
		let s = "";
		for (const [v, [l, rr]] of Object.entries(tree.t)) for (const c of [l, rr]) if (c !== null) {
			const [x1, y1] = P(+v), [x2, y2] = P(c), hot = onPath.has(`${v}-${c}`);
			s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${hot ? C("amber") : LINE};stroke-width:${hot ? 3 : 2};stroke-linecap:round${hot ? GLOW("amber") : ""}"/>`;
		}
		if (step.miss !== undefined) {
			const [x, y] = P(step.miss), sx = x + (step.missSide ? 26 : -26);
			s += `<line x1="${x}" y1="${y}" x2="${sx}" y2="${y + 30}" style="stroke:${C("red")};stroke-width:2;stroke-dasharray:4 3"/>`;
			s += `<text x="${sx}" y="${y + 44}" text-anchor="middle" style="fill:${C("red")};font-size:11px;font-weight:700;font-family:var(--font-monospace)">null</text>`;
		}
		const pathNodes = new Set((step.path ?? []).flat());
		for (const v of Object.keys(L.pos).map(Number)) {
			const [x, y] = P(v);
			let c = null;
			if (v === step.found) c = "green";
			else if (v === step.cur) c = "orange";
			else if (done.has(v)) c = "green";
			else if (inBox.has(v)) c = "sky";
			else if (calls.has(v)) c = "lavender";
			else if (pathNodes.has(v) || v === step.miss) c = "amber";
			const hotNode = v === step.cur || v === step.found;
			const fill = c ? `color-mix(in srgb, ${C(c)} ${hotNode ? 45 : 26}%, ${C("bg-2")})` : BG;
			s += `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${fill};stroke:${c ? C(c) : LINE};stroke-width:2${hotNode ? GLOW(c) : ""}"/>`;
			s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:13px;font-weight:800;font-family:var(--font-interface)">${v}</text>`;
		}
		// панель: очередь / стек / стек вызовов и результат
		let y = treeH + 8;
		const row = (label, items, color, note = "") => {
			s += `<text x="10" y="${y + 13}" style="fill:${C("text-dim")};font-size:11.5px;font-family:var(--font-interface)">${label}</text>`;
			let x = 120;
			if (!items.length) s += `<text x="${x}" y="${y + 13}" style="fill:${C("text-dim")};font-size:12px;font-family:var(--font-monospace)">∅</text>`;
			for (const it of items) {
				s += `<rect x="${x}" y="${y}" width="32" height="24" rx="9" style="fill:color-mix(in srgb, ${C(color)} 20%, ${C("bg-2")});stroke:${C(color)};stroke-width:1.5"/>`;
				s += `<text x="${x + 16}" y="${y + 12}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:12px;font-weight:700;font-family:var(--font-interface)">${it}</text>`;
				x += 37;
			}
			if (note) s += `<text x="${x + 6}" y="${y + 13}" style="fill:${C("text-dim")};font-size:10.5px;font-family:var(--font-interface)">${note}</text>`;
			y += 34;
		};
		if (step.box) row(step.boxName, step.box, "sky", step.box.length ? (step.top ? "← вершина справа" : "← начало слева") : "");
		if (step.calls) row("стек вызовов", step.calls, "lavender", step.calls.length ? "← текущий справа" : "");
		if (step.out) row("обработаны", step.out, "green");
		return `<svg viewBox="0 0 ${W} ${y + 4}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
	}

	let T = null, LT = null;
	return {
		ok: !!ALGO[algo], names: Object.keys(ALGO), info: ALGO[algo], legend: LEGEND[algo] ?? [],
		// само дерево хранится в спеке как _tree: ключ tree занят именем режима (tree: bfs)
		first: () => input?._tree ? { tree: input._tree, key: input.key } : first(),
		save: opt => ({ _tree: opt.tree, key: opt.key }),
		gen: () => gen(),
		run: opt => { T = opt.tree; LT = layout(T); return RUN[algo](opt); },
		draw: st => draw(st, T, LT),
		stats: st => algo === "find" ? [["сравнений", st.cmp ?? 0]] : [["обработано", `${(st.done ?? []).length} / ${LT.n}`]],
	};
}

// ══════════════════════════════════════════════════════════════════════════
//  ДЕРЕВЬЯ, КОТОРЫЕ МЕНЯЮТСЯ: вставка и удаление в BST, повороты, АВЛ, КЧ.
//  Каждый шаг несёт свой снимок дерева (snap), поэтому рисунок перестраивается.
//  insert / remove        — BST (ЛЕК06, удаление — как в ЛЕК08 без балансировки)
//  rotate                 — малые L, R и большие RL, LR (ЛЕК08, алгоритмы 2.1–2.4)
//  avl-insert / avl-remove — ЛЕК08, алгоритмы 3.1 и 3.2: balance() на обратном ходе
//  rb-insert / rb-remove  — ЛЕК09: insert + fixInsert, rbDelete + fixDelete
//  Данные: keys — с чего начать (строится вставками без шагов), key — ключ или список.
// ══════════════════════════════════════════════════════════════════════════
function makeDyn(input) {
	const algo = input.algo;
	const C = c => `var(--arc-${c})`;
	const BG = `color-mix(in srgb, ${C("text")} 8%, ${C("bg-2")})`;
	const LINE = `color-mix(in srgb, ${C("text")} 26%, transparent)`;
	const GLOW = c => c && c !== "green" ? `;filter:drop-shadow(0 0 7px color-mix(in srgb, ${C(c)} 50%, transparent))` : "";
	const FONT = "font-family:var(--font-interface)", MONO = "font-family:var(--font-monospace)";
	const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
	const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
	const sg = v => v > 0 ? `+${v}` : `${v}`;
	const list = v => v === undefined || v === null || v === "" ? [] : Array.isArray(v) ? v.map(Number) : String(v).split(/[\s,;]+/).filter(Boolean).map(Number);

	const MODES = {
		insert:       { name: "BST · вставка ключа", ico: "➕", legend: [["orange", "текущий узел"], ["amber", "путь"], ["green", "новый узел"]] },
		remove:       { name: "BST · удаление (три случая)", ico: "✂️", legend: [["orange", "текущий узел"], ["red", "удаляемый"], ["sky", "преемник (min справа)"], ["green", "занял место"]] },
		rotate:       { name: "Повороты: малые и большие", ico: "🔄", legend: [["orange", "a / b — указатели кода"], ["teal", "переподвешенное поддерево"], ["red", "|bf| = 2"]] },
		"avl-insert": { name: "АВЛ-дерево · вставка", ico: "⚖️", legend: [["orange", "текущий узел"], ["amber", "путь"], ["green", "новый узел"], ["teal", "balance(): в норме"], ["red", "|bf| = 2 — поворот"]] },
		"avl-remove": { name: "АВЛ-дерево · удаление", ico: "⚖️", legend: [["orange", "текущий узел"], ["red", "удаляемый / |bf| = 2"], ["sky", "преемник"], ["teal", "balance(): в норме"]] },
		"rb-insert":  { name: "Красно-чёрное дерево · вставка", ico: "🔴", legend: [["red", "красный узел"], ["text", "чёрный узел"], ["orange", "z, P, G, U"], ["green", "новый узел"]] },
		"rb-remove":  { name: "Красно-чёрное дерево · удаление", ico: "⚫", legend: [["red", "красный узел"], ["text", "чёрный узел"], ["lavender", "x — двойная чернота"], ["orange", "z, y, F, B"]] },
	};
	const avlish = algo === "rotate" || algo.startsWith("avl");
	const isRB = algo.startsWith("rb");

	// ── узлы ──────────────────────────────────────────────────────────────────
	let uid = 0;
	const NIL = { id: "nil", k: "NIL", c: "B", nil: true };
	NIL.l = NIL.r = NIL.p = NIL;
	const isNil = v => !v || v.nil;
	const node = (k, extra = {}) => ({ id: `n${uid++}`, k, l: isRB ? NIL : null, r: isRB ? NIL : null, p: isRB ? NIL : null, h: 1, ...extra });
	const snap = roots => {
		const n = {};
		const walk = v => { if (isNil(v)) return null; const o = { k: v.k, l: walk(v.l), r: walk(v.r) }; if (v.c) o.c = v.c; if (avlish) o.h = v.h; if (v.sub) o.sub = v.sub; n[v.id] = o; return v.id; };
		return { roots: roots.map(walk).filter(x => x !== null), n };
	};

	// ── шаги: общий счётчик и запись ──────────────────────────────────────────
	function recorder(getRoots) {
		const R = { S: [], quiet: false, cmp: 0, rot: 0, rec: 0, tags: new Set(), queue: null };
		R.push = (text, o = {}) => {
			if (R.quiet) return;
			const ids = x => Object.fromEntries(Object.entries(x ?? {}).filter(([, v]) => v && !v.nil).map(([k, v]) => [k, v.id]));
			R.S.push({ text, snap: snap(getRoots()), roles: Object.fromEntries(Object.entries(o.roles ?? {}).filter(([k]) => k !== "undefined" && k !== "nil")),
				ptr: ids(o.ptr), nil: o.nil, path: o.path ?? [], lab: o.lab ?? avlish, cmp: R.cmp, rot: R.rot, rec: R.rec, queue: R.queue ? { ...R.queue } : null });
		};
		return R;
	}

	// ═══ BST и АВЛ (узлы без родителя, nullptr) ═══════════════════════════════
	function avlEngine(balanced) {
		let root = null;
		const R = recorder(() => [root]);
		const H = n => n ? n.h : 0;
		const upd = n => { n.h = 1 + Math.max(H(n.l), H(n.r)); };
		const bal = n => n ? H(n.r) - H(n.l) : 0;
		function rotL(a) { const b = a.r; a.r = b.l; b.l = a; upd(a); upd(b); R.rot++; return b; }
		function rotR(b) { const a = b.l; b.l = a.r; a.r = b; upd(b); upd(a); R.rot++; return a; }
		function balance(n, set) {
			upd(n);
			const bf = bal(n), hl = H(n.l), hr = H(n.r);
			const head = `balance(${n.k}): h = 1 + max(${hl}, ${hr}) = ${n.h}, bf = ${hr} − ${hl} = ${sg(bf)}`;
			if (Math.abs(bf) < 2) { R.push(`${head} — в норме.`, { roles: { [n.id]: "teal" } }); return n; }
			if (bf === 2) {
				const r = n.r, br = bal(r);
				if (br < 0) {
					R.tags.add("RL");
					R.push(`${head}! Правый сын ${r.k}: bf = ${sg(br)} < 0 — излом вправо-влево (RL). Сначала n->right = rotateRight(${r.k}).`, { roles: { [n.id]: "red", [r.id]: "orange", [r.l.id]: "orange" } });
					n.r = rotR(r);
					R.push(`rotateRight(${r.k}): ${n.r.k} поднялся, излом выпрямился в линию ${n.k} → ${n.r.k} → ${r.k}. Теперь return rotateLeft(${n.k}).`, { roles: { [n.id]: "red", [n.r.id]: "orange" } });
				} else {
					R.tags.add("RR");
					R.push(`${head}! Правый сын ${r.k}: bf = ${sg(br)} ≥ 0 — прямая линия вправо (RR): малый левый поворот rotateLeft(${n.k}).`, { roles: { [n.id]: "red", [r.id]: "orange" } });
				}
				const b = rotL(n); set(b);
				R.push(`rotateLeft(${n.k}): ${b.k} стал корнем поддерева, ${n.k} — его левый сын; высоты пересчитаны.`, { roles: { [b.id]: "green", [n.id]: "teal" } });
				return b;
			}
			const l = n.l, bl = bal(l);
			if (bl > 0) {
				R.tags.add("LR");
				R.push(`${head}! Левый сын ${l.k}: bf = ${sg(bl)} > 0 — излом влево-вправо (LR). Сначала n->left = rotateLeft(${l.k}).`, { roles: { [n.id]: "red", [l.id]: "orange", [l.r.id]: "orange" } });
				n.l = rotL(l);
				R.push(`rotateLeft(${l.k}): ${n.l.k} поднялся, получилась линия ${n.k} → ${n.l.k} → ${l.k}. Теперь return rotateRight(${n.k}).`, { roles: { [n.id]: "red", [n.l.id]: "orange" } });
			} else {
				R.tags.add("LL");
				R.push(`${head}! Левый сын ${l.k}: bf = ${sg(bl)} ≤ 0 — прямая линия влево (LL): малый правый поворот rotateRight(${n.k}).`, { roles: { [n.id]: "red", [l.id]: "orange" } });
			}
			const a = rotR(n); set(a);
			R.push(`rotateRight(${n.k}): ${a.k} стал корнем поддерева, ${n.k} — его правый сын; высоты пересчитаны.`, { roles: { [a.id]: "green", [n.id]: "teal" } });
			return a;
		}
		const setRoot = x => { root = x; };
		function insert(nd, key, set, path) {
			if (key === nd.k) { R.cmp++; R.push(`${key} = ${nd.k} — такой ключ уже есть, дубликаты не допускаются: return node.`, { roles: { [nd.id]: "orange" }, path }); return nd; }
			R.cmp++;
			const side = key < nd.k ? "l" : "r", ch = nd[side];
			R.push(`${key} ${side === "l" ? "<" : ">"} ${nd.k} → node->${side === "l" ? "left" : "right"} = insert(node->${side === "l" ? "left" : "right"}, ${key})${ch ? "" : " — там nullptr"}.`, { roles: { [nd.id]: "orange" }, path });
			if (!ch) {
				const nn = node(key); nd[side] = nn;
				R.push(`insert(nullptr, ${key}) → new Node(${key})${balanced ? ", h = 1" : ""}: подвешиваем ${side === "l" ? "левым" : "правым"} сыном ${nd.k}.`, { roles: { [nn.id]: "green" }, path: [...path, [nd.id, nn.id]] });
			} else insert(ch, key, x => { nd[side] = x; }, [...path, [nd.id, ch.id]]);
			return balanced ? balance(nd, set) : nd;
		}
		function findMinSteps(n, path, from) {
			let t = n;
			R.push(`findMin(${from}->right): начинаем с ${t.k} и идём влево до упора.`, { roles: { [t.id]: "sky" }, path });
			while (t.l) { path = [...path, [t.id, t.l.id]]; t = t.l; R.push(`temp = temp->left = ${t.k}`, { roles: { [t.id]: "sky" }, path }); }
			return t;
		}
		function remove(nd, key, set, path) {
			if (!nd) { R.push(`Дошли до nullptr — ключа ${key} в дереве нет, удалять нечего.`, { path }); R.tags.add("miss"); return null; }
			if (key !== nd.k) {
				R.cmp++;
				const side = key < nd.k ? "l" : "r", ch = nd[side], w = side === "l" ? "left" : "right";
				R.push(`${key} ${side === "l" ? "<" : ">"} ${nd.k} → node->${w} = remove(node->${w}, ${key})`, { roles: { [nd.id]: "orange" }, path });
				remove(ch, key, x => { nd[side] = x; }, ch ? [...path, [nd.id, ch.id]] : path);
				return balanced ? balance(nd, set) : nd;
			}
			R.cmp++;
			if (!nd.l || !nd.r) {
				const temp = nd.l ?? nd.r;
				if (!temp) {
					R.tags.add("leaf");
					R.push(`${key} = ${nd.k} — нашли. Случай 1: лист — просто удаляем, родитель получает nullptr.`, { roles: { [nd.id]: "red" }, path });
					set(null);
					R.push(`delete ${key}: узел удалён.`, { path: path.slice(0, -1) });
					return null;
				}
				R.tags.add("one");
				R.push(`${key} = ${nd.k} — нашли. Случай 2: один потомок (${temp.k}) — он занимает место удаляемого (*node = *temp).`, { roles: { [nd.id]: "red", [temp.id]: "green" }, path });
				set(temp);
				R.push(`Поддерево ${temp.k} поднялось на место ${key}; узел удалён.`, { roles: { [temp.id]: "green" }, path: path.slice(0, -1) });
				return balanced ? balance(temp, set) : temp;
			}
			R.tags.add("two");
			R.push(`${key} = ${nd.k} — нашли. Случай 3: два потомка — заменим ключ на преемника, минимум правого поддерева.`, { roles: { [nd.id]: "red" }, path });
			const t = findMinSteps(nd.r, [...path, [nd.id, nd.r.id]], nd.k);
			nd.k = t.k;
			R.push(`node->key = ${t.k}: ключ преемника скопирован в узел. Теперь удаляем ${t.k} из правого поддерева: node->right = remove(node->right, ${t.k}).`, { roles: { [nd.id]: "green", [t.id]: "sky" }, path });
			remove(nd.r, t.k, x => { nd.r = x; }, [...path, [nd.id, nd.r.id]]);
			return balanced ? balance(nd, set) : nd;
		}
		return {
			R,
			insert(key) {
				if (!root) { root = node(key); R.push(`Дерево пустое: insert(nullptr, ${key}) → new Node(${key}) — это корень.`, { roles: { [root.id]: "green" } }); return; }
				R.push(`insert(root, ${key}): спускаемся от корня ${root.k}, сравнивая ключи.`, { roles: { [root.id]: "orange" } });
				insert(root, key, setRoot, []);
				if (!R.quiet) R.push(balanced ? `Вставка ${key} закончена: все узлы на пути проверены, |bf| ≤ 1.` : `Вставка ${key} закончена: ${R.cmp} сравн. — столько, какова глубина нового узла.`, {});
			},
			remove(key) {
				R.push(`remove(root, ${key}): ищем ключ, как в поиске по BST.`, { roles: root ? { [root.id]: "orange" } : {} });
				remove(root, key, setRoot, []);
				if (!R.quiet) R.push(balanced ? `Удаление ${key} закончено: на обратном ходе проверены все предки.` : `Удаление ${key} закончено — порядок BST сохранён.`, {});
			},
			has: k => { let v = root; while (v) { if (v.k === k) return true; v = k < v.k ? v.l : v.r; } return false; },
			keys: () => { const out = []; const go = v => { if (!v) return; go(v.l); out.push(v.k); go(v.r); }; go(root); return out; },
			root: () => root,
		};
	}

	// ═══ Повороты на схеме: A, B, C и поддеревья T1…T4 ════════════════════════
	function rotateDemo(kind) {
		const B0 = 10;   // «h» — опорная высота поддеревьев
		const T = (name, dh) => node(name, { sub: dh === 0 ? "h" : dh > 0 ? `h+${dh}` : `h−${-dh}`, h: B0 + dh });
		const N = name => node(name);
		const H = n => n ? n.h : 0;
		const upd = n => { n.h = 1 + Math.max(H(n.l), H(n.r)); };
		let top;
		const R = recorder(() => [top, ...floating]);
		const sgh = v => v.h - B0 === 0 ? "h" : v.h > B0 ? `h+${v.h - B0}` : `h−${B0 - v.h}`;
		const bfx = v => H(v.r) - H(v.l);
		if (kind === "L") { const a = N("A"), b = N("B"); a.l = T("T1", 0); a.r = b; b.l = T("T2", 0); b.r = T("T3", 1); upd(b); upd(a); top = a; }
		if (kind === "R") { const b = N("B"), a = N("A"); b.l = a; b.r = T("T3", 0); a.l = T("T1", 1); a.r = T("T2", 0); upd(a); upd(b); top = b; }
		if (kind === "RL") { const a = N("A"), b = N("B"), c = N("C"); a.l = T("T1", 0); a.r = b; b.l = c; b.r = T("T4", 0); c.l = T("T2", 0); c.r = T("T3", -1); upd(c); upd(b); upd(a); top = a; }
		if (kind === "LR") { const b = N("B"), a = N("A"), c = N("C"); b.l = a; b.r = T("T4", 0); a.l = T("T1", 0); a.r = c; c.l = T("T2", -1); c.r = T("T3", 0); upd(c); upd(a); upd(b); top = b; }
		// пошагово, строка за строкой кода; set — куда родитель запишет результат.
		// Пока b висит отдельно (между строками кода), он лежит в floating.
		let floating = [];
		function rotL(a, set, nm) {
			const pre = nm ? `${nm}: ` : "";
			R.push(`${pre}rotateLeft(${a.k}): Node* b = a->right; — b = ${a.r.k}.`, { roles: { [a.id]: "orange", [a.r.id]: "orange" }, ptr: { a, b: a.r }, lab: false });
			const b = a.r, t2 = b.l;
			a.r = t2; b.l = null; floating = [b];
			R.push(`${pre}a->right = b->left; — поддерево ${t2.k} переподвешено к ${a.k} справа, ${b.k} пока висит отдельно.`, { roles: { [t2.id]: "teal", [a.id]: "orange", [b.id]: "orange" }, ptr: { a, b }, lab: false });
			b.l = a; floating = []; set(b);
			R.push(`${pre}b->left = a; — ${a.k} стал левым сыном ${b.k} (родитель возьмёт b после return).`, { roles: { [a.id]: "orange", [b.id]: "orange" }, ptr: { a, b }, lab: false });
			upd(a); upd(b);
			R.push(`${pre}updateHeight(a); updateHeight(b); — h(${a.k}) = ${sgh(a)}, h(${b.k}) = ${sgh(b)}; return b.`, { roles: { [b.id]: "green" }, ptr: { b } });
			return b;
		}
		function rotR(b, set, nm) {
			const pre = nm ? `${nm}: ` : "";
			R.push(`${pre}rotateRight(${b.k}): Node* a = b->left; — a = ${b.l.k}.`, { roles: { [b.id]: "orange", [b.l.id]: "orange" }, ptr: { a: b.l, b }, lab: false });
			const a = b.l, t2 = a.r;
			b.l = t2; a.r = null; floating = [a];
			R.push(`${pre}b->left = a->right; — поддерево ${t2.k} переподвешено к ${b.k} слева, ${a.k} пока висит отдельно.`, { roles: { [t2.id]: "teal", [a.id]: "orange", [b.id]: "orange" }, ptr: { a, b }, lab: false });
			a.r = b; floating = []; set(a);
			R.push(`${pre}a->right = b; — ${b.k} стал правым сыном ${a.k} (родитель возьмёт a после return).`, { roles: { [a.id]: "orange", [b.id]: "orange" }, ptr: { a, b }, lab: false });
			upd(b); upd(a);
			R.push(`${pre}updateHeight(b); updateHeight(a); — h(${b.k}) = ${sgh(b)}, h(${a.k}) = ${sgh(a)}; return a.`, { roles: { [a.id]: "green" }, ptr: { a } });
			return a;
		}
		const setTop = x => { top = x; };
		const NAME = { L: "Малый левый поворот (L)", R: "Малый правый поворот (R)", RL: "Большой поворот вправо-влево (RL)", LR: "Большой поворот влево-вправо (LR)" }[kind];
		if (kind === "L") {
			R.push(`${NAME}. bf(A) = ${sg(bfx(top))}, bf(B) = ${sg(bfx(top.r))}: перевес справа у правого сына — прямая линия (RR). Высоты: T1 = h, T2 = h, T3 = h+1.`, { roles: { [top.id]: "red" } });
			rotL(top, setTop);
		} else if (kind === "R") {
			R.push(`${NAME}. bf(B) = ${sg(bfx(top))}, bf(A) = ${sg(bfx(top.l))}: перевес слева у левого сына — прямая линия (LL). Высоты: T1 = h+1, T2 = h, T3 = h.`, { roles: { [top.id]: "red" } });
			rotR(top, setTop);
		} else if (kind === "RL") {
			const a = top;
			R.push(`${NAME}. bf(A) = ${sg(bfx(a))}, а у правого сына bf(B) = ${sg(bfx(a.r))} — излом. Один левый поворот не поможет: сначала выпрямим правую ветку.`, { roles: { [a.id]: "red", [a.r.id]: "orange" } });
			rotR(a.r, x => { a.r = x; }, "шаг 1");
			R.push(`После шага 1 ветка A → C → B — прямая линия вправо. Шаг 2: return rotateLeft(a).`, { roles: { [a.id]: "red", [a.r.id]: "orange" } });
			rotL(a, setTop, "шаг 2");
		} else {
			const b = top;
			R.push(`${NAME}. bf(B) = ${sg(bfx(b))}, а у левого сына bf(A) = ${sg(bfx(b.l))} — излом. Сначала выпрямим левую ветку.`, { roles: { [b.id]: "red", [b.l.id]: "orange" } });
			rotL(b.l, x => { b.l = x; }, "шаг 1");
			R.push(`После шага 1 ветка B → C → A — прямая линия влево. Шаг 2: return rotateRight(b).`, { roles: { [b.id]: "red", [b.l.id]: "orange" } });
			rotR(b, setTop, "шаг 2");
		}
		R.push(`Готово: ${top.k} — корень, bf = ${sg(bfx(top))}; порядок T1 < … сохранён, высота поддерева ${sgh(top)} — на 1 меньше, чем до перекоса.`, { roles: { [top.id]: "green" } });
		R.S.forEach(s => { s.rotName = NAME; });
		return R;
	}

	// ═══ Красно-чёрное дерево (страж NIL, указатели на родителя) ═════════════
	function rbEngine() {
		let root = NIL;
		const R = recorder(() => [root]);
		const cname = v => v.c === "R" ? "красный" : "чёрный";
		const nm = v => isNil(v) ? "NIL" : v.k;
		function rotL(x) { const y = x.r; x.r = y.l; if (!isNil(y.l)) y.l.p = x; y.p = x.p; if (isNil(x.p)) root = y; else if (x === x.p.l) x.p.l = y; else x.p.r = y; y.l = x; x.p = y; R.rot++; }
		function rotR(x) { const y = x.l; x.l = y.r; if (!isNil(y.r)) y.r.p = x; y.p = x.p; if (isNil(x.p)) root = y; else if (x === x.p.r) x.p.r = y; else x.p.l = y; y.r = x; x.p = y; R.rot++; }
		const pathTo = v => { const out = []; while (!isNil(v) && !isNil(v.p)) { out.unshift([v.p.id, v.id]); v = v.p; } return out; };
		const nilAt = (x, label = "x") => isNil(x) && !isNil(x.p) ? { at: x.p.id, side: x === x.p.l ? 0 : 1, label } : undefined;

		function insert(k) {
			const z = node(k, { c: "R" });
			let y = NIL, x = root;
			R.push(`Вставляем ${k}. z = new Node(${k}, RED); y = nil, x = root — спускаемся, как в BST.`, { ptr: { x }, roles: isNil(x) ? {} : { [x.id]: "orange" } });
			while (!isNil(x)) {
				y = x; R.cmp++;
				if (k === x.k) { R.push(`${k} = ${x.k} — такой ключ уже есть, вставлять не будем.`, { roles: { [x.id]: "orange" } }); R.tags.add("dup"); return; }
				const go = k < x.k ? "left" : "right";
				x = k < x.k ? x.l : x.r;
				R.push(`y = ${y.k}; ${k} ${go === "left" ? "<" : ">"} ${y.k} → x = x->${go}${isNil(x) ? " = nil" : ` = ${x.k}`}.`, { ptr: { y, x }, roles: { [y.id]: "orange" }, path: pathTo(y), nil: isNil(x) ? { at: y.id, side: go === "left" ? 0 : 1, label: "x" } : undefined });
			}
			z.p = y;
			if (isNil(y)) root = z; else if (k < y.k) y.l = z; else y.r = z;
			R.push(isNil(y) ? `Дерево было пустым: root = z (${k}).` : `z->parent = ${y.k}; подвешиваем ${k} ${k < y.k ? "левым" : "правым"} сыном. Новый узел красный — чёрная высота путей не изменилась.`, { roles: { [z.id]: "green" }, ptr: { z }, path: pathTo(z) });
			fixInsert(z);
		}
		function fixInsert(z) {
			if (z.p.c !== "R") R.push(isNil(z.p) ? `fixInsert: z — корень, цикл не нужен.` : `fixInsert: родитель ${z.p.k} чёрный — красный под чёрным разрешён, цикл не выполняется.`, { ptr: { z }, roles: { [z.id]: "green" } });
			while (z.p.c === "R") {
				const p = z.p, g = p.p, left = p === g.l, u = left ? g.r : g.l;
				R.push(`z->parent = ${p.k} красный — два красных подряд. P — ${left ? "левый" : "правый"} сын G = ${g.k}; дядя U = ${nm(u)} — ${cname(u)}.`, { ptr: { z, P: p, G: g, U: u }, roles: { [z.id]: "orange", [p.id]: "orange" } });
				if (u.c === "R") {
					p.c = "B"; u.c = "B"; g.c = "R"; R.rec++; R.tags.add("c1");
					R.push(`Случай 1 (дядя красный): P и U → чёрные, G → красный. z = G — поднимаемся на два уровня.`, { ptr: { z: g }, roles: { [g.id]: "orange", [p.id]: "teal", [u.id]: "teal" } });
					z = g;
					continue;
				}
				if (z === (left ? p.r : p.l)) {
					R.tags.add("c2");
					z = p;
					if (left) rotL(z); else rotR(z);
					R.push(`Случай 2 (дядя чёрный, z — внутренний внук, «зигзаг»): z = z->parent (${z.k}); rotate${left ? "Left" : "Right"}(z). Получилась прямая линия — это случай 3.`, { ptr: { z, P: z.p, G: z.p.p }, roles: { [z.id]: "orange", [z.p.id]: "orange" } });
				}
				const P = z.p, G = P.p;
				R.tags.add("c3");
				P.c = "B"; G.c = "R";
				R.push(`Случай 3 (дядя чёрный, z — внешний внук, «прямая»): P (${P.k}) → чёрный, G (${G.k}) → красный.`, { ptr: { z, P, G }, roles: { [P.id]: "orange", [G.id]: "orange" } });
				if (left) rotR(G); else rotL(G);
				R.push(`rotate${left ? "Right" : "Left"}(G): ${P.k} поднялся на место ${G.k}, его сыновья ${z.k} и ${G.k} красные. Нарушение устранено — цикл завершается.`, { ptr: { z, P }, roles: { [P.id]: "green" } });
			}
			if (root.c === "R") { root.c = "B"; R.push(`root->color = BLACK: корень перекрашен в чёрный — чёрная высота дерева выросла на 1.`, { roles: { [root.id]: "green" } }); R.tags.add("rootblack"); }
			else R.push(`root->color = BLACK — корень и так чёрный. Все пять свойств выполнены.`, {});
		}
		function transplant(u, v) { if (isNil(u.p)) root = v; else if (u === u.p.l) u.p.l = v; else u.p.r = v; v.p = u.p; }
		function remove(k) {
			let z = root;
			R.push(`Удаляем ${k}: сначала находим узел z, как в BST.`, { ptr: { z }, roles: isNil(z) ? {} : { [z.id]: "orange" } });
			while (!isNil(z) && z.k !== k) { R.cmp++; const w = k < z.k ? "left" : "right"; const nx = k < z.k ? z.l : z.r; R.push(`${k} ${w === "left" ? "<" : ">"} ${z.k} → z = z->${w}${isNil(nx) ? " = nil" : ` = ${nx.k}`}.`, { ptr: { z: nx }, roles: isNil(nx) ? {} : { [nx.id]: "orange" }, path: pathTo(isNil(nx) ? z : nx) }); z = nx; }
			if (isNil(z)) { R.push(`Ключа ${k} в дереве нет — удалять нечего.`, {}); R.tags.add("miss"); return; }
			R.cmp++;
			let y = z, x, yc = y.c;
			if (z.l === NIL || z.r === NIL) {
				const only = z.l === NIL ? z.r : z.l, w = z.l === NIL ? "right" : "left";
				R.push(`z = ${k} (${cname(z)}): ${z.l === NIL && z.r === NIL ? "детей нет" : `у z нет ${w === "right" ? "левого" : "правого"} сына`} → x = z->${w}${isNil(only) ? " (nil)" : ` = ${only.k}`}; transplant(z, x): x встаёт на место z.`, { ptr: { z, x: only }, roles: { [z.id]: "red", ...(isNil(only) ? {} : { [only.id]: "lavender" }) } });
				x = only; transplant(z, only);
				R.tags.add(isNil(only) ? "leaf" : "one");
			} else {
				R.push(`z = ${k} (${cname(z)}): два сына → y = treeMinimum(z->right) — преемник: шаг вправо и влево до упора.`, { ptr: { z }, roles: { [z.id]: "red" } });
				y = z.r;
				while (y.l !== NIL) { R.push(`y = ${y.k}, у него есть левый сын → идём влево.`, { ptr: { z, y }, roles: { [z.id]: "red", [y.id]: "sky" } }); y = y.l; }
				yc = y.c; x = y.r;
				R.push(`y = ${y.k} — преемник, его цвет ${cname(y)} (запомнили yOriginalColor). x = y->right${isNil(x) ? " (nil)" : ` = ${x.k}`}.`, { ptr: { z, y, x }, roles: { [z.id]: "red", [y.id]: "sky" }, nil: nilAt(x) });
				if (y.p === z) x.p = y;
				else { transplant(y, y.r); y.r = z.r; y.r.p = y; }
				transplant(z, y); y.l = z.l; y.l.p = y; y.c = z.c;
				R.tags.add("two");
				R.push(`${y.p === NIL ? "" : ""}transplant(z, y): преемник ${y.k} встал на место ${k}, забрал его детей и цвет (${cname(y)}). Узел ${k} удалён.`, { ptr: { y, x }, roles: { [y.id]: "sky", ...(isNil(x) ? {} : { [x.id]: "lavender" }) }, nil: nilAt(x) });
			}
			if (yc === "R") { R.push(`Удалён красный узел — ни чёрная высота, ни соседство цветов не нарушены. fixDelete не нужен.`, {}); R.tags.add("redgone"); return; }
			R.push(`Удалён чёрный узел — на пути через x не хватает одной чёрной вершины: x считается «дважды чёрным». fixDelete(x).`, { ptr: { x }, roles: isNil(x) ? {} : { [x.id]: "lavender" }, nil: nilAt(x) });
			fixDelete(x);
		}
		function fixDelete(x) {
			while (x !== root && x.c === "B") {
				const F = x.p, left = x === F.l, L = left ? "l" : "r", Rr = left ? "r" : "l";
				let B = F[Rr];
				const rotF = n => left ? rotL(n) : rotR(n), rotB = n => left ? rotR(n) : rotL(n);
				const fixed = { x, F, B };
				R.push(`x ${isNil(x) ? "(nil)" : `= ${x.k}`} — дважды чёрный, ${left ? "левый" : "правый"} сын F = ${F.k} (${cname(F)}); брат B = ${B.k} (${cname(B)}), племянники: ближний ${nm(B[L])} (${cname(B[L])}), дальний ${nm(B[Rr])} (${cname(B[Rr])}).`, { ptr: fixed, roles: { ...(isNil(x) ? {} : { [x.id]: "lavender" }), [F.id]: "orange", [B.id]: "orange" }, nil: nilAt(x) });
				if (B.c === "R") {
					R.tags.add("d4");
					B.c = "B"; F.c = "R"; rotF(F); B = F[Rr];
					R.push(`Случай 4 (брат красный): B → чёрный, F → красный, rotate${left ? "Left" : "Right"}(F). Новый брат ${B.k} — чёрный; сводим к случаям 1, 2 или 3.`, { ptr: { x, F, B }, roles: { [F.id]: "orange", [B.id]: "orange", ...(isNil(x) ? {} : { [x.id]: "lavender" }) }, nil: nilAt(x) });
				}
				if (B.l.c === "B" && B.r.c === "B") {
					if (F.c === "R") {
						R.tags.add("d1");
						F.c = "B"; B.c = "R"; R.rec++;
						R.push(`Случай 1 (отец красный, брат и оба племянника чёрные): F → чёрный, B → красный. Недостающая чёрная вершина появилась — x = root, конец.`, { roles: { [F.id]: "green", [B.id]: "teal" } });
						x = root;
					} else {
						R.tags.add("d5");
						B.c = "R"; R.rec++;
						x = F;
						R.push(`Случай 5 (всё вокруг чёрное): B → красный. Обе ветки F стали на 1 «легче» — двойная чернота поднимается: x = F (${F.k}).`, { ptr: { x }, roles: { [F.id]: "lavender", [B.id]: "teal" } });
					}
				} else {
					if (B[Rr].c === "B") {
						R.tags.add("d3");
						B[L].c = "B"; B.c = "R"; rotB(B); B = F[Rr];
						R.push(`Случай 3 (ближний племянник красный, дальний чёрный): ближний → чёрный, B → красный, rotate${left ? "Right" : "Left"}(B). Теперь брат ${B.k}, его дальний сын красный — это случай 2.`, { ptr: { x, F, B }, roles: { [B.id]: "orange", ...(isNil(x) ? {} : { [x.id]: "lavender" }) }, nil: nilAt(x) });
					}
					R.tags.add("d2");
					B.c = F.c; F.c = "B"; B[Rr].c = "B"; rotF(F);
					R.push(`Случай 2 (дальний племянник красный): B берёт цвет F, F → чёрный, дальний племянник → чёрный, rotate${left ? "Left" : "Right"}(F). Двойная чернота снята — x = root, конец.`, { roles: { [B.id]: "green", [F.id]: "teal" } });
					x = root;
				}
			}
			if (x.c === "R") { x.c = "B"; R.push(`x->color = BLACK: красный x (${x.k}) перекрашен в чёрный и возместил удалённую чёрную вершину.`, { roles: { [x.id]: "green" } }); R.tags.add("xblack"); }
			else R.push(`x->color = BLACK. Свойства красно-чёрного дерева восстановлены.`, {});
		}
		return {
			R, insert, remove,
			has: k => { let v = root; while (!isNil(v)) { if (v.k === k) return true; v = k < v.k ? v.l : v.r; } return false; },
			keys: () => { const out = []; const go = v => { if (isNil(v)) return; go(v.l); out.push(v.k); go(v.r); }; go(root); return out; },
			root: () => root,
		};
	}

	// ── прогон режима: initial строим тихо, потом шаги по ключам ──────────────
	function run({ keys, key, rot }) {
		if (algo === "rotate") return rotateDemo(rot).S;
		const E = isRB ? rbEngine() : avlEngine(algo.startsWith("avl"));
		const ins = algo.endsWith("insert");
		E.R.quiet = true;
		for (const k of keys) E.insert(k);
		E.R.quiet = false; E.R.cmp = 0; E.R.rot = 0; E.R.rec = 0; E.R.tags.clear();
		const ks = list(key);
		E.R.push(keys.length ? `Исходное дерево из ключей ${keys.join(", ")}. ${ins ? "Вставляем" : "Удаляем"}: ${ks.join(", ")}.` : `Дерево пустое. Вставляем по очереди: ${ks.join(", ")}.`, {});
		ks.forEach((k, i) => {
			E.R.queue = ks.length > 1 ? { all: ks, cur: i } : null;
			if (ins) E.insert(k); else E.remove(k);
		});
		E.R.queue = ks.length > 1 ? { all: ks, cur: ks.length } : null;
		const S = E.R.S;
		S.tags = E.R.tags;
		return S;
	}

	// ── случайные данные: перебираем варианты, берём интересный ───────────────
	function gen() {
		if (algo === "rotate") return { rot: ["L", "R", "RL", "LR"][rint(0, 3)] };
		const pool = n => shuffle(Array.from({ length: 60 }, (_, i) => i + 1)).slice(0, n);
		const want = {
			insert: () => true,
			remove: null,
			"avl-insert": t => t.has("RL") || t.has("LR") || t.has("RR") || t.has("LL"),
			"avl-remove": t => t.has("RL") || t.has("LR") || t.has("RR") || t.has("LL"),
			"rb-insert": t => t.has("c3") && (t.has("c1") || t.has("c2")),
			"rb-remove": t => ["d2", "d3", "d4", "d5"].some(c => t.has(c)),
		}[algo];
		if (algo === "insert") { const ks = pool(9); return { keys: ks.slice(0, 8), key: ks[8] }; }
		if (algo === "remove") {
			const ks = pool(9), E = avlEngine(false); E.R.quiet = true; ks.forEach(k => E.insert(k));
			const kind = ["leaf", "one", "two"][rint(0, 2)];
			const cands = ks.filter(k => { const T = avlEngine(false); T.R.quiet = true; ks.forEach(x => T.insert(x)); T.R.quiet = false; T.remove(k); return T.R.tags.has(kind); });
			return { keys: ks, key: (cands.length ? cands : ks)[rint(0, (cands.length ? cands : ks).length - 1)] };
		}
		let best = null;
		for (let t = 0; t < 80; t++) {
			const n = { "avl-insert": 6, "avl-remove": 10, "rb-insert": 7, "rb-remove": 11 }[algo], m = algo === "avl-insert" || algo === "rb-insert" ? 2 : 1;
			const ks = pool(n + m), keys = ks.slice(0, n);
			const key = algo.endsWith("insert") ? ks.slice(n) : [keys[rint(0, n - 1)]];
			const S = run({ keys, key });
			best = { keys, key: key.length === 1 ? key[0] : key };
			if (want(S.tags)) break;
		}
		return best;
	}
	function first() {
		const has = input.keys !== undefined || input.key !== undefined || input.rot !== undefined;
		if (algo === "rotate") return { rot: ["L", "R", "RL", "LR"].includes(String(input.rot).toUpperCase()) ? String(input.rot).toUpperCase() : has ? "L" : gen().rot };
		if (!has) return gen();
		const keys = list(input.keys);
		let key = input.key;
		if (key === undefined) {
			if (algo.endsWith("remove") && keys.length) key = keys[rint(0, keys.length - 1)];
			else { const used = new Set(keys); let k; do k = rint(1, 60); while (used.has(k)); key = k; }
		}
		return { keys, key };
	}

	// ── рисунок ───────────────────────────────────────────────────────────────
	// x узла — место его ключа среди всех ключей прогона: при вставке место уже
	// оставлено, при поворотах узлы двигаются только по вертикали (порядок BST не меняется)
	let RANK = new Map(), maxN = 1;
	function rankOf(S) {
		const ks = [];
		const inorder = sn => { const go = id => { if (id === null || id === undefined) return; go(sn.n[id].l); ks.push(sn.n[id].k); go(sn.n[id].r); }; sn.roots.forEach(go); };
		if (algo === "rotate") inorder(S[0].snap);
		else { for (const st of S) for (const v of Object.values(st.snap.n)) ks.push(v.k); ks.sort((a, b) => a - b); }
		return new Map([...new Set(ks)].map((k, i) => [k, i]));
	}
	function layout(sn) {
		const pos = {};
		let depth = 0;
		const go = (id, d) => { if (id === null || id === undefined) return; const v = sn.n[id]; go(v.l, d + 1); pos[id] = [RANK.get(v.k), d]; depth = Math.max(depth, d); go(v.r, d + 1); };
		sn.roots.forEach(r => go(r, 0));
		return { pos, depth };
	}
	function draw(st) {
		const sn = st.snap, L = layout(sn);
		const W = 600, dy = 64, top = 34, r = 18;
		const dx = Math.min(56, (W - 60) / Math.max(maxN - 1, 1)), ox = (W - dx * (maxN - 1)) / 2;
		const P = id => [ox + L.pos[id][0] * dx, top + L.pos[id][1] * dy];
		const onPath = new Set((st.path ?? []).map(([a, b]) => `${a}-${b}`));
		const H = id => id === null || id === undefined ? 0 : sn.n[id].h ?? 0;
		let s = "", maxY = top + L.depth * dy + r;
		const subTop = (id, y) => sn.n[id].sub ? y - 12 : y;
		for (const [id, v] of Object.entries(sn.n)) for (const c of [v.l, v.r]) if (c !== null && c !== undefined) {
			const [x1, y1] = P(id), [x2, y2] = P(c), hot = onPath.has(`${id}-${c}`);
			s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${subTop(c, y2)}" style="stroke:${hot ? C("amber") : LINE};stroke-width:${hot ? 3 : 2};stroke-linecap:round${hot ? GLOW("amber") : ""}"/>`;
		}
		if (st.nil && L.pos[st.nil.at]) {
			const [x, y] = P(st.nil.at), sx = x + (st.nil.side ? 28 : -28), sy = y + 44;
			s += `<line x1="${x}" y1="${y}" x2="${sx}" y2="${sy - 9}" style="stroke:${C("lavender")};stroke-width:2;stroke-dasharray:4 3"/>`;
			s += `<rect x="${sx - 17}" y="${sy - 9}" width="34" height="18" rx="4" style="fill:color-mix(in srgb, ${C("lavender")} 25%, ${C("bg-2")});stroke:${C("lavender")};stroke-width:1.5${GLOW("lavender")}"/>`;
			s += `<text x="${sx}" y="${sy}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:9.5px;font-weight:700;${MONO}">NIL</text>`;
			s += `<text x="${sx}" y="${sy + 20}" text-anchor="middle" dominant-baseline="central" style="fill:${C("orange")};font-size:11px;font-weight:700;${MONO}">${st.nil.label}</text>`;
			maxY = Math.max(maxY, sy + 28);
		}
		const ptrAt = {};
		for (const [name, id] of Object.entries(st.ptr ?? {})) (ptrAt[id] ??= []).push(name);
		for (const id of Object.keys(L.pos)) {
			const v = sn.n[id], [x, y] = P(id), role = st.roles?.[id];
			if (v.sub) {
				const extra = v.sub.includes("+") ? 12 : v.sub.includes("−") ? -8 : 0, hh = 40 + extra, w = 46;
				s += `<path d="M${x},${y - 12} L${x + w / 2},${y - 12 + hh} L${x - w / 2},${y - 12 + hh} Z" style="fill:${role ? `color-mix(in srgb, ${C(role)} 28%, ${C("bg-2")})` : BG};stroke:${role ? C(role) : LINE};stroke-width:1.8;stroke-linejoin:round${role ? GLOW(role) : ""}"/>`;
				s += `<text x="${x}" y="${y - 12 + hh * 0.62}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:12px;font-weight:800;${FONT}">${v.k}</text>`;
				s += `<text x="${x}" y="${y - 12 + hh + 11}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text-dim")};font-size:10.5px;${MONO}">${v.sub}</text>`;
				maxY = Math.max(maxY, y - 12 + hh + 18);
				continue;
			}
			let fill = BG, stroke = LINE, sw = 2, tc = C("text");
			if (v.c === "R") { fill = `color-mix(in srgb, ${C("red")} 34%, ${C("bg-2")})`; stroke = C("red"); sw = 2.4; }
			if (v.c === "B") { fill = `color-mix(in srgb, ${C("text")} 20%, ${C("bg-2")})`; stroke = C("text"); sw = 2.6; }
			if (!v.c && role) { fill = `color-mix(in srgb, ${C(role)} 32%, ${C("bg-2")})`; stroke = C(role); }
			if (role && v.c) s += `<circle cx="${x}" cy="${y}" r="${r + 5}" style="fill:none;stroke:${C(role)};stroke-width:2.6${GLOW(role)}"/>`;
			s += `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${fill};stroke:${stroke};stroke-width:${sw}${role && !v.c ? GLOW(role) : ""}"/>`;
			s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${tc};font-size:${String(v.k).length > 2 ? 11 : 13}px;font-weight:800;${FONT}">${v.k}</text>`;
			if (st.lab && v.h !== undefined) {
				const bf = H(v.r) - H(v.l), hs = v.h - 10;
				const hl = algo === "rotate" ? (hs === 0 ? "h" : hs > 0 ? `h+${hs}` : `h−${-hs}`) : `h${v.h}`;
				s += `<text x="${x}" y="${y + r + 11}" text-anchor="middle" dominant-baseline="central" style="font-size:10px;${MONO}"><tspan style="fill:${C("text-dim")}">${hl}</tspan><tspan style="fill:${Math.abs(bf) >= 2 ? C("red") : C("text-dim")};font-weight:${Math.abs(bf) >= 2 ? 800 : 400}"> ${sg(bf)}</tspan></text>`;
			}
			if (ptrAt[id]) s += `<text x="${x}" y="${y - r - (role && v.c ? 13 : 9)}" text-anchor="middle" style="fill:${C("orange")};font-size:11px;font-weight:700;${MONO}">${ptrAt[id].join(", ")}</text>`;
		}
		let y = maxY + 18;
		if (st.queue) {
			s += `<text x="10" y="${y + 13}" style="fill:${C("text-dim")};font-size:11.5px;${FONT}">ключи</text>`;
			st.queue.all.forEach((k, i) => {
				const x = 120 + i * 40, c = i < st.queue.cur ? "green" : i === st.queue.cur ? "orange" : null;
				s += `<rect x="${x}" y="${y}" width="34" height="24" rx="9" style="fill:${c ? `color-mix(in srgb, ${C(c)} 22%, ${C("bg-2")})` : BG};stroke:${c ? C(c) : LINE};stroke-width:1.5"/>`;
				s += `<text x="${x + 17}" y="${y + 12}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:11.5px;font-weight:700;${FONT}">${k}</text>`;
			});
			y += 34;
		}
		if (!sn.roots.length) s += `<text x="${W / 2}" y="${top}" text-anchor="middle" style="fill:${C("text-dim")};font-size:12px;${MONO}">пустое дерево</text>`;
		return `<svg viewBox="0 0 ${W} ${y}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
	}

	return {
		ok: !!MODES[algo], names: Object.keys(MODES), info: MODES[algo], legend: MODES[algo]?.legend ?? [],
		first: () => first(),
		save: opt => opt,
		gen: () => gen(),
		run: opt => { const S = run(opt); RANK = rankOf(S); maxN = Math.max(1, RANK.size); return S; },
		draw: st => draw(st),
		stats: st => algo === "rotate" ? [["поворот", st.rotName.match(/\((\w+)\)/)[1]]]
			: isRB ? [["сравнений", st.cmp], ["поворотов", st.rot]]
			: algo.startsWith("avl") ? [["сравнений", st.cmp], ["поворотов", st.rot]] : [["сравнений", st.cmp]],
	};
}

// ══ связь с движком ══════════════════════════════════════════════════════
const KEY = "tree";
const SKIP = [KEY, "algo", "color", "speed", "start", "title"];
const DYN = ["insert", "remove", "rotate", "avl-insert", "avl-remove", "rb-insert", "rb-remove"];
const mk = spec => { const algo = String(spec[KEY]); return DYN.includes(algo) ? makeDyn({ ...spec, algo }) : make({ ...spec, algo }); };
function steps(spec) {
	const m = mk(spec);
	if (!m.ok) throw new Error(`${KEY}: неизвестный режим «${spec[KEY]}». Есть: ${[...m.names, ...DYN].filter((x, i, a) => a.indexOf(x) === i).join(", ")}`);
	const opt = m.first(SKIP);
	Object.assign(spec, m.save ? m.save(opt) : opt);   // чтобы 🎲 и повторная загрузка знали данные
	const out = m.run(opt);
	for (const s of out) s._m = m;
	return out;
}
const title  = spec => { const m = mk(spec); return m.ok ? { icon: m.info.ico, name: m.info.name } : {}; };
const legend = spec => { const m = mk(spec); return m.ok ? m.legend : []; };
const random = spec => { const m = mk(spec), g = m.gen(); return m.save ? m.save(g) : g; };
const info   = st => ({ stats: st._m.stats(st) });
const stage  = (el, spec, steps, env) => env?.frames ? env.frames(el, steps, st => st._m.draw(st))
	: { draw(st) { el.innerHTML = `<div class="av-custom">${st._m.draw(st)}</div>`; } };

module.exports = { title, steps, stage, info, legend, random };

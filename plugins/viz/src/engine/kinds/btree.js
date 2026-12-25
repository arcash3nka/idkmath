// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД btree — B-дерево по Кормену (ЛЕК10, алгоритмы 1.1–1.3).
//  В конспекте: ```viz ⏎ btree: insert ⏎ d: 2 ⏎ keys: [10, 20, 5] ⏎ key: 6 ⏎ ```
//    btree: search — поиск ключа: в узле ищем первый keys[i] ≥ k, иначе спуск в children[i]
//           insert — вставка в один проход: полный узел (2d − 1 ключей) расщепляется
//                    заранее, на спуске (splitChild), корень — через новый корень
//           remove — удаление: случаи 1 (лист), 2a/2b/2c (внутренний: предшественник,
//                    преемник, слияние), 3a/3b (у сына d − 1 ключей: заимствование, слияние)
//  Ключи:  d — минимальная степень (по умолчанию 2: от 1 до 3 ключей, 2-3-4 дерево)
//          keys — с чего начать (дерево строится вставками без шагов)
//          key — ключ или список ключей
//  Без данных — случайное дерево и случайный ключ; 🎲 — новые.
// ══════════════════════════════════════════════════════════════════════════

const MODES = {
	search: { name: "B-дерево · поиск ключа", ico: "🔎", legend: [["amber", "сравнили"], ["orange", "keys[i] ≥ k"], ["green", "нашли"], ["red", "нет в листе"]] },
	insert: { name: "B-дерево · вставка с расщеплением", ico: "🌱", legend: [["red", "полный узел"], ["orange", "медиана"], ["green", "вставили"], ["sky", "новые узлы y, z"]] },
	remove: { name: "B-дерево · удаление", ico: "✂️", legend: [["red", "удаляемый ключ"], ["orange", "ключ родителя"], ["sky", "заимствуем / сливаем"], ["green", "результат"]] },
};

function make(input) {
	const algo = input.algo;
	const C = c => `var(--arc-${c})`;
	const BG = `color-mix(in srgb, ${C("text")} 8%, ${C("bg-2")})`;
	const LINE = `color-mix(in srgb, ${C("text")} 26%, transparent)`;
	const GLOW = c => c && c !== "green" ? `;filter:drop-shadow(0 0 7px color-mix(in srgb, ${C(c)} 50%, transparent))` : "";
	const FONT = "font-family:var(--font-interface)", MONO = "font-family:var(--font-monospace)";
	const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
	const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
	const pk = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "ключ" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "ключа" : "ключей"}`;
	const list = v => v === undefined || v === null || v === "" ? [] : Array.isArray(v) ? v.map(Number) : String(v).split(/[\s,;]+/).filter(Boolean).map(Number);

	// ── дерево и запись шагов ─────────────────────────────────────────────────
	function engine(t) {
		let uid = 0, root = null;
		const node = leaf => ({ id: `b${uid++}`, keys: [], ch: [], leaf });
		const R = { S: [], quiet: false, cmp: 0, splits: 0, merges: 0, tags: new Set(), queue: null };
		const snap = v => v ? { id: v.id, keys: v.keys.slice(), leaf: v.leaf, ch: v.ch.map(snap) } : null;
		// o: { kr: {id: {i: цвет}}, nr: {id: цвет}, ptr: {id: "x"}, path: [[from, i]] }
		R.push = (text, o = {}) => { if (!R.quiet) R.S.push({ text, tree: snap(root), kr: o.kr ?? {}, nr: o.nr ?? {}, ptr: o.ptr ?? {}, path: o.path ?? [], cmp: R.cmp, splits: R.splits, merges: R.merges, queue: R.queue ? { ...R.queue } : null, t }); };
		const full = v => v.keys.length === 2 * t - 1;
		const kr = (id, idx, c) => ({ [id]: Object.fromEntries([].concat(idx).map(i => [i, c])) });

		// ── поиск ─────────────────────────────────────────────────────────────
		function search(x, k, path) {
			let i = 0;
			const seen = [];
			while (i < x.keys.length && k > x.keys[i]) { R.cmp++; seen.push(`${k} > ${x.keys[i]}`); i++; }
			if (i < x.keys.length) { R.cmp++; seen.push(`${k} ${k === x.keys[i] ? "=" : "<"} ${x.keys[i]}`); }
			const comp = seen.length ? seen.join(", ") : "ключей нет";
			if (i < x.keys.length && k === x.keys[i]) {
				R.push(`Узел [${x.keys.join(", ")}]: ${comp} → i = ${i}, keys[${i}] == ${k} — нашли! Вернуть (узел, ${i}).`, { kr: { [x.id]: { ...Object.fromEntries(Array.from({ length: i }, (_, j) => [j, "amber"])), [i]: "green" } }, nr: { [x.id]: "green" }, path });
				R.tags.add("found");
				return true;
			}
			const kc = { [x.id]: { ...Object.fromEntries(Array.from({ length: i }, (_, j) => [j, "amber"])), ...(i < x.keys.length ? { [i]: "orange" } : {}) } };
			if (x.leaf) {
				R.push(`Узел [${x.keys.join(", ")}]: ${comp} → i = ${i}. Это лист — дальше идти некуда: ключа ${k} в дереве нет (nullptr).`, { kr: kc, nr: { [x.id]: "red" }, path });
				R.tags.add("miss");
				return false;
			}
			R.push(`Узел [${x.keys.join(", ")}]: ${comp} → i = ${i}${i < x.keys.length ? `, keys[${i}] ≠ ${k}` : " (больше всех ключей)"}. Не лист — search(children[${i}]): «читаем с диска» следующий узел.`, { kr: kc, nr: { [x.id]: "orange" }, path: [...path, [x.id, i]] });
			return search(x.ch[i], k, [...path, [x.id, i]]);
		}

		// ── вставка ───────────────────────────────────────────────────────────
		function splitChild(x, i, y) {
			const z = node(y.leaf), med = y.keys[t - 1];
			R.push(`splitChild(${i}): узел y = [${y.keys.join(", ")}] полный (2d − 1 = ${2 * t - 1}). Медиана keys[d − 1] = ${med} уйдёт вверх в родителя.`, { kr: kr(y.id, t - 1, "orange"), nr: { [y.id]: "red" }, ptr: { [y.id]: "y" } });
			z.keys = y.keys.slice(t);
			if (!y.leaf) z.ch = y.ch.slice(t);
			y.keys = y.keys.slice(0, t - 1);
			if (!y.leaf) y.ch = y.ch.slice(0, t);
			x.ch.splice(i + 1, 0, z);
			x.keys.splice(i, 0, med);
			R.splits++; R.tags.add("split");
			R.push(`y оставил первые d − 1 ключей [${y.keys.join(", ")}], новый z взял последние [${z.keys.join(", ")}]${y.leaf ? "" : " и половину ссылок на детей"}; ${med} встал в родителя на позицию ${i}.`, { kr: kr(x.id, i, "orange"), nr: { [y.id]: "sky", [z.id]: "sky" }, ptr: { [y.id]: "y", [z.id]: "z" } });
		}
		function insertNonFull(x, k) {
			if (x.leaf) {
				let i = x.keys.length - 1;
				while (i >= 0 && x.keys[i] > k) { R.cmp++; i--; }
				if (i >= 0) R.cmp++;
				if (x.keys[i] === k) { R.push(`${k} уже есть в листе — дубликаты не вставляем.`, { kr: kr(x.id, i, "orange") }); return; }
				const moved = x.keys.length - 1 - i;
				x.keys.splice(i + 1, 0, k);
				R.tags.add("leaf");
				R.push(`Лист, в нём есть место: ${moved ? `сдвигаем ${pk(moved)} больше ${k} вправо и ` : ""}ставим ${k} на позицию ${i + 1}.`, { kr: kr(x.id, i + 1, "green"), nr: { [x.id]: "green" } });
				return;
			}
			let i = x.keys.length - 1;
			while (i >= 0 && x.keys[i] > k) { R.cmp++; i--; }
			if (i >= 0) R.cmp++;
			if (x.keys[i] === k) { R.push(`${k} уже есть в узле — дубликаты не вставляем.`, { kr: kr(x.id, i, "orange") }); return; }
			i++;
			R.push(`Внутренний узел [${x.keys.join(", ")}]: ${k} идёт в children[${i}] = [${x.ch[i].keys.join(", ")}].`, { nr: { [x.id]: "orange" }, path: [[x.id, i]] });
			if (full(x.ch[i])) {
				R.push(`children[${i}] полный — расщепляем его заранее, пока родитель не полон (однопроходная вставка).`, { nr: { [x.ch[i].id]: "red" }, path: [[x.id, i]] });
				splitChild(x, i, x.ch[i]);
				if (x.keys[i] < k) { R.cmp++; i++; R.push(`keys[${i - 1}] = ${x.keys[i - 1]} < ${k} → идём в правую половину, children[${i}].`, { kr: kr(x.id, i - 1, "amber"), path: [[x.id, i]] }); }
				else { R.cmp++; R.push(`${k} < keys[${i}] = ${x.keys[i]} → остаёмся в левой половине, children[${i}].`, { kr: kr(x.id, i, "amber"), path: [[x.id, i]] }); }
			}
			insertNonFull(x.ch[i], k);
		}
		function insert(k) {
			if (!root) { root = node(true); root.keys.push(k); R.push(`Дерево пустое: создаём корень-лист [${k}].`, { nr: { [root.id]: "green" } }); return; }
			if (full(root)) {
				R.push(`Корень [${root.keys.join(", ")}] полный (2d − 1 = ${2 * t - 1}) — дерево растёт вверх: новый корень s, старый — его единственный сын.`, { nr: { [root.id]: "red" } });
				const s = node(false), old = root;
				s.ch.push(old); root = s;
				splitChild(s, 0, old);
				R.tags.add("rootsplit");
				let i = 0;
				R.cmp++;
				if (s.keys[0] < k) i++;
				R.push(`Высота выросла на 1. ${s.keys[0]} ${i ? "<" : ">"} ${k} → insertNonFull(children[${i}]).`, { kr: kr(s.id, 0, "amber"), nr: { [s.id]: "green" }, path: [[s.id, i]] });
				insertNonFull(s.ch[i], k);
			} else {
				R.push(`Корень [${root.keys.join(", ")}] не полный → insertNonFull(root, ${k}).`, { nr: { [root.id]: "orange" } });
				insertNonFull(root, k);
			}
		}

		// ── удаление (однопроходное: в узле, куда спускаемся, всегда ≥ d ключей) ─
		const maxKey = v => { while (!v.leaf) v = v.ch[v.ch.length - 1]; return v.keys[v.keys.length - 1]; };
		const minKey = v => { while (!v.leaf) v = v.ch[0]; return v.keys[0]; };
		function merge(x, i) {
			const y = x.ch[i], z = x.ch[i + 1], k = x.keys[i];
			R.push(`Слияние: ${k} спускается из родителя, ключи z = [${z.keys.join(", ")}] дописываются в конец y = [${y.keys.join(", ")}]${y.leaf ? "" : " вместе с детьми"}.`, { kr: kr(x.id, i, "orange"), nr: { [y.id]: "sky", [z.id]: "sky" }, ptr: { [y.id]: "y", [z.id]: "z" } });
			y.keys.push(k, ...z.keys);
			if (!y.leaf) y.ch.push(...z.ch);
			x.keys.splice(i, 1); x.ch.splice(i + 1, 1);
			R.merges++; R.tags.add("merge");
			R.push(`z удалён, родитель потерял ключ и ссылку. y = [${y.keys.join(", ")}] — ровно 2d − 1 = ${pk(2 * t - 1)}.`, { nr: { [y.id]: "green" }, ptr: { [y.id]: "y" } });
			if (x === root && x.keys.length === 0) {
				root = y;
				R.tags.add("shrink");
				R.push(`Корень опустел — его единственный сын становится корнем. Высота дерева уменьшилась на 1.`, { nr: { [y.id]: "green" } });
			}
			return y;
		}
		function del(x, k) {
			let i = 0;
			while (i < x.keys.length && k > x.keys[i]) { R.cmp++; i++; }
			if (i < x.keys.length) R.cmp++;
			if (i < x.keys.length && x.keys[i] === k) {
				if (x.leaf) {
					R.push(`Случай 1: ${k} в листе [${x.keys.join(", ")}] — просто удаляем из keys${x === root ? " (лист-корень может опустеть)" : `; в листе ${pk(x.keys.length)} ≥ d, недобора не будет`}.`, { kr: kr(x.id, i, "red"), nr: { [x.id]: "orange" } });
					x.keys.splice(i, 1);
					R.tags.add("c1");
					R.push(`Ключ ${k} удалён: лист [${x.keys.join(", ")}].`, { nr: { [x.id]: "green" } });
					return;
				}
				const y = x.ch[i], z = x.ch[i + 1];
				R.push(`${k} во внутреннем узле [${x.keys.join(", ")}] (keys[${i}]). Смотрим соседних сыновей: y = children[${i}] = [${y.keys.join(", ")}], z = children[${i + 1}] = [${z.keys.join(", ")}].`, { kr: kr(x.id, i, "red"), nr: { [y.id]: "sky", [z.id]: "sky" }, ptr: { [y.id]: "y", [z.id]: "z" } });
				if (y.keys.length >= t) {
					const p = maxKey(y);
					x.keys[i] = p; R.tags.add("c2a");
					R.push(`Случай 2a: в y ${pk(y.keys.length)} ≥ d. Предшественник k′ = ${p} (максимум в поддереве y) встаёт на место ${k}; теперь удаляем ${p} из y.`, { kr: kr(x.id, i, "green"), nr: { [y.id]: "sky" }, ptr: { [y.id]: "y" }, path: [[x.id, i]] });
					return del(y, p);
				}
				if (z.keys.length >= t) {
					const s = minKey(z);
					x.keys[i] = s; R.tags.add("c2b");
					R.push(`Случай 2b: в y только d − 1, а в z ${z.keys.length} ≥ d. Преемник k″ = ${s} (минимум в поддереве z) встаёт на место ${k}; удаляем ${s} из z.`, { kr: kr(x.id, i, "green"), nr: { [z.id]: "sky" }, ptr: { [z.id]: "z" }, path: [[x.id, i + 1]] });
					return del(z, s);
				}
				R.tags.add("c2c");
				R.push(`Случай 2c: и в y, и в z по d − 1 = ${pk(t - 1)} — сливаем ${k} и z в y, затем удаляем ${k} из y.`, { kr: kr(x.id, i, "red"), nr: { [y.id]: "sky", [z.id]: "sky" } });
				const m = merge(x, i);
				return del(m, k);
			}
			if (x.leaf) { R.push(`Лист [${x.keys.join(", ")}], а ${k} не нашёлся — ключа в дереве нет.`, { nr: { [x.id]: "red" } }); R.tags.add("miss"); return; }
			let c = x.ch[i];
			R.push(`${k} нет в узле [${x.keys.join(", ")}] — он в поддереве children[${i}] = [${c.keys.join(", ")}].`, { nr: { [x.id]: "orange" }, path: [[x.id, i]] });
			if (c.keys.length === t - 1) {
				const L = i > 0 ? x.ch[i - 1] : null, Rr = i < x.keys.length ? x.ch[i + 1] : null;
				R.push(`В children[${i}] всего d − 1 = ${pk(t - 1)} — спускаться нельзя, сначала добавим ему ключ (случай 3).`, { nr: { [c.id]: "red" }, path: [[x.id, i]] });
				if (L && L.keys.length >= t) {
					R.tags.add("c3a");
					R.push(`Случай 3a: левый брат [${L.keys.join(", ")}] имеет ≥ d ключей — поворот вправо: ${x.keys[i - 1]} спускается из родителя в начало сына, ${L.keys[L.keys.length - 1]} поднимается из брата в родителя.`, { kr: { ...kr(x.id, i - 1, "orange"), ...kr(L.id, L.keys.length - 1, "sky") }, nr: { [c.id]: "red" } });
					c.keys.unshift(x.keys[i - 1]);
					x.keys[i - 1] = L.keys.pop();
					if (!c.leaf) c.ch.unshift(L.ch.pop());
					R.push(`Теперь children[${i}] = [${c.keys.join(", ")}] — можно спускаться.`, { kr: { ...kr(x.id, i - 1, "green"), ...kr(c.id, 0, "green") }, path: [[x.id, i]] });
				} else if (Rr && Rr.keys.length >= t) {
					R.tags.add("c3a");
					R.push(`Случай 3a: правый брат [${Rr.keys.join(", ")}] имеет ≥ d ключей — поворот влево: ${x.keys[i]} спускается из родителя в конец сына, ${Rr.keys[0]} поднимается из брата в родителя.`, { kr: { ...kr(x.id, i, "orange"), ...kr(Rr.id, 0, "sky") }, nr: { [c.id]: "red" } });
					c.keys.push(x.keys[i]);
					x.keys[i] = Rr.keys.shift();
					if (!c.leaf) c.ch.push(Rr.ch.shift());
					R.push(`Теперь children[${i}] = [${c.keys.join(", ")}] — можно спускаться.`, { kr: { ...kr(x.id, i, "green"), ...kr(c.id, c.keys.length - 1, "green") }, path: [[x.id, i]] });
				} else {
					R.tags.add("c3b");
					R.push(`Случай 3b: у ${L && Rr ? "обоих братьев" : "брата"} тоже d − 1 ключей — сливаем children[${i}] с ${Rr ? "правым" : "левым"} братом через ключ родителя.`, { nr: { [c.id]: "red", [(Rr ?? L).id]: "sky" } });
					c = Rr ? merge(x, i) : merge(x, i - 1);
				}
			}
			return del(c, k);
		}
		function remove(k) {
			if (!root || (!root.keys.length)) { R.push(`Дерево пустое.`); return; }
			R.push(`Удаляем ${k}: идём от корня вниз за один проход. В узел, куда спускаемся, должно быть хотя бы d = ${t} ключей.`, { nr: { [root.id]: "orange" } });
			del(root, k);
			if (root.keys.length === 0 && root.leaf) R.push(`Дерево опустело.`);
		}

		return {
			R, insert, remove,
			search(k) { if (!root) { R.push("Дерево пустое — ключа нет."); return; } R.push(`Ищем ${k}, начиная с корня x = root.`, { nr: { [root.id]: "orange" } }); search(root, k, []); },
			has: k => { let x = root; while (x) { let i = 0; while (i < x.keys.length && k > x.keys[i]) i++; if (x.keys[i] === k) return true; if (x.leaf) return false; x = x.ch[i]; } return false; },
			keys: () => { const out = []; const go = v => { if (!v) return; v.keys.forEach((k, i) => { if (!v.leaf) go(v.ch[i]); out.push(k); }); if (!v.leaf) go(v.ch[v.keys.length]); }; go(root); return out; },
			root: () => root,
		};
	}

	function run({ d, keys, key }) {
		const E = engine(d);
		E.R.quiet = true;
		for (const k of keys) if (!E.has(k)) E.insert(k);
		E.R.quiet = false; E.R.tags.clear(); E.R.cmp = 0; E.R.splits = 0; E.R.merges = 0;
		const ks = list(key);
		const verb = { search: "Ищем", insert: "Вставляем", remove: "Удаляем" }[algo];
		E.R.push(`B-дерево с минимальной степенью d = ${d}: в узле от ${d - 1} до ${pk(2 * d - 1)} (у корня — от 1). ${verb}: ${ks.join(", ")}.`);
		ks.forEach((k, i) => { E.R.queue = ks.length > 1 ? { all: ks, cur: i } : null; E[algo](k); });
		E.R.queue = ks.length > 1 ? { all: ks, cur: ks.length } : null;
		if (algo !== "search") E.R.push(`Готово. Ключи по порядку: ${E.keys().join(", ") || "—"}. Все листья на одном уровне.`);
		E.R.S.tags = E.R.tags;
		return E.R.S;
	}

	function gen(d0) {
		const d = d0 ?? 2;
		const pool = n => shuffle(Array.from({ length: 60 }, (_, i) => i + 1)).slice(0, n);
		const want = { search: () => true, insert: t => t.has("split"), remove: t => (t.has("c3a") || t.has("c3b")) && (t.has("c2a") || t.has("c2b") || t.has("c2c") || Math.random() < 0.3) }[algo];
		let best;
		for (let a = 0; a < 80; a++) {
			const n = algo === "insert" ? rint(7, 10) : rint(12, 16);
			const ks = pool(n + 2), keys = ks.slice(0, n);
			let key;
			if (algo === "search") key = Math.random() < 0.7 ? keys[rint(0, n - 1)] : ks[n];
			else if (algo === "insert") key = ks.slice(n, n + 2);
			else key = keys[rint(0, n - 1)];
			best = { d, keys, key };
			if (want(run(best).tags)) break;
		}
		return best;
	}
	function first() {
		const d = Math.max(2, Math.floor(Number(input.d ?? input.t) || 2));
		if (input.keys === undefined && input.key === undefined) return gen(d);
		const keys = list(input.keys);
		let key = input.key;
		if (key === undefined) key = algo === "insert" ? (() => { let k; do k = rint(1, 60); while (keys.includes(k)); return k; })() : keys[rint(0, Math.max(0, keys.length - 1))] ?? 1;
		return { d, keys, key };
	}

	// ── рисунок ───────────────────────────────────────────────────────────────
	const CW = 30, KH = 28, GAP = 18, DY = 76;
	function draw(st) {
		let s = "";
		const pos = {};
		let cursor = 0, depth = 0;
		// раскладка: листья слева направо, родитель — над серединой детей
		const lay = (v, d) => {
			depth = Math.max(depth, d);
			const w = Math.max(1, v.keys.length) * CW;
			if (v.leaf || !v.ch.length) { pos[v.id] = { x: cursor, y: d * DY, w }; cursor += w + GAP; return; }
			v.ch.forEach(c => lay(c, d + 1));
			const a = pos[v.ch[0].id], b = pos[v.ch[v.ch.length - 1].id];
			const mid = (a.x + b.x + b.w) / 2;
			pos[v.id] = { x: mid - w / 2, y: d * DY, w };
		};
		const top = 30;
		if (st.tree) lay(st.tree, 0);
		const onPath = new Set(st.path.map(([id, i]) => `${id}:${i}`));
		const edges = v => {
			if (!v || v.leaf) return;
			const p = pos[v.id];
			v.ch.forEach((c, i) => {
				const q = pos[c.id], hot = onPath.has(`${v.id}:${i}`);
				s += `<line x1="${p.x + i * CW}" y1="${top + p.y + KH}" x2="${q.x + q.w / 2}" y2="${top + q.y}" style="stroke:${hot ? C("amber") : LINE};stroke-width:${hot ? 3 : 2};stroke-linecap:round${hot ? GLOW("amber") : ""}"/>`;
				edges(c);
			});
		};
		edges(st.tree);
		const nodes = v => {
			if (!v) return;
			const p = pos[v.id], role = st.nr[v.id], x = p.x, y = top + p.y;
			if (role) s += `<rect x="${x - 4}" y="${y - 4}" width="${p.w + 8}" height="${KH + 8}" rx="12" style="fill:none;stroke:${C(role)};stroke-width:2.4${GLOW(role)}"/>`;
			s += `<rect x="${x}" y="${y}" width="${p.w}" height="${KH}" rx="9" style="fill:${BG};stroke:${LINE};stroke-width:1.5"/>`;
			v.keys.forEach((k, i) => {
				const c = st.kr[v.id]?.[i];
				if (c) s += `<rect x="${x + i * CW + 2}" y="${y + 2}" width="${CW - 4}" height="${KH - 4}" rx="7" style="fill:color-mix(in srgb, ${C(c)} 36%, ${C("bg-2")});stroke:${C(c)};stroke-width:1.4"/>`;
				if (i) s += `<line x1="${x + i * CW}" y1="${y + 5}" x2="${x + i * CW}" y2="${y + KH - 5}" style="stroke:${LINE};stroke-width:1"/>`;
				s += `<text x="${x + i * CW + CW / 2}" y="${y + KH / 2}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:${String(k).length > 2 ? 10.5 : 12.5}px;font-weight:800;${FONT}">${k}</text>`;
			});
			if (!v.keys.length) s += `<text x="${x + p.w / 2}" y="${y + KH / 2}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text-dim")};font-size:11px;${MONO}">∅</text>`;
			if (st.ptr[v.id]) s += `<text x="${x + p.w / 2}" y="${y - 10}" text-anchor="middle" style="fill:${C("orange")};font-size:11px;font-weight:700;${MONO}">${st.ptr[v.id]}</text>`;
			v.ch.forEach(nodes);
		};
		nodes(st.tree);
		if (!st.tree) s += `<text x="0" y="${top + 14}" style="fill:${C("text-dim")};font-size:12px;${MONO}">пустое дерево</text>`;
		let y = top + depth * DY + KH + 26;
		if (st.queue) {
			const x0 = Math.max(0, cursor / 2 - st.queue.all.length * 20);
			st.queue.all.forEach((k, i) => {
				const x = x0 + i * 40, c = i < st.queue.cur ? "green" : i === st.queue.cur ? "orange" : null;
				s += `<rect x="${x}" y="${y}" width="34" height="24" rx="9" style="fill:${c ? `color-mix(in srgb, ${C(c)} 22%, ${C("bg-2")})` : BG};stroke:${c ? C(c) : LINE};stroke-width:1.5"/>`;
				s += `<text x="${x + 17}" y="${y + 12}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:11.5px;font-weight:700;${FONT}">${k}</text>`;
			});
			y += 32;
		}
		return `<svg viewBox="-10 0 ${Math.max(cursor, 200) + 20} ${y}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
	}

	return {
		ok: !!MODES[algo], names: Object.keys(MODES), info: MODES[algo], legend: MODES[algo]?.legend ?? [],
		first, gen: () => gen(Math.max(2, Math.floor(Number(input.d ?? input.t) || 2))), run, draw,
		stats: st => algo === "search" ? [["сравнений", st.cmp]] : [["d", st.t], ["расщеплений", st.splits], ...(algo === "remove" ? [["слияний", st.merges]] : [])],
	};
}

// ══ связь с движком ══════════════════════════════════════════════════════
const KEY = "btree";
const mk = spec => make({ ...spec, algo: String(spec[KEY]) });
function steps(spec) {
	const m = mk(spec);
	if (!m.ok) throw new Error(`${KEY}: неизвестный режим «${spec[KEY]}». Есть: ${m.names.join(", ")}`);
	const opt = m.first();
	Object.assign(spec, opt);   // чтобы 🎲 и повторная загрузка знали данные
	const out = m.run(opt);
	for (const s of out) s._m = m;
	return out;
}
const title  = spec => { const m = mk(spec); return m.ok ? { icon: m.info.ico, name: m.info.name } : {}; };
const legend = spec => { const m = mk(spec); return m.ok ? m.legend : []; };
const random = spec => mk(spec).gen();
const info   = st => ({ stats: st._m.stats(st) });
const stage  = (el, spec, steps, env) => env?.frames ? env.frames(el, steps, st => st._m.draw(st))
	: { draw(st) { el.innerHTML = `<div class="av-custom">${st._m.draw(st)}</div>`; } };

module.exports = { title, steps, stage, info, legend, random };

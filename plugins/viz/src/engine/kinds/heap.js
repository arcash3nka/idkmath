// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД heap — перенос heap-viz.js в новый плеер.
//  В конспекте: ```viz ⏎ heap: sort ⏎ data: [4, 1, 6, 7, 3, 5, 0] ⏎ view: both ⏎ ```
//  heap:  index   { data }               как дерево лежит в массиве: l = 2i + 1, r = 2i + 2, p = (i − 1) / 2
//         heapify { data, i, size }      просеивание вниз одного узла (Алгоритм 1.1)
//         build   { data }               построение пирамиды снизу вверх (Алгоритм 1.2)
//         sort    { data, view }         пирамидальная сортировка целиком (Алгоритм 2.1)
//  view:  "both" (по умолчанию) — дерево + массив, "tree" — только дерево, "array" — только массив.
//  Шаги повторяют код ЛЕК07: те же индексы, строгое «>» при сравнении, два отдельных if.
//  Шаги и рисунок кадра — те же, что в heap-viz.js (повторяют код лекций).
// ══════════════════════════════════════════════════════════════════════════

function make(input) {
	const algo = input?.algo ?? "sort";
	const view = input?.view ?? "both";
	const C = c => `var(--arc-${c})`;
	// новый стиль: мягкая заливка, свечение активных, скругления — как столбики sort
	const BG = `color-mix(in srgb, ${C("text")} 8%, ${C("bg-2")})`;
	const LINE = `color-mix(in srgb, ${C("text")} 26%, transparent)`;
	const GLOW = c => c && c !== "green" ? `;filter:drop-shadow(0 0 7px color-mix(in srgb, ${C(c)} 50%, transparent))` : "";
	const FONT = "font-family:var(--font-interface)", MONO = "font-family:var(--font-monospace)";
	const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

	const MODES = {
		index:   { name: "Пирамида в массиве · индексы детей и родителя", ico: "🗂️", legend: [["orange", "узел i"], ["sky", "дети 2i+1, 2i+2"], ["lavender", "родитель (i−1)/2"]] },
		heapify: { name: "heapify · просеивание вниз", ico: "⬇️", legend: [["orange", "просеиваемый"], ["amber", "сравниваем"], ["teal", "largest"], ["green", "на месте"]] },
		build:   { name: "buildHeap · построение пирамиды", ico: "🏗️", legend: [["orange", "просеиваемый"], ["amber", "сравниваем"], ["teal", "largest"], ["sky", "уже пирамида"]] },
		sort:    { name: "Пирамидальная сортировка (heapSort)", ico: "🔺", legend: [["orange", "просеиваемый"], ["amber", "сравниваем"], ["teal", "largest"], ["green", "отсортировано"]] },
	};
	if (view === "array") MODES.sort.name += " · массив";
	if (view === "tree") MODES.sort.name += " · дерево";

	// ── шаги ──────────────────────────────────────────────────────────────────
	// шаг: { text, a, size, roles {i: цвет}, up [[i, j]] — дуги родитель→ребёнок, sw [i, j] — обмен, cmp, swp }
	function makeRunner() {
		const S = [];
		let cmp = 0, swp = 0;
		const snap = (a, size, extra) => S.push({ a: a.slice(), size, cmp, swp, ...extra });
		function heapify(a, i, size, base = {}) {
			let pre = `heapify(${i}, ${size}), просеиваем ${a[i]}. `;
			for (;;) {
				const l = 2 * i + 1, r = 2 * i + 2;
				let largest = i;
				const parts = [], roles = { ...base, [i]: "orange" }, up = [];
				if (l < size) { cmp++; roles[l] = "amber"; up.push([i, l]); if (a[l] > a[largest]) { largest = l; parts.push(`a[l] = ${a[l]} > ${a[i]} → largest = l = ${l}`); } else parts.push(`a[l] = ${a[l]} не больше ${a[i]}`); }
				if (r < size) { cmp++; roles[r] = "amber"; up.push([i, r]); const was = a[largest]; if (a[r] > a[largest]) { largest = r; parts.push(`a[r] = ${a[r]} > ${was} → largest = r = ${r}`); } else parts.push(`a[r] = ${a[r]} не больше ${was}`); }
				if (l >= size) {
					snap(a, size, { text: `${pre}l = ${l} ≥ size — у узла ${i} нет детей, это лист. Стоп.`, roles: { ...base, [i]: "green" } });
					return;
				}
				if (largest !== i) roles[largest] = "teal";
				snap(a, size, { text: `${pre}i = ${i}, l = ${l}${r < size ? `, r = ${r}` : " (r за границей)"}: ${parts.join("; ")}.`, roles, up });
				if (largest === i) {
					snap(a, size, { text: `largest = i — ${a[i]} не меньше детей, свойство пирамиды восстановлено. Стоп.`, roles: { ...base, [i]: "green" } });
					return;
				}
				pre = "";
				[a[i], a[largest]] = [a[largest], a[i]];
				swp++;
				snap(a, size, { text: `swap(a[${i}], a[${largest}]): ${a[i]} поднимается, ${a[largest]} спускается; i = ${largest}.`, roles: { ...base, [i]: "teal", [largest]: "orange" }, sw: [i, largest] });
				i = largest;
			}
		}
		return { S, heapify, snap, stat: () => ({ cmp, swp }), bump: () => { swp++; } };
	}

	const RUN = {
		index({ data }) {
			const S = [], n = data.length;
			S.push({ a: data, size: n, text: `Узлы нумеруются по уровням слева направо — в этом порядке и лежат в массиве. Корень — a[0].`, roles: {} });
			for (let i = 0; i < n; i++) {
				const l = 2 * i + 1, r = 2 * i + 2, p = Math.floor((i - 1) / 2), roles = { [i]: "orange" }, up = [], bits = [];
				if (i > 0) { roles[p] = "lavender"; bits.push(`родитель (${i} − 1) / 2 = ${p} → ${data[p]}`); }
				else bits.push("корень, родителя нет");
				if (l < n) { roles[l] = "sky"; up.push([i, l]); bits.push(`l = 2·${i} + 1 = ${l} → ${data[l]}`); }
				if (r < n) { roles[r] = "sky"; up.push([i, r]); bits.push(`r = 2·${i} + 2 = ${r} → ${data[r]}`); }
				if (l >= n) bits.push(`l = ${l} ≥ n — лист`);
				S.push({ a: data, size: n, text: `i = ${i} (${data[i]}): ${bits.join("; ")}.`, roles, up });
			}
			S.push({ a: data, size: n, text: `Листья — индексы с ⌊n/2⌋ = ${Math.floor(n / 2)} до ${n - 1}: у них 2i + 1 ≥ n.`, roles: Object.fromEntries(data.map((_, i) => [i, i >= Math.floor(n / 2) ? "sky" : null]).filter(([, c]) => c)) });
			return S;
		},
		heapify({ data, i = 0, size }) {
			const R = makeRunner(), a = data.slice(), n = size ?? a.length;
			R.heapify(a, i, n);
			R.snap(a, n, { text: `Готово: ${a.slice(0, n).join(", ")}. Спуск занял не больше высоты дерева ⌊log₂ ${n}⌋ = ${Math.floor(Math.log2(n))} уровней.`, roles: {} });
			return R.S;
		},
		build({ data }) {
			const R = makeRunner(), a = data.slice(), n = a.length, heaps = {};
			R.snap(a, n, { text: `n = ${n}. Индексы ${Math.floor(n / 2)}…${n - 1} — листья, они уже пирамиды из одного элемента. Начинаем с ⌊n/2⌋ − 1 = ${Math.floor(n / 2) - 1}.`, roles: Object.fromEntries(a.map((_, k) => [k, k >= Math.floor(n / 2) ? "sky" : null]).filter(([, c]) => c)) });
			for (let k = Math.floor(n / 2); k < n; k++) heaps[k] = "sky";
			for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
				R.heapify(a, i, n, { ...heaps });
				const sub = [i], q = [i];
				while (q.length) { const v = q.shift(); for (const c of [2 * v + 1, 2 * v + 2]) if (c < n) { sub.push(c); q.push(c); } }
				for (const v of sub) heaps[v] = "sky";
			}
			R.snap(a, n, { text: `Пирамида построена: [${a.join(", ")}]. В корне максимум ${a[0]}.`, roles: { 0: "green" } });
			return R.S;
		},
		sort({ data }) {
			const R = makeRunner(), a = data.slice(), n = a.length;
			R.snap(a, n, { text: `Шаг 1 — buildHeap: превращаем [${a.join(", ")}] в max-пирамиду, начиная с i = ${Math.floor(n / 2) - 1}.`, roles: {} });
			for (let i = Math.floor(n / 2) - 1; i >= 0; i--) R.heapify(a, i, n);
			R.snap(a, n, { text: `Пирамида построена: [${a.join(", ")}]. Шаг 2 — n − 1 раз снимаем максимум с вершины.`, roles: { 0: "green" } });
			for (let i = n - 1; i > 0; i--) {
				const done = Object.fromEntries(Array.from({ length: n - i - 1 }, (_, k) => [i + 1 + k, "green"]));
				[a[0], a[i]] = [a[i], a[0]];
				R.bump();
				R.snap(a, i + 1, { text: `swap(a[0], a[${i}]): максимум ${a[i]} уходит в конец, на вершину встаёт ${a[0]}.`, roles: { ...done, 0: "orange", [i]: "green" }, sw: [0, i] });
				R.snap(a, i, { text: `size = ${i}: a[${i}] = ${a[i]} отрезан — теперь он в отсортированной части. Чиним вершину: heapify(0, ${i}).`, roles: { ...done, [i]: "green", 0: "orange" } });
				R.heapify(a, 0, i, { ...done, [i]: "green" });
			}
			R.snap(a, 0, { text: `Готово: [${a.join(", ")}].`, roles: Object.fromEntries(a.map((_, k) => [k, "green"])) });
			return R.S;
		},
	};

	// ── отрисовка ─────────────────────────────────────────────────────────────
	const W = 600;
	const nodeFill = c => c ? `color-mix(in srgb, ${C(c)} ${c === "orange" || c === "teal" ? 42 : 26}%, ${C("bg-2")})` : BG;
	const nodeGlow = c => c === "orange" || c === "teal" || c === "amber" ? GLOW(c) : "";
	const txt = (x, y, s, c = "text", size = 12, extra = "") =>
		`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${C(c)};font-size:${size}px;font-weight:700;${FONT};${extra}">${s}</text>`;

	function drawTree(st, top) {
		const n = st.a.length, depth = Math.floor(Math.log2(Math.max(n, 1))), dy = 56;
		const r = n > 15 ? 14 : 18;
		const P = i => { const d = Math.floor(Math.log2(i + 1)), k = i - (2 ** d - 1); return [W * (k + 0.5) / 2 ** d, top + d * dy]; };
		const hot = new Set((st.up ?? []).map(([p, c]) => c)), sw = st.sw ?? [];
		let s = "";
		for (let i = 1; i < n; i++) {
			const p = Math.floor((i - 1) / 2), [x1, y1] = P(p), [x2, y2] = P(i), cut = i >= st.size;
			const isSw = sw.includes(i) && sw.includes(p);
			const col = isSw ? C("orange") : hot.has(i) ? C("amber") : LINE;
			s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${col};stroke-width:${isSw || hot.has(i) ? 3 : 2};stroke-linecap:round;${cut ? "stroke-dasharray:4 4;opacity:.45" : ""}"/>`;
		}
		for (let i = 0; i < n; i++) {
			const [x, y] = P(i), c = st.roles?.[i], cut = i >= st.size;
			s += `<circle cx="${x}" cy="${y}" r="${r}" style="fill:${nodeFill(c)};stroke:${c ? C(c) : LINE};stroke-width:2;${cut && c !== "green" ? "opacity:.4" : ""}${cut ? ";stroke-dasharray:3 3" : ""}${nodeGlow(c)}"/>`;
			s += txt(x, y, st.a[i], "text", n > 15 ? 11.5 : 13);
			s += `<text x="${x}" y="${y + r + 9}" text-anchor="middle" style="fill:${C("text-dim")};font-size:9px;${MONO}">${i}</text>`;
		}
		if (sw.length === 2 && sw[0] === 0 && sw[1] !== 1 && sw[1] !== 2) {
			const [x1, y1] = P(sw[0]), [x2, y2] = P(sw[1]);
			s += `<path d="M${x1 + r},${y1} Q${(x1 + x2) / 2 + 60},${(y1 + y2) / 2} ${x2 + r - 2},${y2 - r + 4}" style="fill:none;stroke:${C("orange")};stroke-width:2;stroke-dasharray:6 4"/>`;
		}
		return { s, h: top + depth * dy + r + 10 };
	}

	function drawArray(st, top, big) {
		const n = st.a.length, w = Math.min(big ? 50 : 44, (W - 40) / n - 4), x0 = (W - n * (w + 4) + 4) / 2;
		const X = i => x0 + i * (w + 4) + w / 2;
		const arcTop = top + 26;
		let s = "";
		// дуги «родитель → ребёнок» над массивом
		for (const [p, c] of st.up ?? []) {
			const h = 10 + Math.min(22, (c - p) * 3);
			s += `<path d="M${X(p)},${arcTop} C${X(p)},${arcTop - h} ${X(c)},${arcTop - h} ${X(c)},${arcTop}" style="fill:none;stroke:${C("amber")};stroke-width:2;stroke-linecap:round"/>`;
		}
		const y = arcTop + 2;
		for (let i = 0; i < n; i++) {
			const c = st.roles?.[i], x = x0 + i * (w + 4);
			s += `<rect x="${x}" y="${y}" width="${w}" height="30" rx="9" style="fill:${nodeFill(c)};stroke:${c ? C(c) : LINE};stroke-width:${c ? 1.8 : 1.5}${nodeGlow(c)}"/>`;
			s += txt(x + w / 2, y + 15, st.a[i], i >= st.size && c !== "green" ? "text-dim" : "text", 12);
			s += `<text x="${x + w / 2}" y="${y + 42}" text-anchor="middle" style="fill:${C("text-dim")};font-size:10px;${MONO}">${i}</text>`;
		}
		if (st.size > 0 && st.size < n) {
			const bx = x0 + st.size * (w + 4) - 2;
			s += `<line x1="${bx}" y1="${y - 6}" x2="${bx}" y2="${y + 36}" style="stroke:${C("text")};stroke-width:2.5"/>`;
			s += `<text x="${bx - 4}" y="${y - 10}" text-anchor="end" style="fill:${C("text-dim")};font-size:10px;${FONT}">пирамида, size = ${st.size}</text>`;
			s += `<text x="${bx + 4}" y="${y - 10}" style="fill:${C("green")};font-size:10px;${FONT}">отсортировано</text>`;
		}
		let h = y + 48;
		if (st.sw) {
			const [i, j] = st.sw, yy = y + 50;
			s += `<path d="M${X(i)},${y + 46} C${X(i)},${yy + 16} ${X(j)},${yy + 16} ${X(j)},${y + 46}" style="fill:none;stroke:${C("orange")};stroke-width:2"/>`;
			s += txt((X(i) + X(j)) / 2, yy + 22, "swap", "orange", 10.5);
			h = yy + 32;
		}
		return { s, h: Math.max(h, y + 70) };
	}

	function draw(st) {
		let s = "", h = 0;
		if (view !== "array" || algo !== "sort") {
			const t = drawTree(st, 24);
			s += t.s; h = t.h;
		}
		if (view !== "tree" || algo !== "sort") {
			const a = drawArray(st, h + (h ? 8 : 18), view === "array");
			s += a.s; h = a.h;
		}
		return `<svg viewBox="0 0 ${W} ${h + 4}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
	}
	const gen = () => {
		const data = Array.from({ length: rint(7, 12) }, () => rint(1, 70));
		if (algo !== "heapify") return { data };
		// корень испорчен, поддеревья — пирамиды
		const h = data.slice();
		for (let i = Math.floor(h.length / 2) - 1; i >= 0; i--) { let k = i; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < h.length && h[l] > h[m]) m = l; if (r < h.length && h[r] > h[m]) m = r; if (m === k) break; [h[k], h[m]] = [h[m], h[k]]; k = m; } }
		h[0] = rint(0, 5);
		return { data: h, i: 0 };
	};


	return {
		ok: !!MODES[algo], names: Object.keys(MODES), info: MODES[algo], legend: MODES[algo]?.legend ?? [],
		first: () => input?.data ? { data: input.data, i: input.i, size: input.size } : gen(),
		gen: () => gen(),
		run: opt => RUN[algo](opt),
		draw: st => draw(st),
		stats: st => st.cmp !== undefined ? [["сравнений", st.cmp], ["обменов", st.swp]] : [],
	};
}

// ══ связь с движком ══════════════════════════════════════════════════════
const KEY = "heap";
const SKIP = [KEY, "algo", "color", "speed", "start", "title"];
const mk = spec => make({ ...spec, algo: String(spec[KEY]) });
function steps(spec) {
	const m = mk(spec);
	if (!m.ok) throw new Error(`${KEY}: неизвестный режим «${spec[KEY]}». Есть: ${m.names.join(", ")}`);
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

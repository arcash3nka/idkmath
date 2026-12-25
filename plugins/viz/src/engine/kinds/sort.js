// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД sort — пошаговые сортировки. В конспекте:
//      ```viz
//      sort: merge
//      data: [5, 2, 4, 7, 1, 3, 2, 6]
//      ```
//  sort: selection · bubble · insertion · merge · quick · timsort
//        minrun (n: 1000) · runs (data, minrun) · stack (data — длины run)
//        tsmerge (data, split, gallop) · gallop (data — отсортированный, key)
//  data — необязательно: без него случайный массив; кнопка 🎲 — новый.
//  Шаги — те же, что в sort-viz.js (повторяют код ЛЕК03, ЛЕК04).
// ══════════════════════════════════════════════════════════════════════════

const rnd = (n = 8) => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 19));
function rndRuns(n = 16) {
	const out = [];
	while (out.length < n) {
		const len = Math.min(n - out.length, 2 + Math.floor(Math.random() * 5)), kind = Math.random();
		let v = 1 + Math.floor(Math.random() * 12);
		for (let i = 0; i < len; i++) {
			out.push(v);
			v = kind < 0.4 ? v + 1 + Math.floor(Math.random() * 3) : kind < 0.7 ? Math.max(1, v - 1 - Math.floor(Math.random() * 3)) : 1 + Math.floor(Math.random() * 25);
		}
	}
	return out;
}
const sortedRun = len => { const r = []; let v = 1 + Math.floor(Math.random() * 6); for (let i = 0; i < len; i++) { r.push(v); v += 1 + Math.floor(Math.random() * 4); } return r; };
// 🎲 — случайные данные своего вида для каждого режима
const GEN = {
	timsort: () => ({ data: rndRuns(16) }),
	runs:    () => ({ data: rndRuns(16) }),
	minrun:  () => ({ n: 64 + Math.floor(Math.random() * 4000) }),
	stack:   () => ({ data: Array.from({ length: 7 }, () => 4 + Math.floor(Math.random() * 60)) }),
	tsmerge: () => { const l1 = 4 + Math.floor(Math.random() * 5), l2 = 4 + Math.floor(Math.random() * 5); return { data: [...sortedRun(l1), ...sortedRun(l2)], split: l1 }; },
	gallop:  () => { const d = sortedRun(16); return { data: d, key: d[0] + Math.floor(Math.random() * (d[15] - d[0] + 3)) }; },
};

const ALGO = {
	selection: { name: "Сортировка выбором",          ico: "🎯", moves: "обменов" },
	bubble:    { name: "Пузырьковая сортировка",      ico: "🫧", moves: "обменов" },
	insertion: { name: "Сортировка вставками",        ico: "🃏", moves: "сдвигов" },
	merge:     { name: "Сортировка слиянием",         ico: "🔀", moves: "записей" },
	quick:     { name: "Быстрая сортировка (Ломуто)", ico: "⚡", moves: "обменов" },
	timsort:   { name: "Timsort",                     ico: "🧩", moves: "перемещений" },
	minrun:    { name: "Timsort · minrun: 6 старших бит", ico: "🔢", moves: "сдвигов" },
	runs:      { name: "Timsort · поиск run и добивание до minrun", ico: "🧱", moves: "перемещений" },
	stack:     { name: "Timsort · стек run и правила слияния", ico: "📚", moves: "слияний" },
	tsmerge:   { name: "Timsort · слияние двух run", ico: "🔀", moves: "перемещений" },
	gallop:    { name: "Timsort · галоп: экспоненциальный + бинарный поиск", ico: "🐎", moves: "—" },
};
// роль столбика → цвет; роль подсветки отрезка → цвет
const BAR  = { cmp: "amber", min: "pink", key: "pink", swap: "red", shift: "amber", pivot: "purple", write: "teal", done: "green" };
const PART = { range: "orange", left: "blue", right: "teal", merged: "green", rest: "gray", sorted: "green", le: "blue", gt: "orange" };
const LEGEND = {
	selection: [["min", "минимум"], ["cmp", "сравниваем"], ["swap", "обмен"], ["done", "на месте"]],
	bubble:    [["cmp", "сравниваем"], ["swap", "обмен"], ["done", "на месте"]],
	insertion: [["key", "key"], ["shift", "сдвигаем"], ["cmp", "сравниваем"], ["done", "готово"]],
	merge:     [["write", "записали"], ["left", "left"], ["right", "right"], ["done", "готово"]],
	quick:     [["pivot", "опорный"], ["cmp", "сравниваем"], ["swap", "обмен"], ["done", "на месте"]],
	timsort:   [["range", "текущий run"], ["left", "run в стеке"], ["key", "вставляем"], ["write", "записали"], ["done", "уже на месте"]],
	minrun:    [["key", "младший бит"], ["done", "6 старших бит"], ["cmp", "срезанные биты"]],
	runs:      [["range", "текущий run"], ["left", "готовые run"], ["key", "вставляем"], ["cmp", "место вставки"]],
	stack:     [["key", "новый run"], ["swap", "сливаем"], ["done", "правила выполнены"]],
	tsmerge:   [["left", "левый run"], ["right", "правый run"], ["done", "уже на месте"], ["write", "записали"]],
	gallop:    [["cmp", "проба"], ["range", "где ищем"], ["key", "место key"]],
};

function recorder(a0) {
	const a = a0.slice(), steps = [], done = new Set();
	let cmp = 0, mv = 0;
	return {
		a, steps, done,
		cmp: () => ++cmp, mv: () => ++mv,
		snap: (text, o = {}) => steps.push({ a: a.slice(), text, done: new Set(done), cmp, mv, ...o }),
		all: () => a.forEach((_, i) => done.add(i)),
	};
}
const sw = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };

const RUN = {
	// ЛЕК03, Алгоритм 2.1
	selection(a0) {
		const R = recorder(a0), a = R.a, n = a.length;
		R.snap("Исходный массив. На каждом шаге ищем минимум в неотсортированной части и ставим его в её начало.");
		for (let i = 0; i < n - 1; i++) {
			let m = i;
			R.snap(`i = ${i}: ищем минимум в a[${i}..${n - 1}], пока это a[${i}] = ${a[i]}`, { mark: { [i]: "min" }, ptr: { i, min: m }, parts: [[i, n - 1, "range"]] });
			for (let j = i + 1; j < n; j++) {
				R.cmp();
				const less = a[j] < a[m];
				R.snap(`a[${j}] = ${a[j]} ${less ? "<" : "≥"} a[${m}] = ${a[m]}${less ? " → новый минимум" : ""}`,
					{ mark: less ? { [m]: "cmp", [j]: "min" } : { [m]: "min", [j]: "cmp" }, ptr: { i, j, min: less ? j : m }, parts: [[i, n - 1, "range"]] });
				if (less) m = j;
			}
			R.done.add(i);
			if (m !== i) { sw(a, i, m); R.mv(); R.snap(`меняем a[${i}] и a[${m}]: ${a[i]} встаёт на место ${i}`, { mark: { [i]: "swap", [m]: "swap" }, ptr: { i, min: m } }); }
			else R.snap(`минимум a[${i}] = ${a[i]} уже на своём месте — обмен не нужен`, { ptr: { i } });
		}
		R.all();
		R.snap("Готово: последний элемент встал на место сам.");
		return R.steps;
	},

	// ЛЕК03, Алгоритм 4.1: проходы справа налево, меньшие «всплывают» в начало
	bubble(a0) {
		const R = recorder(a0), a = R.a, n = a.length;
		R.snap("Исходный массив. Проходим справа налево и меняем соседей, стоящих не по порядку.");
		for (let i = 0; i < n - 1; i++) {
			let swapped = false;
			R.snap(`проход i = ${i}: j идёт от ${n - 1} до ${i + 1}`, { parts: [[i, n - 1, "range"]] });
			for (let j = n - 1; j > i; j--) {
				R.cmp();
				const bad = a[j - 1] > a[j];
				R.snap(`a[${j - 1}] = ${a[j - 1]} ${bad ? ">" : "≤"} a[${j}] = ${a[j]}${bad ? " → не по порядку" : ""}`, { mark: { [j - 1]: "cmp", [j]: "cmp" }, ptr: { j }, parts: [[i, n - 1, "range"]] });
				if (bad) { sw(a, j - 1, j); R.mv(); swapped = true; R.snap(`меняем: ${a[j - 1]} ⇄ ${a[j]}`, { mark: { [j - 1]: "swap", [j]: "swap" }, ptr: { j }, parts: [[i, n - 1, "range"]] }); }
			}
			R.done.add(i);
			if (!swapped) { R.all(); R.snap("за проход ни одного обмена — массив уже отсортирован, выходим досрочно (swapped = false)"); return R.steps; }
			R.snap(`a[${i}] = ${a[i]} «всплыл» на своё место`);
		}
		R.all();
		R.snap("Готово.");
		return R.steps;
	},

	// ЛЕК03, Алгоритм 5.1: key сдвигается влево, пока слева больше
	insertion(a0) {
		const R = recorder(a0), a = R.a, n = a.length;
		R.snap("Исходный массив. a[0] — отсортированная часть из одного элемента.", { parts: [[0, 0, "sorted"]] });
		for (let i = 1; i < n; i++) {
			const key = a[i];
			let j = i - 1;
			R.snap(`i = ${i}: key = ${key}, вставляем его в отсортированную часть a[0..${i - 1}]`, { mark: { [i]: "key" }, ptr: { i }, parts: [[0, i - 1, "sorted"]] });
			while (j >= 0) {
				R.cmp();
				if (a[j] > key) {
					a[j + 1] = a[j]; a[j] = key; R.mv();
					R.snap(`a[${j}] = ${a[j + 1]} > key → сдвигаем вправо: a[${j + 1}] = ${a[j + 1]}`, { mark: { [j]: "key", [j + 1]: "shift" }, ptr: { j }, parts: [[0, i, "sorted"]] });
					j--;
				} else {
					R.snap(`a[${j}] = ${a[j]} ≤ key → место найдено: a[${j + 1}] = ${key}`, { mark: { [j]: "cmp", [j + 1]: "key" }, ptr: { j }, parts: [[0, i, "sorted"]] });
					break;
				}
			}
			if (j < 0) R.snap(`дошли до начала: key = ${key} встаёт в a[0]`, { mark: { 0: "key" }, parts: [[0, i, "sorted"]] });
		}
		R.all();
		R.snap("Готово.");
		return R.steps;
	},

	// ЛЕК04, Алгоритмы 1.1–1.2 (сравнение <= — устойчивый вариант)
	merge(a0) {
		const R = recorder(a0), a = R.a, n = a.length;
		const fmt = (arr, from) => `[${arr.map((v, x) => x < from ? `<s>${v}</s>` : v).join(", ")}]`;
		R.snap("Исходный массив. Делим пополам, пока не останутся одиночные элементы, затем сливаем.");
		const ms = (p, r) => {
			if (p >= r) return;
			const q = Math.floor((p + r) / 2);
			R.snap(`делим a[${p}..${r}]: q = ${q} → [${p}..${q}] и [${q + 1}..${r}]`, { parts: [[p, q, "left"], [q + 1, r, "right"]] });
			ms(p, q);
			ms(q + 1, r);
			const L = a.slice(p, q + 1), Rt = a.slice(q + 1, r + 1);
			let i = 0, j = 0;
			R.snap(`сливаем a[${p}..${q}] и a[${q + 1}..${r}]`, { parts: [[p, q, "left"], [q + 1, r, "right"]], extra: `left: ${fmt(L, 0)} · right: ${fmt(Rt, 0)}` });
			for (let k = p; k <= r; k++) {
				if (i < L.length && j < Rt.length) R.cmp();
				const fromL = j >= Rt.length || (i < L.length && L[i] <= Rt[j]);
				a[k] = fromL ? L[i++] : Rt[j++];
				R.mv();
				R.snap(`a[${k}] = ${a[k]} — меньший из голов, берём из ${fromL ? "left" : "right"}`, { mark: { [k]: "write" }, ptr: { k }, parts: [[p, k, "merged"], [k + 1, r, "rest"]], extra: `left: ${fmt(L, i)} · right: ${fmt(Rt, j)}` });
			}
		};
		ms(0, n - 1);
		R.all();
		R.snap("Готово.");
		return R.steps;
	},

	// ЛЕК04, Алгоритмы 2.1–2.2: опорный — последний, без лишнего k++
	quick(a0) {
		const R = recorder(a0), a = R.a;
		R.snap("Исходный массив. partition ставит опорный на его место, потом сортируются части слева и справа.");
		const qs = (p, r) => {
			if (p > r) return;
			if (p === r) { R.done.add(p); R.snap(`a[${p}] = ${a[p]} — отрезок из одного элемента, уже на месте`, { mark: { [p]: "done" } }); return; }
			const pv = a[r];
			let k = 0;
			R.snap(`partition(a, ${p}, ${r}): опорный a[${r}] = ${pv}`, { mark: { [r]: "pivot" }, parts: [[p, r, "range"]] });
			for (let i = p; i <= r - 1; i++) {
				R.cmp();
				const le = a[i] <= pv;
				R.snap(`a[${i}] = ${a[i]} ${le ? "≤" : ">"} ${pv}${le ? ` → в левую часть, позиция p + k = ${p + k}` : " → остаётся справа"}`,
					{ mark: { [r]: "pivot", [i]: "cmp" }, ptr: { i, "p+k": p + k }, parts: [[p, r, "range"], [p, p + k - 1, "le"]] });
				if (le) {
					if (p + k !== i) { sw(a, p + k, i); R.mv(); R.snap(`меняем a[${p + k}] и a[${i}]`, { mark: { [r]: "pivot", [p + k]: "swap", [i]: "swap" }, parts: [[p, r, "range"], [p, p + k, "le"]] }); }
					k++;
				}
			}
			if (p + k !== r) { sw(a, p + k, r); R.mv(); }
			R.done.add(p + k);
			R.snap(`опорный ${pv} встаёт на место ${p + k}: слева ≤ ${pv}, справа > ${pv}`, { mark: { [p + k]: "pivot" }, parts: [[p, p + k - 1, "le"], [p + k + 1, r, "gt"]] });
			qs(p, p + k - 1);
			qs(p + k + 1, r);
		};
		qs(0, a.length - 1);
		R.all();
		R.snap("Готово.");
		return R.steps;
	},

	// ЛЕК04, раздел 3: run → добивание бинарными вставками → стек run → слияния с обрезкой и галопом.
	// mode: "full" — весь алгоритм; "runs" — только разбиение на run; "merge" — слияние двух run (split)
	timsort(a0, opt = {}, mode = "full") {
		const R = recorder(a0), a = R.a, n = a.length;
		const MR = Number(opt.minrun) || 4, G = Number(opt.gallop) || 3;
		const stack = [];
		const stackTxt = () => mode === "full" ? `стек run (длины, вершина справа): ${stack.length ? stack.map(r => r.len).join(" · ") : "пусто"}` : "";
		const runParts = () => stack.map((r, i) => [r.base, r.base + r.len - 1, i % 2 ? "right" : "left"]);
		const span = (lo, hi, role) => { const m = {}; for (let x = lo; x <= hi; x++) m[x] = role; return m; };
		const show = (text, o = {}) => R.snap(text, { parts: runParts(), extra: stackTxt(), ...o });

		if (mode === "merge") {
			const split = Math.max(1, Math.min(n - 1, Number(opt.split) || Math.floor(n / 2)));
			stack.push({ base: 0, len: split }, { base: split, len: n - split });
			show(`два соседних run: a[0..${split - 1}] и a[${split}..${n - 1}], порог галопа ${G}${G !== 7 ? " (демо, в оригинале 7)" : ""}`);
			mergeAt(0);
			R.all();
			R.snap("Готово: два run слились в один.", { extra: stackTxt() });
			return R.steps;
		}
		R.snap(mode === "runs"
			? `n = ${n}, minrun = ${MR} (демо: при n < 64 настоящий Timsort сортирует всё вставками). Разбиваем массив на run — без слияний.`
			: `n = ${n}, minrun = ${MR}, порог галопа ${G} — демо-значения: в настоящем Timsort при n < 64 весь массив сортируется вставками, а порог галопа 7.`);
		let lo = 0;
		while (lo < n) {
			// 1. естественный run
			let hi = lo + 1;
			if (hi === n) show(`последний run из одного элемента a[${lo}]`, { parts: [...runParts(), [lo, lo, "range"]] });
			else if (R.cmp() && a[hi] < a[lo]) {
				hi++;
				while (hi < n && (R.cmp(), a[hi] < a[hi - 1])) hi++;
				show(`run a[${lo}..${hi - 1}] строго убывает — разворачиваем`, { parts: [...runParts(), [lo, hi - 1, "range"]] });
				for (let x = lo, y = hi - 1; x < y; x++, y--) { sw(a, x, y); R.mv(); }
				show(`после разворота run a[${lo}..${hi - 1}] возрастает`, { parts: [...runParts(), [lo, hi - 1, "range"]] });
			} else {
				hi++;
				while (hi < n && (R.cmp(), a[hi - 1] <= a[hi])) hi++;
				show(`естественный run a[${lo}..${hi - 1}] — не убывает, длина ${hi - lo}`, { parts: [...runParts(), [lo, hi - 1, "range"]] });
			}
			// 2. добиваем до minrun бинарными вставками
			const force = Math.min(n - lo, MR);
			if (hi - lo < force) {
				show(`run короче minrun = ${MR} → добиваем до a[${lo}..${lo + force - 1}] бинарными вставками`, { parts: [...runParts(), [lo, lo + force - 1, "range"]] });
				for (let i = hi; i < lo + force; i++) {
					const key = a[i];
					let l = lo, r = i;
					while (l < r) { const m = (l + r) >> 1; R.cmp(); if (key < a[m]) r = m; else l = m + 1; }
					if (l === i) { show(`key = ${key}: бинарный поиск в a[${lo}..${i - 1}] → он уже на месте`, { mark: { [i]: "key" }, parts: [...runParts(), [lo, i, "range"]] }); continue; }
					show(`key = ${key}: бинарный поиск в a[${lo}..${i - 1}] → место ${l}`, { mark: { [i]: "key", [l]: "cmp" }, parts: [...runParts(), [lo, i - 1, "range"]] });
					a.splice(i, 1); a.splice(l, 0, key); R.mv();
					show(`вставили ${key} на место ${l}, a[${l + 1}..${i}] сдвинулись вправо`, { mark: { [l]: "key" }, parts: [...runParts(), [lo, i, "range"]] });
				}
				hi = lo + force;
			}
			// 3. в стек и проверка правил
			stack.push({ base: lo, len: hi - lo });
			show(mode === "runs" ? `run a[${lo}..${hi - 1}] готов, длина ${hi - lo}` : `кладём run a[${lo}..${hi - 1}] длиной ${hi - lo} в стек`);
			if (mode !== "runs") collapse(false);
			lo = hi;
		}
		if (mode === "runs") {
			show(`массив разбит на ${stack.length} run: ${stack.map(r => `a[${r.base}..${r.base + r.len - 1}]`).join(", ")} — каждый отсортирован, дальше их сливают`);
			return R.steps;
		}
		collapse(true);
		R.all();
		R.snap("Готово: в стеке один run — весь массив.", { extra: stackTxt() });
		return R.steps;

		function collapse(force) {
			while (stack.length > 1) {
				let k = stack.length - 2;
				const L = i => stack[i].len;
				let why;
				if (force) { if (k > 0 && L(k - 1) < L(k + 1)) k--; why = "массив закончился — сливаем оставшиеся run"; }
				else if (k > 0 && L(k - 1) <= L(k) + L(k + 1)) { why = `нарушено Z > Y + X: ${L(k - 1)} ≤ ${L(k)} + ${L(k + 1)}`; if (L(k - 1) < L(k + 1)) k--; }
				else if (k > 1 && L(k - 2) <= L(k - 1) + L(k)) { why = `нарушено правило для четвёртого run: ${L(k - 2)} ≤ ${L(k - 1)} + ${L(k)}`; if (L(k - 1) < L(k + 1)) k--; }
				else if (L(k) <= L(k + 1)) why = `нарушено Y > X: ${L(k)} ≤ ${L(k + 1)}`;
				else { show(`правила стека выполнены — идём дальше`); break; }
				show(`${why} → сливаем run длиной ${L(k)} и ${L(k + 1)}`);
				mergeAt(k);
			}
		}

		function mergeAt(k) {
			let base1 = stack[k].base, len1 = stack[k].len, base2 = stack[k + 1].base, len2 = stack[k + 1].len;
			stack[k].len = len1 + len2;
			stack.splice(k + 1, 1);
			const pair = () => [[base1, base1 + len1 - 1, "left"], [base2, base2 + len2 - 1, "right"]];
			// обрезка начала левого run: всё, что ≤ a[base2], уже на месте
			let t = 0;
			while (t < len1 && a[base1 + t] <= a[base2]) t++;
			R.cmp();
			if (t) show(`обрезка: a[${base2}] = ${a[base2]} встаёт в левый run на позицию ${base1 + t} → a[${base1}..${base1 + t - 1}] уже на месте`, { mark: span(base1, base1 + t - 1, "done"), parts: pair() });
			base1 += t; len1 -= t;
			if (len1 === 0) { show("левый run целиком не больше правого — слияние не нужно"); return; }
			// обрезка конца правого run: всё, что ≥ последнего элемента левого, уже на месте
			const last = a[base1 + len1 - 1];
			let e = len2;
			while (e > 0 && a[base2 + e - 1] >= last) e--;
			R.cmp();
			if (e < len2) show(`обрезка: a[${base1 + len1 - 1}] = ${last} встаёт в правый run на позицию ${base2 + e} → a[${base2 + e}..${base2 + len2 - 1}] уже на месте`, { mark: span(base2 + e, base2 + len2 - 1, "done"), parts: pair() });
			len2 = e;
			if (len2 === 0) { show("правый run целиком не меньше левого — слияние не нужно"); return; }
			if (len1 <= len2) mergeLo(base1, len1, base2, len2); else mergeHi(base1, len1, base2, len2);
		}

		function fmtTmp(tmp, from, to) { return `tmp: [${tmp.map((v, x) => x < from || x > to ? `<s>${v}</s>` : v).join(", ")}]`; }

		// левый короче: во временный массив, слияние слева направо
		function mergeLo(base1, len1, base2, len2) {
			const tmp = a.slice(base1, base1 + len1);
			let i = 0, j = base2, d = base1, end = base2 + len2, wA = 0, wB = 0;
			const P = () => [[base1, end - 1, "range"]];
			const ex = () => [fmtTmp(tmp, i, len1 - 1), stackTxt()].filter(Boolean).join(" · ");
			show(`merge_lo: левый кусок короче (${len1} ≤ ${len2}) → копируем его во временный массив и сливаем слева направо`, { parts: P(), extra: ex() });
			while (i < len1 && j < end) {
				R.cmp();
				if (a[j] < tmp[i]) { a[d] = a[j]; j++; wB++; wA = 0; } else { a[d] = tmp[i]; i++; wA++; wB = 0; }
				R.mv(); d++;
				show(`a[${d - 1}] = ${a[d - 1]} — из ${wA ? "tmp (левый run)" : "правого run"}`, { mark: { [d - 1]: "write" }, ptr: { d: d - 1 }, parts: P(), extra: ex() });
				if ((wA >= G || wB >= G) && i < len1 && j < end) {
					let c = 0;
					if (wA >= G) { while (i + c < len1 && tmp[i + c] <= a[j]) c++; for (let x = 0; x < c; x++) { a[d++] = tmp[i++]; R.mv(); } }
					else { while (j + c < end && a[j + c] < tmp[i]) c++; for (let x = 0; x < c; x++) { a[d++] = a[j++]; R.mv(); } }
					if (c) { R.cmp(); show(`галоп: ${G} победы подряд у ${wA >= G ? "tmp" : "правого run"} → экспоненциальным поиском нашли ещё ${c} эл. и перенесли разом`, { mark: span(d - c, d - 1, "write"), parts: P(), extra: ex() }); }
					else show(`галоп не окупился — продолжаем обычное слияние`, { parts: P(), extra: ex() });
					wA = wB = 0;
				}
			}
			if (i < len1) {
				const from = d;
				while (i < len1) { a[d++] = tmp[i++]; R.mv(); }
				show(`правый run кончился — остаток tmp дописываем в a[${from}..${d - 1}]`, { mark: span(from, d - 1, "write"), parts: P(), extra: ex() });
			}
		}

		// правый короче: во временный массив, слияние справа налево
		function mergeHi(base1, len1, base2, len2) {
			const tmp = a.slice(base2, base2 + len2);
			let i = base1 + len1 - 1, j = len2 - 1, d = base2 + len2 - 1, wA = 0, wB = 0;
			const P = () => [[base1, base2 + len2 - 1, "range"]];
			const ex = () => [fmtTmp(tmp, 0, j), stackTxt()].filter(Boolean).join(" · ");
			show(`merge_hi: правый кусок короче (${len2} < ${len1}) → копируем его во временный массив и сливаем справа налево`, { parts: P(), extra: ex() });
			while (i >= base1 && j >= 0) {
				R.cmp();
				if (tmp[j] < a[i]) { a[d] = a[i]; i--; wA++; wB = 0; } else { a[d] = tmp[j]; j--; wB++; wA = 0; }
				R.mv(); d--;
				show(`a[${d + 1}] = ${a[d + 1]} — больший из хвостов, из ${wA ? "левого run" : "tmp (правый run)"}`, { mark: { [d + 1]: "write" }, ptr: { d: d + 1 }, parts: P(), extra: ex() });
				if ((wA >= G || wB >= G) && i >= base1 && j >= 0) {
					let c = 0;
					if (wA >= G) { while (i - c >= base1 && a[i - c] > tmp[j]) c++; for (let x = 0; x < c; x++) { a[d--] = a[i--]; R.mv(); } }
					else { while (j - c >= 0 && tmp[j - c] >= a[i]) c++; for (let x = 0; x < c; x++) { a[d--] = tmp[j--]; R.mv(); } }
					if (c) { R.cmp(); show(`галоп: ${G} победы подряд у ${wA >= G ? "левого run" : "tmp"} → экспоненциальным поиском нашли ещё ${c} эл. и перенесли разом`, { mark: span(d + 1, d + c, "write"), parts: P(), extra: ex() }); }
					else show(`галоп не окупился — продолжаем обычное слияние`, { parts: P(), extra: ex() });
					wA = wB = 0;
				}
			}
			if (j >= 0) {
				const to = d;
				while (j >= 0) { a[d--] = tmp[j--]; R.mv(); }
				show(`левый run кончился — остаток tmp дописываем в a[${d + 1}..${to}]`, { mark: span(d + 1, to, "write"), parts: P(), extra: ex() });
			}
		}
	},
	runs(a0, opt) { return RUN.timsort(a0, opt, "runs"); },
	tsmerge(a0, opt) { return RUN.timsort(a0, opt, "merge"); },

	// ЛЕК04, Алгоритм 3.2: minRunLength — пока n ≥ 64, r |= n & 1; n >>= 1
	minrun(_, opt) {
		const N = Math.max(1, Math.floor(Number(opt.n) || Number(opt.data?.[0]) || 1000));
		const steps = [];
		let n = N, r = 0, shifts = 0;
		const cut = [];
		const snap = (text, low = false, fin = false) => steps.push({ a: [], done: new Set(), text, cmp: 0, mv: shifts,
			svg: bitsSvg(n.toString(2), cut.slice(), r, low, fin), stats: `сдвигов: ${shifts} · r = ${r}` });
		snap(`n = ${N} = ${N.toString(2)}₂. Пока n ≥ 64, срезаем младший бит; если среди срезанных была 1, r станет 1.`);
		while (n >= 64) {
			const b = n & 1;
			r |= b;
			snap(`n = ${n} ≥ 64: младший бит = ${b} → r = r | ${b} = ${r}`, true);
			n >>= 1; shifts++;
			cut.unshift(b);
			snap(`n >>= 1 → n = ${n} = ${n.toString(2)}₂`);
		}
		snap(N < 64
			? `n = ${N} < 64 — сдвигов нет: minrun = n = ${N}, весь массив сортируется вставками`
			: `n = ${n} < 64 — это и есть 6 старших бит. minrun = n + r = ${n} + ${r} = ${n + r}. Run будет ⌈${N} / ${n + r}⌉ = ${Math.ceil(N / (n + r))}`, false, true);
		return steps;
	},

	// ЛЕК04, Алгоритм 3.4: стек run, правила Z > Y + X и Y > X (+ проверка четвёртого run)
	stack(a0) {
		const steps = [], st = [];
		let checks = 0, merges = 0;
		const ptr = () => { const o = {}, k = st.length; if (k >= 1) o.X = k - 1; if (k >= 2) o.Y = k - 2; if (k >= 3) o.Z = k - 3; if (k >= 4) o.W = k - 4; return o; };
		const snap = (text, mark = {}, ok = false) => steps.push({ a: st.slice(), done: ok ? new Set(st.map((_, i) => i)) : new Set(), mark, ptr: ptr(), text, cmp: checks, mv: merges,
			extra: `стек снизу вверх: ${st.join(" · ") || "пусто"}` });
		const merge = (k, why) => {
			snap(`${why} → сливаем run ${st[k]} и ${st[k + 1]}`, { [k]: "swap", [k + 1]: "swap" });
			st.splice(k, 2, st[k] + st[k + 1]); merges++;
			snap(`получился run длиной ${st[k]}`, { [k]: "write" });
		};
		const collapse = force => {
			while (st.length > 1) {
				let k = st.length - 2; checks++;
				const L = i => st[i];
				if (force) { if (k > 0 && L(k - 1) < L(k + 1)) k--; merge(k, "массив закончился"); continue; }
				if (k > 0 && L(k - 1) <= L(k) + L(k + 1)) {
					const z = L(k - 1) < L(k + 1), both = L(k) <= L(k + 1) ? ` (и Y > X тоже: ${L(k)} ≤ ${L(k + 1)})` : "";
					merge(z ? k - 1 : k, `нарушено Z > Y + X: ${L(k - 1)} ≤ ${L(k)} + ${L(k + 1)}${both}. Y сливается с меньшим из соседей — ${z ? `Z = ${L(k - 1)}` : `X = ${L(k + 1)}`}`);
				}
				else if (k > 1 && L(k - 2) <= L(k - 1) + L(k)) { const z = L(k - 1) < L(k + 1); merge(z ? k - 1 : k, `нарушено W > Z + Y: ${L(k - 2)} ≤ ${L(k - 1)} + ${L(k)} (проверка четвёртого run — исправление 2015 года)`); }
				else if (L(k) <= L(k + 1)) merge(k, `нарушено Y > X: ${L(k)} ≤ ${L(k + 1)}`);
				else { snap(`правила выполнены: ${k > 0 ? `Z = ${L(k - 1)} > Y + X = ${L(k) + L(k + 1)}, ` : ""}Y = ${L(k)} > X = ${L(k + 1)}`, {}, true); break; }
			}
		};
		snap(`run приходят по очереди с длинами ${a0.join(", ")}. После каждого проверяем правила стека.`);
		for (const len of a0) {
			st.push(len);
			snap(`кладём run длиной ${len}`, { [st.length - 1]: "key" });
			collapse(false);
		}
		if (st.length > 1) { snap("run кончились — сливаем всё, что осталось в стеке"); collapse(true); }
		snap(`Готово: один run длиной ${st[0]}. Слияний: ${merges}.`, {}, true);
		steps.maxV = a0.reduce((x, y) => x + y, 0);
		return steps;
	},

	// ЛЕК04, Алгоритм 3.6: gallopRight — пробы на смещениях 0, 1, 3, 7, 15, …, затем upper_bound в промежутке
	gallop(a0, opt) {
		const a = a0.slice(), n = a.length, key = Number(opt.key ?? a[Math.floor(n / 2)]);
		const steps = [];
		let cmp = 0;
		const snap = (text, o = {}) => steps.push({ a, done: new Set(), text, cmp, mv: 0, extra: `key = ${key}`, ...o });
		snap(`Ищем, куда встаёт key = ${key} в отсортированном a[0..${n - 1}] — после всех равных (как upper_bound).`);
		cmp++;
		if (a[0] > key) { snap(`a[0] = ${a[0]} > key → место 0, поиск закончен за 1 сравнение`, { mark: { 0: "key" } }); return steps; }
		snap(`проба ofs = 0: a[0] = ${a[0]} ≤ key`, { mark: { 0: "cmp" }, ptr: { ofs: 0 } });
		let last = 0, ofs = 1;
		while (ofs < n) {
			cmp++;
			if (a[ofs] <= key) { snap(`проба ofs = ${ofs}: a[${ofs}] = ${a[ofs]} ≤ key → дальше, следующее смещение ${2 * ofs + 1}`, { mark: { [ofs]: "cmp" }, ptr: { ofs }, parts: [[last + 1, n - 1, "range"]] }); last = ofs; ofs = 2 * ofs + 1; }
			else { snap(`проба ofs = ${ofs}: a[${ofs}] = ${a[ofs]} > key → место где-то в a[${last + 1}..${ofs}]`, { mark: { [ofs]: "swap" }, ptr: { ofs }, parts: [[last + 1, ofs, "range"]] }); break; }
		}
		if (ofs > n) ofs = n;
		let l = last + 1, r = ofs;
		snap(`экспоненциальная часть закончилась: промежуток a[${l}..${r - 1}] (${r - l} эл.) — дальше бинарный поиск`, { parts: [[l, Math.max(l, r - 1), "range"]], ptr: { l, r: r < n ? r : undefined } });
		while (l < r) {
			const m = (l + r) >> 1;
			cmp++;
			const go = key < a[m];
			snap(`m = ${m}: a[${m}] = ${a[m]} ${go ? "> key → r = m" : "≤ key → l = m + 1"}`, { mark: { [m]: "cmp" }, ptr: { l, m, r: r < n ? r : undefined }, parts: [[l, r - 1, "range"]] });
			if (go) r = m; else l = m + 1;
		}
		snap(`место найдено: ${l}${l < n ? ` (a[${l - 1}] = ${a[l - 1]} ≤ key < a[${l}] = ${a[l]})` : " — в самом конце"}. Сравнений: ${cmp}, поэлементно было бы ${Math.min(l + 1, n)}.`,
			{ mark: { ...(l > 0 ? { [l - 1]: "done" } : {}), ...(l < n ? { [l]: "key" } : {}) }, ptr: { "→": l < n ? l : n - 1 } });
		return steps;
	},
};

const C = c => `var(--arc-${c})`;
function bitsSvg(kept, cut, r, low, fin) {
	const all = kept.length + cut.length, cw = Math.min(34, 560 / (all + 3)), y = 30, h = 40;
	let s = "", x = 10;
	const cell = (b, role, xx) => {
		const c = role ? C(BAR[role]) : C("text-dim");
		s += `<rect x="${xx}" y="${y}" width="${cw - 4}" height="${h}" rx="8" style="fill:color-mix(in srgb, ${c} ${role ? 35 : 10}%, transparent);stroke:${c};stroke-width:1.5"/>`;
		s += `<text x="${xx + (cw - 4) / 2}" y="${y + h / 2 + 5}" text-anchor="middle" style="fill:${C("text")};font-size:16px;font-weight:700;font-family:var(--font-monospace)">${b}</text>`;
	};
	[...kept].forEach((b, i) => cell(b, fin ? "done" : low && i === kept.length - 1 ? "key" : kept.length <= 6 ? "done" : null, x + i * cw));
	s += `<text x="${x}" y="${y - 10}" style="fill:${C("text-dim")};font-size:12px;font-family:var(--font-interface)">n = ${parseInt(kept, 2)}</text>`;
	x += kept.length * cw + 16;
	if (cut.length) {
		s += `<line x1="${x - 9}" y1="${y - 6}" x2="${x - 9}" y2="${y + h + 6}" style="stroke:${C("orange")};stroke-width:2;stroke-dasharray:4 3"/>`;
		cut.forEach((b, i) => cell(b, "cmp", x + i * cw));
		s += `<text x="${x}" y="${y - 10}" style="fill:${C("text-dim")};font-size:12px;font-family:var(--font-interface)">срезано</text>`;
		x += cut.length * cw + 16;
	}
	s += `<rect x="${x}" y="${y}" width="64" height="${h}" rx="12" style="fill:color-mix(in srgb, ${C(r ? "pink" : "gray")} 25%, transparent);stroke:${C(r ? "pink" : "gray")};stroke-width:1.5"/>`;
	s += `<text x="${x + 32}" y="${y + h / 2 + 5}" text-anchor="middle" style="fill:${C("text")};font-size:15px;font-weight:700;font-family:var(--font-monospace)">r = ${r}</text>`;
	if (fin) s += `<text x="10" y="${y + h + 30}" style="fill:${C("green")};font-size:15px;font-weight:800;font-family:var(--font-interface)">minrun = ${parseInt(kept, 2)} + ${r} = ${parseInt(kept, 2) + r}</text>`;
	return `<svg viewBox="0 0 600 ${y + h + 44}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// ══ связь с движком ══════════════════════════════════════════════════════
const algoOf = spec => String(spec.sort ?? "selection");
const random = spec => (GEN[algoOf(spec)] ?? (() => ({ data: rnd(algoOf(spec) === "timsort" ? 16 : 8) })))();

function steps(spec) {
	const algo = algoOf(spec);
	if (!RUN[algo]) throw new Error(`sort: неизвестный алгоритм «${algo}». Есть: ${Object.keys(RUN).join(", ")}`);
	const has = Array.isArray(spec.data) && spec.data.length || spec.n;
	const opt = has ? { ...spec, data: (spec.data ?? []).map(Number) } : { ...spec, ...random(spec) };
	Object.assign(spec, opt);   // чтобы 🎲 и повторная загрузка знали данные
	const out = RUN[algo](opt.data ?? [], opt);
	out.maxV ??= Math.max(1, ...out.flatMap(s => s.a ?? []));
	return out;
}

const title = spec => { const a = ALGO[algoOf(spec)] ?? {}; return { icon: a.ico, name: a.name }; };
const legend = spec => (LEGEND[algoOf(spec)] ?? []).map(([role, label]) => [BAR[role] ?? PART[role], label]);

function info(step, spec) {
	const a = ALGO[algoOf(spec)] ?? {};
	const stats = step.stats
		? step.stats.split(" · ").map(s => { const m = s.match(/^(.+?)(?::| =)\s*(.+)$/); return m ? [m[1], m[2]] : ["", s]; })
		: [["сравнений", step.cmp ?? 0], ...(a.moves && a.moves !== "—" ? [[a.moves, step.mv ?? 0]] : [])];
	const vars = Object.entries(step.ptr ?? {}).filter(([, v]) => v !== undefined).map(([k, v]) => [k, v, "orange"]);
	return { stats, vars, extra: step.extra };
}

// ── сцена: столбики живут между шагами — высота и цвет меняются плавно ──
function stage(el, spec, steps, env) {
	const fr = env?.frames ? env.frames(el, steps.filter(s => s.svg), s => s.svg) : null;   // кадры-рисунки (minrun)
	const NS = "http://www.w3.org/2000/svg";
	const n = Math.max(1, ...steps.map(s => s.a?.length ?? 0)), maxV = steps.maxV;
	const W = 640, TOP = 28, H = 250, BOT = 56, colW = (W - 20) / n, bw = Math.min(56, colW * 0.7);
	const X = i => 10 + i * colW + (colW - bw) / 2;
	const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };
	let svg = null, gParts, gPtr, bars = [];

	const build = () => {
		el.innerHTML = "";
		svg = mk("svg", { viewBox: `0 0 ${W} ${TOP + H + BOT}`, class: "av-sort" }, el);
		gParts = mk("g", {}, svg);
		mk("line", { x1: 6, x2: W - 6, y1: TOP + H + 0.5, y2: TOP + H + 0.5, style: `stroke:${C("text-dim")};stroke-opacity:.25;stroke-width:1` }, svg);
		const gBars = mk("g", {}, svg);
		gPtr = mk("g", {}, svg);
		bars = Array.from({ length: n }, (_, i) => {
			const g = mk("g", {}, gBars);
			const rect = mk("rect", { class: "bar", x: X(i), width: bw, rx: 9, y: TOP + H, height: 0 }, g);
			const val = mk("text", { class: "val", x: X(i) + bw / 2, y: 0, "text-anchor": "middle" }, g);
			const idx = mk("text", { class: "idx", x: X(i) + bw / 2, y: TOP + H + 17, "text-anchor": "middle" }, g);
			idx.textContent = i;
			return { g, rect, val };
		});
	};

	return {
		draw(step) {
			if (step.svg) { svg = null; fr ? fr.draw(step) : (el.innerHTML = `<div class="av-custom">${step.svg}</div>`); return; }
			if (!svg) build();
			gParts.innerHTML = (step.parts ?? []).filter(([lo, hi]) => hi >= lo).map(([lo, hi, role]) => {
				const x0 = 10 + lo * colW + 2, w = (hi - lo + 1) * colW - 4, c = C(PART[role]);
				return `<rect x="${x0}" y="4" width="${w}" height="${TOP + H + 24}" rx="14" style="fill:${c};fill-opacity:${role === "rest" ? .05 : .11};stroke:${c};stroke-opacity:${role === "rest" ? .1 : .3};stroke-width:1"/>`;
			}).join("");
			bars.forEach((b, i) => {
				const v = step.a[i];
				b.g.style.display = v === undefined ? "none" : "";
				if (v === undefined) return;
				const hh = 16 + (v / maxV) * (H - 16), y = TOP + H - hh;
				const role = step.mark?.[i] ?? (step.done?.has(i) ? "done" : null), c = role ? C(BAR[role]) : null;
				b.rect.style.y = `${y}px`;
				b.rect.style.height = `${hh}px`;
				b.rect.style.fill = c ? `color-mix(in srgb, ${c} ${role === "done" ? 55 : 85}%, transparent)` : `color-mix(in srgb, ${C("text")} 13%, transparent)`;
				b.rect.style.stroke = c ?? `color-mix(in srgb, ${C("text")} 22%, transparent)`;
				b.rect.style.strokeWidth = "1.5";
				b.rect.style.filter = c && role !== "done" ? `drop-shadow(0 0 10px color-mix(in srgb, ${c} 55%, transparent))` : "none";
				b.val.textContent = v;
				b.val.style.transform = `translateY(${y - 8}px)`;
				b.val.style.fill = c && role !== "done" ? c : C("text");
			});
			const at = {};
			for (const [name, i] of Object.entries(step.ptr ?? {})) if (i >= 0 && i < step.a.length) (at[i] ??= []).push(name);
			gPtr.innerHTML = Object.entries(at).map(([i, names]) => {
				const t = names.join(","), w = Math.max(24, t.length * 8 + 14), cx = X(+i) + bw / 2, y = TOP + H + 28;
				return `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="20" rx="10" style="fill:color-mix(in srgb, ${C("orange")} 18%, transparent);stroke:color-mix(in srgb, ${C("orange")} 55%, transparent)"/>`
					+ `<text class="ptr-t" x="${cx}" y="${y + 14}" text-anchor="middle" style="fill:${C("orange")}">${t}</text>`;
			}).join("");
		},
	};
}

module.exports = { title, steps, stage, info, legend, random };

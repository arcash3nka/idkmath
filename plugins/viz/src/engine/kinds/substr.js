// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД substr — поиск подстроки в строке (ЛЕК12).
//  В конспекте: ```viz ⏎ substr: kmp ⏎ text: abacabab ⏎ pattern: abab ⏎ ```
//    substr: naive  — наивный: окно i = 0…n − m, сравнение слева направо (алгоритм 1.1)
//            rk     — Рабин — Карп: полиномиальный скользящий хэш (алгоритм 2.1);
//                     base: 31, mod: 1000000009 — как в лекции; mod: 13 — увидеть коллизии
//            prefix — префикс-функция π шаблона (алгоритм 4.1)
//            kmp    — Кнут — Моррис — Пратт: i не откатывается, j = π[j − 1] (алгоритм 4.2)
//            bmh    — Бойер — Мур — Хорспул: таблица стоп-символа, сравнение справа налево
//  Ключи: text — строка S, pattern — шаблон P (для prefix хватит pattern).
//  Без данных — случайные строки из букв a, b, c; 🎲 — новые.
// ══════════════════════════════════════════════════════════════════════════

const MODES = {
	naive:  { name: "Наивный поиск подстроки", ico: "🔤", legend: [["green", "совпало"], ["red", "не совпало"], ["teal", "вхождение"]] },
	rk:     { name: "Рабин — Карп · скользящий хэш", ico: "#️⃣", legend: [["sky", "окно"], ["amber", "хэши равны → проверка"], ["green", "совпало"], ["red", "коллизия / не совпало"]] },
	prefix: { name: "Префикс-функция π", ico: "🧩", legend: [["green", "P[i] == P[j]"], ["red", "P[i] ≠ P[j]"], ["lavender", "откат j = π[j − 1]"], ["teal", "записали π[i]"]] },
	kmp:    { name: "Кнут — Моррис — Пратт (КМП)", ico: "🧠", legend: [["green", "совпало"], ["red", "не совпало"], ["lavender", "откат j = π[j − 1]"], ["teal", "вхождение"]] },
	bmh:    { name: "Бойер — Мур — Хорспул", ico: "⏩", legend: [["green", "совпало"], ["red", "не совпало"], ["orange", "S[i + m − 1] → сдвиг"], ["teal", "вхождение"]] },
};

function make(input) {
	const algo = input.algo;
	const C = c => `var(--arc-${c})`;
	const BG = `color-mix(in srgb, ${C("text")} 8%, ${C("bg-2")})`;
	const LINE = `color-mix(in srgb, ${C("text")} 26%, transparent)`;
	const GLOW = c => c && c !== "green" && c !== "teal" ? `;filter:drop-shadow(0 0 6px color-mix(in srgb, ${C(c)} 50%, transparent))` : "";
	const FONT = "font-family:var(--font-interface)", MONO = "font-family:var(--font-monospace)";
	const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
	const q = c => `'${c}'`;

	// ── шаги ──────────────────────────────────────────────────────────────────
	const RUN = {};
	RUN.naive = ({ text: S, pattern: P }) => {
		const n = S.length, m = P.length, out = [], R = [];
		let cmp = 0;
		const snap = (text, o) => R.push({ text, S, P, found: out.slice(), cmp, ...o });
		snap(`n = ${n}, m = ${m}: проверяем каждое окно i = 0 … n − m = ${n - m}, внутри — слева направо.`, { shift: 0 });
		for (let i = 0; i <= n - m; i++) {
			let j = 0;
			const ok = {};
			while (j < m) {
				cmp++;
				const eq = S[i + j] === P[j];
				snap(`i = ${i}, j = ${j}: S[${i + j}] = ${q(S[i + j])} ${eq ? "==" : "≠"} P[${j}] = ${q(P[j])}${eq ? " → j++" : ` — окно ${i} не подходит, следующий сдвиг`}.`, { shift: i, tr: { ...ok, [i + j]: eq ? "green" : "red" }, pr: { ...Object.fromEntries(Object.keys(ok).map(k => [k - i, "green"])), [j]: eq ? "green" : "red" }, ptrT: { "i + j": i + j }, ptrP: { j } });
				if (!eq) break;
				ok[i + j] = "green"; j++;
			}
			if (j === m) { out.push(i); snap(`j == m = ${m} — вхождение с позиции ${i}.`, { shift: i, tr: Object.fromEntries(Array.from({ length: m }, (_, k) => [i + k, "teal"])), pr: Object.fromEntries(Array.from({ length: m }, (_, k) => [k, "teal"])) }); }
		}
		snap(`Окна кончились: ${out.length ? `вхождения на позициях ${out.join(", ")}` : "вхождений нет"}. Сравнений символов: ${cmp} (худший случай O(n · m)).`, { shift: null });
		return R;
	};

	RUN.rk = ({ text: S, pattern: P, base: p, mod: M }) => {
		const n = S.length, m = P.length, out = [], R = [];
		let cmp = 0;
		const code = c => c.charCodeAt(0);
		let pPow = 1;
		for (let i = 0; i < m - 1; i++) pPow = (pPow * p) % M;
		let hP = 0, hS = 0;
		const snap = (text, o) => R.push({ text, S, P, found: out.slice(), cmp, codes: true, hash: { hP, hS, p, M, pPow }, ...o });
		snap(`p = ${p}, M = ${M}. Символ — его код: ${[...new Set(P + S)].sort().map(c => `${q(c)} = ${code(c)}`).join(", ")}. p^(m−1) mod M = ${p}^${m - 1} mod M = ${pPow}.`, { shift: null });
		for (let i = 0; i < m; i++) { hP = (hP * p + code(P[i])) % M; hS = (hS * p + code(S[i])) % M; }
		snap(`Начальные хэши по схеме Горнера: hash = (hash · p + символ) mod M. hash_P = ${hP}, hash_S(окно 0…${m - 1}) = ${hS}.`, { shift: 0, win: 0 });
		for (let i = 0; i <= n - m; i++) {
			if (hS === hP) {
				let match = true, j = 0;
				const ok = {};
				snap(`i = ${i}: hash_S = hash_P = ${hP} — хэши совпали, но это лишь необходимое условие. Проверяем посимвольно.`, { shift: i, win: i, hi: "amber" });
				for (; j < m; j++) {
					cmp++;
					const eq = S[i + j] === P[j];
					snap(`S[${i + j}] = ${q(S[i + j])} ${eq ? "==" : "≠"} P[${j}] = ${q(P[j])}`, { shift: i, win: i, tr: { ...ok, [i + j]: eq ? "green" : "red" }, pr: { ...Object.fromEntries(Object.keys(ok).map(k => [k - i, "green"])), [j]: eq ? "green" : "red" } });
					if (!eq) { match = false; break; }
					ok[i + j] = "green";
				}
				if (match) { out.push(i); snap(`Все символы окна (${m} из ${m}) совпали — вхождение с позиции ${i}.`, { shift: i, win: i, tr: Object.fromEntries(Array.from({ length: m }, (_, k) => [i + k, "teal"])), pr: Object.fromEntries(Array.from({ length: m }, (_, k) => [k, "teal"])) }); }
				else snap(`Коллизия (ложное срабатывание): хэши равны, а строки разные.`, { shift: i, win: i, hi: "red" });
			} else snap(`i = ${i}: hash_S = ${hS} ≠ hash_P = ${hP} — окно пропускаем без сравнения символов.`, { shift: i, win: i });
			if (i < n - m) {
				const was = hS, out1 = S[i], in1 = S[i + m];
				hS = (hS - code(out1) * pPow) % M;
				if (hS < 0) hS += M;
				const mid = hS;
				hS = (hS * p + code(in1)) % M;
				snap(`Сдвиг окна: убираем ${q(out1)}, добавляем ${q(in1)}. (${was} − ${code(out1)} · ${pPow}) mod M = ${mid} (если < 0, + M); (${mid} · ${p} + ${code(in1)}) mod M = ${hS}. O(1).`, { shift: i + 1, win: i + 1, tr: { [i]: "red", [i + m]: "green" } });
			}
		}
		snap(`Готово: ${out.length ? `вхождения на позициях ${out.join(", ")}` : "вхождений нет"}. Посимвольных сравнений: ${cmp}.`, { shift: null });
		return R;
	};

	// префикс-функция с шагами; P — строка, push(text, o) — куда писать шаги
	function prefixSteps(P, push) {
		const m = P.length, pi = Array(m).fill(0);
		let cmp = 0;
		push(`π[0] = 0: у строки из одного символа нет собственного префикса. Дальше i = 1 … ${m - 1}.`, { pi: pi.slice(), pk: 1, pir: { 0: "teal" }, cmp });
		for (let i = 1; i < m; i++) {
			let j = pi[i - 1];
			push(`i = ${i}: j = π[${i - 1}] = ${j} — длина уже совпавшего префикса.`, { pi: pi.slice(), pk: i, i, j, pir: { [i - 1]: "amber" }, cmp });
			while (j > 0 && P[i] !== P[j]) {
				cmp++;
				const nj = pi[j - 1];
				push(`P[${i}] = ${q(P[i])} ≠ P[${j}] = ${q(P[j])} и j > 0 → откат j = π[${j - 1}] = ${nj}.`, { pi: pi.slice(), pk: i, i, j, cmpRole: "red", pir: { [j - 1]: "lavender" }, cmp });
				j = nj;
			}
			cmp++;
			if (P[i] === P[j]) {
				push(`P[${i}] = ${q(P[i])} == P[${j}] = ${q(P[j])} → j = ${j + 1}.`, { pi: pi.slice(), pk: i, i, j, cmpRole: "green", cmp });
				j++;
			} else push(`P[${i}] = ${q(P[i])} ≠ P[${j}] = ${q(P[j])}, j = 0 — префикс не продолжается.`, { pi: pi.slice(), pk: i, i, j, cmpRole: "red", cmp });
			pi[i] = j;
			push(`π[${i}] = ${j}${j ? `: «${P.slice(0, j)}» — и префикс, и суффикс «${P.slice(0, i + 1)}»` : ""}.`, { pi: pi.slice(), pk: i + 1, i, j: j ? j - 1 : undefined, pir: { [i]: "teal" }, cmp, showPrefix: j });
		}
		return pi;
	}
	RUN.prefix = ({ pattern: P }) => {
		const R = [];
		const pi = prefixSteps(P, (text, o) => R.push({ text, S: P, P, mode: "prefix", ...o }));
		R.push({ text: `Готово: π = [${pi.join(", ")}]. Время O(m): j растёт не больше чем на 1 за шаг, а откаты только уменьшают его.`, S: P, P, mode: "prefix", pi, pk: P.length, pir: Object.fromEntries(pi.map((_, i) => [i, "teal"])), cmp: R[R.length - 1].cmp });
		return R;
	};

	RUN.kmp = ({ text: S, pattern: P }) => {
		const n = S.length, m = P.length, out = [], R = [];
		let cmp = 0;
		const pi = prefixSteps(P, () => {});
		const snap = (text, o) => R.push({ text, S, P, found: out.slice(), cmp, pi, pk: m, piRow: true, ...o });
		snap(`Сначала префикс-функция шаблона: π = [${pi.join(", ")}] (это отдельный режим substr: prefix). j = 0.`, { shift: 0 });
		let j = 0;
		for (let i = 0; i < n; i++) {
			while (j > 0 && S[i] !== P[j]) {
				cmp++;
				const nj = pi[j - 1];
				snap(`i = ${i}: S[${i}] = ${q(S[i])} ≠ P[${j}] = ${q(P[j])} → j = π[${j - 1}] = ${nj}. Шаблон сдвигается, i стоит на месте.`, { shift: i - j, tr: { ...Object.fromEntries(Array.from({ length: j }, (_, k) => [i - j + k, "green"])), [i]: "red" }, pr: { ...Object.fromEntries(Array.from({ length: j }, (_, k) => [k, "green"])), [j]: "red" }, pir: { [j - 1]: "lavender" }, ptrT: { i }, ptrP: { j } });
				j = nj;
			}
			cmp++;
			const eq = S[i] === P[j];
			snap(`i = ${i}: S[${i}] = ${q(S[i])} ${eq ? "==" : "≠"} P[${j}] = ${q(P[j])}${eq ? ` → j = ${j + 1}` : " и j = 0 → берём следующий символ текста"}.`, { shift: i - j, tr: { ...Object.fromEntries(Array.from({ length: j }, (_, k) => [i - j + k, "green"])), [i]: eq ? "green" : "red" }, pr: { ...Object.fromEntries(Array.from({ length: j }, (_, k) => [k, "green"])), [j]: eq ? "green" : "red" }, ptrT: { i }, ptrP: { j } });
			if (eq) j++;
			if (j === m) {
				out.push(i - m + 1);
				snap(`j == m — вхождение с позиции i − m + 1 = ${i - m + 1}. Продолжаем: j = π[${m - 1}] = ${pi[m - 1]}.`, { shift: i - m + 1, tr: Object.fromEntries(Array.from({ length: m }, (_, k) => [i - m + 1 + k, "teal"])), pr: Object.fromEntries(Array.from({ length: m }, (_, k) => [k, "teal"])), pir: { [m - 1]: "lavender" } });
				j = pi[m - 1];
			}
		}
		snap(`Текст прочитан один раз: ${out.length ? `вхождения на позициях ${out.join(", ")}` : "вхождений нет"}. Сравнений: ${cmp} ≤ 2n — время O(n + m).`, { shift: null });
		return R;
	};

	RUN.bmh = ({ text: S, pattern: P }) => {
		const n = S.length, m = P.length, out = [], R = [];
		let cmp = 0;
		const tab = new Map();
		const tabRows = () => [...[...new Set(P.slice(0, -1))].map(c => [c, tab.get(c)]), ["*", m]];
		const snap = (text, o) => R.push({ text, S, P, found: out.slice(), cmp, table: tabRows(), ...o });
		snap(`Таблица стоп-символа: для всех символов bad_char = m = ${m}.`, { shift: null, tabHi: "*" });
		for (let j = 0; j < m - 1; j++) {
			tab.set(P[j], m - 1 - j);
			snap(`j = ${j}: bad_char[${q(P[j])}] = m − 1 − j = ${m - 1 - j}${P.indexOf(P[j]) < j ? " (перезаписали: берётся последнее вхождение)" : ""}.`, { shift: null, pr: { [j]: "orange" }, tabHi: P[j], prOnly: true });
		}
		snap(`Последний символ P не входит в таблицу (j < m − 1). Ставим шаблон в начало: i = 0.`, { shift: 0 });
		let i = 0;
		while (i <= n - m) {
			let j = m - 1;
			const ok = {}, okP = {};
			while (j >= 0) {
				cmp++;
				const eq = P[j] === S[i + j];
				snap(`i = ${i}, j = ${j}: P[${j}] = ${q(P[j])} ${eq ? "==" : "≠"} S[${i + j}] = ${q(S[i + j])}${eq ? " → j−−" : ""}.`, { shift: i, tr: { ...ok, [i + j]: eq ? "green" : "red" }, pr: { ...okP, [j]: eq ? "green" : "red" }, ptrP: { j } });
				if (!eq) break;
				ok[i + j] = "green"; okP[j] = "green"; j--;
			}
			if (j < 0) { out.push(i); snap(`j < 0 — все символы совпали: вхождение с позиции ${i}.`, { shift: i, tr: Object.fromEntries(Array.from({ length: m }, (_, k) => [i + k, "teal"])), pr: Object.fromEntries(Array.from({ length: m }, (_, k) => [k, "teal"])) }); }
			const c = S[i + m - 1], sh = tab.get(c) ?? m;
			snap(`Сдвиг по последнему символу окна: S[i + m − 1] = S[${i + m - 1}] = ${q(c)} → bad_char = ${sh}${tab.has(c) ? "" : " (символа нет в P[0 … m − 2])"}. i = ${i} + ${sh} = ${i + sh}.`, { shift: i, tr: { [i + m - 1]: "orange" }, tabHi: tab.has(c) ? c : "*" });
			i += sh;
			if (i <= n - m) snap(`Окно на i = ${i}.`, { shift: i, tr: { [i + m - 1]: "orange" } });
		}
		snap(`i = ${i} > n − m = ${n - m} — конец. ${out.length ? `Вхождения: ${out.join(", ")}` : "Вхождений нет"}. Сравнений: ${cmp}.`, { shift: null });
		return R;
	};

	// ── случайные строки ──────────────────────────────────────────────────────
	function gen() {
		const pick = (ab, k) => Array.from({ length: k }, () => ab[rint(0, ab.length - 1)]).join("");
		const pats = { prefix: ["abacaba", "aabaaab", "abcabcd", "ababaca", "aabaabaaa", "abababb"], kmp: ["abab", "aaba", "abaab", "abcab", "aab"] };
		if (algo === "prefix") { const ps = pats.prefix; return { pattern: Math.random() < 0.6 ? ps[rint(0, ps.length - 1)] : pick("ab", rint(6, 9)) }; }
		const ab = algo === "bmh" ? "abcde" : "abc";
		const P = algo === "kmp" ? pats.kmp[rint(0, pats.kmp.length - 1)] : pick(algo === "bmh" ? "abcd" : ab, rint(3, 4));
		const n = algo === "naive" ? rint(10, 12) : rint(14, 18);
		let S = pick(ab, n);
		for (let t = rint(1, 2); t > 0; t--) { const at = rint(0, n - P.length); S = S.slice(0, at) + P + S.slice(at + P.length); }
		return { text: S, pattern: P, ...(algo === "rk" ? { base: 31, mod: 1000000009 } : {}) };
	}
	function first() {
		const text = input.text ?? input.s, pattern = input.pattern ?? input.p;
		if (text === undefined && pattern === undefined) return gen();
		const g = gen();
		const o = { text: text === undefined ? g.text : String(text), pattern: pattern === undefined ? g.pattern : String(pattern) };
		if (algo === "prefix") delete o.text;
		if (algo === "rk") { o.base = Number(input.base) || 31; o.mod = Number(input.mod) || 1000000009; }
		if (!o.pattern.length) throw new Error("substr: пустой pattern");
		if (algo !== "prefix" && o.pattern.length > o.text.length) throw new Error("substr: шаблон длиннее текста");
		return o;
	}

	// ── рисунок ───────────────────────────────────────────────────────────────
	const W = 30, H = 30;
	const cell = (x, y, ch, role, dim) => {
		let s = role
			? `<rect x="${x}" y="${y}" width="${W - 4}" height="${H}" rx="8" style="fill:color-mix(in srgb, ${C(role)} 30%, ${C("bg-2")});stroke:${C(role)};stroke-width:1.8${GLOW(role)}"/>`
			: `<rect x="${x}" y="${y}" width="${W - 4}" height="${H}" rx="8" style="fill:${BG};stroke:${LINE};stroke-width:1.4"/>`;
		s += `<text x="${x + (W - 4) / 2}" y="${y + H / 2}" text-anchor="middle" dominant-baseline="central" style="fill:${C(dim ? "text-dim" : "text")};font-size:14px;font-weight:800;${MONO}">${ch === " " ? "␣" : ch}</text>`;
		return s;
	};
	const lab = (x, y, t, c = "text-dim", size = 11, anchor = "end") => `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" style="fill:${C(c)};font-size:${size}px;${FONT}">${t}</text>`;
	const idx = (x, y, t, c = "text-dim") => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${C(c)};font-size:10px;${MONO}">${t}</text>`;
	const ptr = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${C("orange")};font-size:11px;font-weight:700;${MONO}">${t}</text>`;

	function draw(st) {
		const X0 = 60;
		const X = i => X0 + i * W;
		let s = "", y = 18;
		if (st.mode === "prefix") {
			const P = st.P, m = P.length;
			for (let i = 0; i < m; i++) s += idx(X(i) + 13, y, i);
			y += 12;
			s += lab(X0 - 10, y + H / 2, "P");
			for (let i = 0; i < m; i++) {
				let role = null;
				if (st.i === i && st.cmpRole) role = st.cmpRole;
				else if (st.i !== undefined && i <= st.i && st.showPrefix && i > st.i - st.showPrefix) role = "teal";
				else if (st.i !== undefined && st.j !== undefined && i < st.i && i >= st.i - st.j) role = "green";
				s += cell(X(i), y, P[i], role, i >= st.pk && st.i !== undefined && i > st.i);
			}
			if (st.i !== undefined) s += ptr(X(st.i) + 13, y + H + 11, "i");
			y += H + 24;
			if (st.i !== undefined && st.j !== undefined) {
				const sh = st.i - st.j;
				s += lab(X0 - 10, y + H / 2, "префикс");
				for (let k = 0; k <= st.j && k < m; k++) {
					const role = st.showPrefix ? "teal" : k === st.j && st.cmpRole ? st.cmpRole : k < st.j ? "green" : null;
					s += cell(X(sh + k), y, P[k], role);
				}
				if (!st.showPrefix) s += ptr(X(st.i) + 13, y + H + 11, "j");
				y += H + 24;
			}
			s += piRow(st, y, m); y += 50;
			return wrap(s, X(m) + 20, y);
		}
		const S = st.S, P = st.P, n = S.length, m = P.length;
		// найденные вхождения — скобки над текстом
		for (const f of st.found ?? []) s += `<path d="M${X(f) + 2},${y + 8} L${X(f) + 2},${y + 2} L${X(f + m) - 6},${y + 2} L${X(f + m) - 6},${y + 8}" style="fill:none;stroke:${C("teal")};stroke-width:2;stroke-linecap:round"/>`;
		y += 14;
		for (let i = 0; i < n; i++) s += idx(X(i) + 13, y, i);
		y += 10;
		if (st.win !== undefined && st.win !== null) {
			const c = st.hi ?? "sky";
			s += `<rect x="${X(st.win) - 4}" y="${y - 4}" width="${m * W + 4}" height="${H + 8}" rx="11" style="fill:color-mix(in srgb, ${C(c)} 10%, transparent);stroke:${C(c)};stroke-width:1.6;stroke-dasharray:${st.hi ? "0" : "5 4"}"/>`;
		}
		s += lab(X0 - 10, y + H / 2, "S");
		for (let i = 0; i < n; i++) s += cell(X(i), y, S[i], st.tr?.[i]);
		y += H;
		if (st.codes) { for (let i = 0; i < n; i++) s += idx(X(i) + 13, y + 10, S[i].charCodeAt(0)); y += 16; }
		for (const [name, i] of Object.entries(st.ptrT ?? {})) s += ptr(X(i) + 13, y + 10, name);
		y += 24;
		if (st.shift !== null && st.shift !== undefined || st.prOnly) {
			const sh = st.prOnly ? 0 : st.shift;
			s += lab(X(sh) - 10, y + H / 2, "P");
			for (let j = 0; j < m; j++) s += cell(X(sh + j), y, P[j], st.pr?.[j]);
			y += H;
			if (st.codes) { for (let j = 0; j < m; j++) s += idx(X(sh + j) + 13, y + 10, P[j].charCodeAt(0)); y += 16; }
			for (const [name, j] of Object.entries(st.ptrP ?? {})) s += ptr(X(sh + j) + 13, y + 10, name);
			y += 26;
		} else y += H + 26;
		if (st.hash) {
			const hv = (t, v, c) => `<tspan style="fill:${C("text-dim")}">${t} = </tspan><tspan style="fill:${C(c)};font-weight:800">${v}</tspan>`;
			const eq = st.hash.hS === st.hash.hP;
			s += `<text x="${X0}" y="${y + 6}" style="font-size:12.5px;${MONO}">${hv("hash_P", st.hash.hP, "text")}<tspan>   </tspan>${hv("hash_S", st.hash.hS, eq ? "amber" : "sky")}</text>`;
			s += `<text x="${X0}" y="${y + 26}" style="fill:${C("text-dim")};font-size:11px;${MONO}">p = ${st.hash.p}, M = ${st.hash.M}, p^(m−1) mod M = ${st.hash.pPow}</text>`;
			y += 40;
		}
		if (st.piRow) { s += piRow(st, y, m); y += 54; }
		if (st.table) {
			s += lab(X0 - 10, y + 13, "bad_char");
			st.table.forEach(([ch, v], k) => {
				const x = X0 + k * 40, hot = st.tabHi === ch;
				s += `<rect x="${x}" y="${y}" width="36" height="44" rx="9" style="fill:${hot ? `color-mix(in srgb, ${C("orange")} 26%, ${C("bg-2")})` : BG};stroke:${hot ? C("orange") : LINE};stroke-width:1.5${hot ? GLOW("orange") : ""}"/>`;
				s += `<line x1="${x + 4}" y1="${y + 22}" x2="${x + 32}" y2="${y + 22}" style="stroke:${LINE}"/>`;
				s += `<text x="${x + 18}" y="${y + 11}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text")};font-size:12.5px;font-weight:800;${MONO}">${ch === "*" ? "др." : ch}</text>`;
				s += `<text x="${x + 18}" y="${y + 33}" text-anchor="middle" dominant-baseline="central" style="fill:${C(v === undefined ? "text-dim" : "text")};font-size:12.5px;font-weight:700;${MONO}">${v ?? "—"}</text>`;
			});
			y += 54;
		}
		return wrap(s, Math.max(X(n), X0 + 40 * (st.table?.length ?? 0)) + 20, y);
	}
	function piRow(st, y, m) {
		let s = lab(X0p - 10, y + 13, "π");
		for (let i = 0; i < m; i++) {
			const role = st.pir?.[i] ?? null, known = i < (st.pk ?? m);
			s += `<rect x="${X0p + i * W}" y="${y}" width="${W - 4}" height="26" rx="7" style="fill:${role ? `color-mix(in srgb, ${C(role)} 28%, ${C("bg-2")})` : BG};stroke:${role ? C(role) : LINE};stroke-width:1.4${role ? GLOW(role) : ""}"/>`;
			s += `<text x="${X0p + i * W + 13}" y="${y + 13}" text-anchor="middle" dominant-baseline="central" style="fill:${C(known ? "text" : "text-dim")};font-size:12.5px;font-weight:700;${MONO}">${known ? st.pi[i] : "·"}</text>`;
			if (st.piRow) s += idx(X0p + i * W + 13, y + 36, st.P[i], "text-dim");
		}
		return s;
	}
	const X0p = 60;
	const wrap = (s, w, h) => `<svg viewBox="0 0 ${Math.max(w, 300)} ${h}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;

	return {
		ok: !!MODES[algo], names: Object.keys(MODES), info: MODES[algo], legend: MODES[algo]?.legend ?? [],
		first, gen, run: opt => RUN[algo](opt), draw,
		stats: st => [["сравнений", st.cmp ?? 0], ...(st.found ? [["найдено", st.found.length]] : [])],
	};
}

// ══ связь с движком ══════════════════════════════════════════════════════
const KEY = "substr";
const mk = spec => make({ ...spec, algo: String(spec[KEY]) });
function steps(spec) {
	const m = mk(spec);
	if (!m.ok) throw new Error(`${KEY}: неизвестный режим «${spec[KEY]}». Есть: ${m.names.join(", ")}`);
	const opt = m.first();
	Object.assign(spec, opt);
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

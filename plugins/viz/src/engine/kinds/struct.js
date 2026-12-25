// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД struct — перенос struct-viz.js в новый плеер.
//  В конспекте: ```viz ⏎ struct: ll-insert ⏎ data: [3, 7, 1] ⏎ value: 9 ⏎ index: 2 ⏎ ```
//
//  ЛЕК02:  ll-find   { data, index }        поиск узла по индексу
//          ll-insert { data, value, index } вставка в односвязный список
//          ll-remove { data, index }        удаление из односвязного списка
//          dynarray  { pushes, capacity }   добавление в конец с ростом ёмкости ×1.5
//          brackets  { s }                  проверка скобок стеком
//          floyd     { n, loop }            «черепаха и заяц»; loop — куда ведёт последний узел (−1 — цикла нет)
//  ЛЕК01:  loops     { n, k }               подсчёт операций в process_matrix
//          binsearch { data, key }          двоичный поиск low / mid / high
//  ЛЕК03:  swap      { a, b, mode }         обмен без памяти: mode "arith" или "xor"
//  ЛЕК05:  hash-chain { ops, m }            цепочки; ops: [["insert","cat",1], ["find","cat"], ["remove","cat"]]
//          hash-open  { ops, m }            открытая адресация, линейное пробирование, надгробия
//          counting  { data }               сортировка подсчётом
//          radix     { data }               поразрядная (LSD, по цифрам)
//          bucket    { data }               блочная, числа из [0, 1)
//  ЛЕК02 §5, билеты 12–13 (ops: [push 3, push 5, pop] или строкой "push 3, push 5, pop"):
//          queue     { ops }                очередь на связном списке: push, pop, front
//          stack     { ops }                стек на массиве: push, pop, top
//          deque     { ops }                дека: push_front, push_back, pop_front, pop_back, front, back
//          ring      { ops, cap }           кольцевая очередь: head, tail по модулю cap, count — пусто/полно
//          shunting  { expr }               сортировочная станция: инфикс → ОПЗ (+ − * / ^, скобки)
//          rpn       { expr } или { rpn }   вычисление ОПЗ стеком; expr переводится в ОПЗ без шагов
//  Шаги и рисунок кадра — те же, что в struct-viz.js (повторяют код лекций).
// ══════════════════════════════════════════════════════════════════════════

function make(input) {
	const algo = input?.algo ?? "ll-insert";
	const C = c => `var(--arc-${c})`;
	// новый стиль: мягкая заливка, свечение активных, скругления — как столбики sort
	const BG = `color-mix(in srgb, ${C("text")} 8%, ${C("bg-2")})`;      // нейтральная ячейка
	const LINE = `color-mix(in srgb, ${C("text")} 26%, transparent)`;   // нейтральная обводка
	const GLOW = c => c && c !== "green" && c !== "text-dim" ? `;filter:drop-shadow(0 0 7px color-mix(in srgb, ${C(c)} 50%, transparent))` : "";
	const FONT = "font-family:var(--font-interface)", MONO = "font-family:var(--font-monospace)";
	const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
	const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rint(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

	// ── примитивы рисования ───────────────────────────────────────────────────
	const T = (x, y, s, c = "text", size = 12, extra = "") =>
		`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${C(c)};font-size:${size}px;font-weight:700;${FONT};${extra}">${s}</text>`;
	const TL = (x, y, s, c = "text-dim", size = 11) =>
		`<text x="${x}" y="${y}" dominant-baseline="central" style="fill:${C(c)};font-size:${size}px;${FONT}">${s}</text>`;
	const box = (x, y, w, h, role, rx = 7) => {
		if (!role) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx + 2}" style="fill:${BG};stroke:${LINE};stroke-width:1.5"/>`;
		return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx + 2}" style="fill:color-mix(in srgb, ${C(role)} 28%, ${C("bg-2")});stroke:${C(role)};stroke-width:1.8${GLOW(role)}"/>`;
	};
	function arrow(x1, y1, x2, y2, c = "text-dim", dash = false, bend = 0) {
		const col = C(c), da = dash ? ";stroke-dasharray:5 4" : "";
		let path, ux, uy;
		if (bend) {
			const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - bend;
			path = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
			const l = Math.hypot(x2 - mx, y2 - my) || 1; ux = (x2 - mx) / l; uy = (y2 - my) / l;
		} else {
			path = `M${x1},${y1} L${x2},${y2}`;
			const l = Math.hypot(x2 - x1, y2 - y1) || 1; ux = (x2 - x1) / l; uy = (y2 - y1) / l;
		}
		const bx = x2 - ux * 8, by = y2 - uy * 8, nx = -uy * 4, ny = ux * 4;
		return `<path d="${path}" style="fill:none;stroke:${col};stroke-width:2;stroke-linecap:round${da}"/><polygon points="${x2},${y2} ${bx + nx},${by + ny} ${bx - nx},${by - ny}" style="fill:${col};stroke:${col};stroke-width:1;stroke-linejoin:round"/>`;
	}
	// ряд ячеек массива: roles {i: цвет}, ptr {имя: i}
	function cells(x0, y, vals, { roles = {}, ptr = {}, label = "", w = 40, idx = true, dim = {} } = {}) {
		let s = label ? TL(10, y + 15, label) : "";
		vals.forEach((v, i) => {
			const x = x0 + i * (w + 4);
			s += box(x, y, w, 30, roles[i]);
			s += T(x + w / 2, y + 15, v === null || v === undefined ? "" : v, dim[i] ? "text-dim" : "text", 12);
			if (idx) s += `<text x="${x + w / 2}" y="${y + 42}" text-anchor="middle" style="fill:${C("text-dim")};font-size:10.5px;${MONO}">${i}</text>`;
		});
		const lab = {};
		for (const [k, i] of Object.entries(ptr)) if (i !== null && i >= 0 && i < Math.max(vals.length, 1) + 1) (lab[i] ??= []).push(k);
		for (const [i, ks] of Object.entries(lab)) {
			const tx = ks.join(", "), cw = Math.max(24, tx.length * 7.5 + 14), cx = x0 + i * (w + 4) + w / 2, cy = y + (idx ? 56 : 44);
			s += `<rect x="${cx - cw / 2}" y="${cy - 10}" width="${cw}" height="20" rx="10" style="fill:color-mix(in srgb, ${C("orange")} 18%, transparent);stroke:color-mix(in srgb, ${C("orange")} 55%, transparent)"/>`;
			s += T(cx, cy, tx, "orange", 11, MONO);
		}
		return s;
	}
	const svgWrap = (h, s) => `<svg viewBox="0 0 600 ${h}" width="100%" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;

	// ── односвязный список ────────────────────────────────────────────────────
	// chain: [{v, role}], labels {i: [имена]}, float {v, at, toNext, fromPrev}, cut {at, bypass}
	function drawList(st) {
		const n = st.chain.length, gap = 92, x0 = 40, y = 110, w = 62;
		const X = i => x0 + i * gap;
		let s = "";
		const hasFloat = !!st.float;
		st.chain.forEach((nd, i) => {
			const x = X(i), cut = st.cut && st.cut.at === i;
			s += box(x, y, w, 34, cut ? "red" : nd.role);
			s += `<line x1="${x + 42}" y1="${y}" x2="${x + 42}" y2="${y + 34}" style="stroke:${LINE};stroke-width:1.2"/>`;
			s += T(x + 21, y + 17, nd.v, cut ? "text-dim" : "text", 13);
			s += `<circle cx="${x + 52}" cy="${y + 17}" r="3" style="fill:${C("text-dim")}"/>`;
			const skipPrev = hasFloat && st.float.fromPrev && i === st.float.at - 1;
			const bypass = st.cut && st.cut.bypass && i === st.cut.at - 1;
			if (i < n - 1 && !skipPrev && !bypass) s += arrow(x + 55, y + 17, X(i + 1) - 2, y + 17, cut ? "red" : "text-dim", cut);
			if (bypass && i + 2 < n) s += arrow(x + 55, y + 17, X(i + 2) - 2, y + 17, "teal", false, 60);
			if (bypass && i + 2 >= n) { s += arrow(x + 55, y + 17, X(i + 2) - 2, y + 17, "teal", false, 60); }
		});
		// null в конце
		const lastX = X(n);
		if (!(st.cut && st.cut.bypass && st.cut.at === n - 1 && false)) s += T(lastX + 8, y + 17, n ? "null" : "", "text-dim", 11, MONO);
		if (n && !(hasFloat && st.float.fromPrev && st.float.at === n)) s += arrow(X(n - 1) + 55, y + 17, lastX - 12, y + 17);
		// плавающий новый узел
		if (hasFloat) {
			const f = st.float, fx = f.at === 0 ? X(0) - 30 : X(f.at) - gap / 2 - 10, fy = 26;
			s += box(fx, fy, w, 34, "orange");
			s += `<line x1="${fx + 42}" y1="${fy}" x2="${fx + 42}" y2="${fy + 34}" style="stroke:${LINE};stroke-width:1.2"/>`;
			s += T(fx + 21, fy + 17, f.v, "text", 13) + `<circle cx="${fx + 52}" cy="${fy + 17}" r="3" style="fill:${C("text-dim")}"/>`;
			s += T(fx + 31, fy - 10, "node", "orange", 11, MONO);
			if (f.toNext) s += f.at < n ? arrow(fx + 55, fy + 30, X(f.at) + 10, y - 2, "orange") : arrow(fx + 55, fy + 30, X(n) + 4, y + 6, "orange");
			if (f.fromPrev && f.at > 0) s += arrow(X(f.at - 1) + 52, y - 2, fx + 6, fy + 34, "teal");
			if (f.head) s += T(fx + 31, fy + 50, "", "text");
		}
		// подписи-указатели под узлами
		const lab = {};
		for (const [k, i] of Object.entries(st.ptr ?? {})) if (i !== null && i !== undefined) (lab[i] ??= []).push(k);
		for (const [i, ks] of Object.entries(lab)) {
			if (i === "float") continue;
			s += T(X(+i) + 31, y + 58, ks.join(", "), "orange", 11, MONO);
		}
		if (st.headTo === "float" && hasFloat) s += T((st.float.at === 0 ? X(0) - 30 : X(st.float.at) - gap / 2 - 10) - 26, 43, "head →", "teal", 11, MONO);
		else if (n) s += T(X(0) - 4, y - 18, "head", "teal", 11, MONO);
		if (st.info) s += TL(10, 196, st.info, "text-dim", 11.5);
		return svgWrap(210, s);
	}
	const RUN = {};
	const listSteps = (arr, extra = {}) => arr.map(v => ({ v, role: null, ...extra }));

	RUN["ll-find"] = ({ data, index }) => {
		const S = [], ch = () => listSteps(data);
		S.push({ text: `Ищем узел с индексом ${index}. Сначала checkBounds: 0 ≤ ${index} < ${data.length} — индекс допустим.`, chain: ch() });
		let cur = 0, k = index;
		S.push({ text: `cur = head, index = ${k}`, chain: ch(), ptr: { cur } });
		while (k > 0) {
			k--; cur++;
			S.push({ text: `index > 0: index = ${k}, cur = cur->next`, chain: ch().map((n, i) => ({ ...n, role: i < cur ? "amber" : null })), ptr: { cur } });
		}
		S.push({ text: `index = 0 — вернуть cur: узел со значением ${data[cur]} (${index} переходов по next).`, chain: ch().map((n, i) => ({ ...n, role: i === cur ? "green" : i < cur ? "amber" : null })), ptr: { cur } });
		return S;
	};
	RUN["ll-insert"] = ({ data, value, index }) => {
		const S = [], base = listSteps(data);
		if (index === 0) {
			S.push({ text: `index = 0 — вставка в начало. Создаём node(${value}).`, chain: base, float: { v: value, at: 0 } });
			S.push({ text: "node->next = head", chain: base, float: { v: value, at: 0, toNext: true } });
			S.push({ text: "head = node", chain: base, float: { v: value, at: 0, toNext: true }, headTo: "float" });
			S.push({ text: `count++ — вставка в начало за O(1).`, chain: listSteps([value, ...data]).map((n, i) => ({ ...n, role: i === 0 ? "green" : null })) });
			return S;
		}
		S.push({ text: `index = ${index} > 0: идём к узлу перед местом вставки (index − 1 = ${index - 1}).`, chain: base, ptr: { cur: 0 } });
		for (let i = 1; i <= index - 1; i++) S.push({ text: `cur = cur->next (i = ${i})`, chain: base.map((n, j) => ({ ...n, role: j < i ? "amber" : null })), ptr: { cur: i } });
		const p = index - 1;
		S.push({ text: `Создаём node(${value}).`, chain: base.map((n, j) => ({ ...n, role: j === p ? "teal" : null })), ptr: { cur: p }, float: { v: value, at: index } });
		S.push({ text: `node->next = cur->next — новый узел смотрит на ${index < data.length ? data[index] : "nullptr"}.`, chain: base.map((n, j) => ({ ...n, role: j === p ? "teal" : null })), ptr: { cur: p }, float: { v: value, at: index, toNext: true } });
		S.push({ text: "cur->next = node — старая стрелка перенаправлена на новый узел.", chain: base.map((n, j) => ({ ...n, role: j === p ? "teal" : null })), ptr: { cur: p }, float: { v: value, at: index, toNext: true, fromPrev: true } });
		const res = [...data.slice(0, index), value, ...data.slice(index)];
		S.push({ text: `count++. Готово: ${index} шаг(ов) поиска, сама вставка — две записи указателей.`, chain: listSteps(res).map((n, j) => ({ ...n, role: j === index ? "green" : null })) });
		return S;
	};
	RUN["ll-remove"] = ({ data, index }) => {
		const S = [], base = listSteps(data);
		if (index === 0) {
			S.push({ text: "index = 0 — удаляем голову: toDelete = head.", chain: base, ptr: { toDelete: 0 } });
			S.push({ text: "head = head->next", chain: base, cut: { at: 0 }, ptr: { toDelete: 0 } });
			S.push({ text: "delete toDelete; count-- — удаление из начала за O(1).", chain: listSteps(data.slice(1)) });
			return S;
		}
		S.push({ text: `Идём к узлу перед удаляемым (index − 1 = ${index - 1}).`, chain: base, ptr: { prev: 0 } });
		for (let i = 1; i <= index - 1; i++) S.push({ text: `prev = prev->next (i = ${i})`, chain: base.map((n, j) => ({ ...n, role: j < i ? "amber" : null })), ptr: { prev: i } });
		const p = index - 1;
		S.push({ text: `toDelete = prev->next — это узел ${data[index]}.`, chain: base.map((n, j) => ({ ...n, role: j === p ? "teal" : null })), ptr: { prev: p, toDelete: index }, cut: { at: index } });
		S.push({ text: "prev->next = toDelete->next — узел выпал из цепочки.", chain: base.map((n, j) => ({ ...n, role: j === p ? "teal" : null })), ptr: { prev: p, toDelete: index }, cut: { at: index, bypass: true } });
		S.push({ text: "delete toDelete; count-- — память освобождена.", chain: listSteps([...data.slice(0, index), ...data.slice(index + 1)]) });
		return S;
	};

	// ── динамический массив ───────────────────────────────────────────────────
	function drawDyn(st) {
		let s = "";
		const w = Math.min(40, 520 / Math.max(st.cap, st.newCap ?? 0, 1) - 4);
		const row = (y, cap, vals, label, roles) => cells(110, y, Array.from({ length: cap }, (_, i) => i < vals.length ? vals[i] : ""), { roles, label, w });
		s += row(20, st.cap, st.arr, `array · cap ${st.cap}`, st.roles ?? {});
		if (st.newCap) s += row(100, st.newCap, st.newArr, `newArr · cap ${st.newCap}`, st.newRoles ?? {});
		s += TL(10, st.newCap ? 178 : 98, `size = ${st.size}, capacity = ${st.capNow}; копирований всего: ${st.copies}, добавлений: ${st.pushes} → в среднем ${st.pushes ? ((st.copies + st.pushes) / st.pushes).toFixed(2) : 0} записи на добавление`, "text-dim", 11.5);
		return svgWrap(st.newCap ? 196 : 114, s);
	}
	RUN.dynarray = ({ pushes, capacity }) => {
		const S = [];
		let arr = [], cap = capacity, copies = 0, n = 0;
		const snap = (text, o = {}) => S.push({ text, arr: arr.slice(), cap, size: arr.length, capNow: cap, copies, pushes: n, ...o });
		snap(`Пустой массив ёмкости ${cap}. Добавляем в конец: ${pushes.join(", ")}.`);
		for (const v of pushes) {
			if (arr.length >= cap) {
				let nc = Math.floor(cap * 1.5); if (nc <= arr.length) nc = arr.length + 1;
				snap(`size = ${arr.length} ≥ capacity = ${cap} — места нет: capacity × 1.5 = ${nc}, выделяем newArr.`, { newCap: nc, newArr: [] });
				const na = [];
				for (let i = 0; i < arr.length; i++) { na.push(arr[i]); copies++; }
				snap(`Копируем ${arr.length} элемент(ов) в newArr — O(n).`, { newCap: nc, newArr: na.slice(), newRoles: Object.fromEntries(na.map((_, i) => [i, "amber"])) });
				cap = nc; arr = na;
				snap("delete[] array; array = newArr — старый буфер освобождён.");
			}
			arr.push(v); n++;
			snap(`array[${arr.length - 1}] = ${v}; size++`, { roles: { [arr.length - 1]: "green" } });
		}
		snap(`Готово: ${n} добавлений, ${copies} копирований — дорогие шаги редкие, в среднем O(1*).`);
		return S;
	};

	// ── скобки ────────────────────────────────────────────────────────────────
	function drawBr(st) {
		let s = cells(110, 20, [...st.s], { roles: st.roles, ptr: st.pos >= 0 ? { c: st.pos } : {}, label: "строка", w: 34 });
		s += TL(10, 120, "стек");
		st.stack.forEach((c, i) => { s += box(110 + i * 38, 106, 34, 30, i === st.stack.length - 1 ? "sky" : null); s += T(127 + i * 38, 121, c, "text", 14); });
		if (!st.stack.length) s += TL(110, 121, "∅");
		if (st.stack.length) s += TL(110 + st.stack.length * 38 + 6, 121, "← вершина", "text-dim", 10.5);
		if (st.verdict) s += T(300, 166, st.verdict, st.ok ? "green" : "red", 14);
		return svgWrap(184, s);
	}
	RUN.brackets = ({ s }) => {
		const S = [], st = [], pairs = { ")": "(", "]": "[", "}": "{" };
		S.push({ text: `Проверяем «${s}». Стек пуст.`, s, pos: -1, stack: [], roles: {} });
		for (let i = 0; i < s.length; i++) {
			const c = s[i];
			if ("([{".includes(c)) { st.push(c); S.push({ text: `«${c}» — открывающая: push.`, s, pos: i, stack: st.slice(), roles: { [i]: "sky" } }); }
			else if (c in pairs) {
				if (!st.length) { S.push({ text: `«${c}» — закрывающая, а стек пуст.`, s, pos: i, stack: [], roles: { [i]: "red" }, verdict: "неправильная", ok: false }); return S; }
				const top = st.pop();
				const ok = top === pairs[c];
				S.push({ text: `«${c}» — закрывающая: pop() даёт «${top}» — ${ok ? "пара совпала" : `не пара для «${c}»`}.`, s, pos: i, stack: st.slice(), roles: { [i]: ok ? "green" : "red" }, ...(ok ? {} : { verdict: "неправильная", ok: false }) });
				if (!ok) return S;
			}
		}
		const ok = st.length === 0;
		S.push({ text: ok ? "Строка кончилась, стек пуст." : `Строка кончилась, в стеке осталось ${st.length}.`, s, pos: -1, stack: st.slice(), roles: {}, verdict: ok ? "правильная" : "неправильная", ok });
		return S;
	};

	// ── Флойд ─────────────────────────────────────────────────────────────────
	function drawFloyd(st) {
		const n = st.n, gap = Math.min(64, 540 / n), x0 = 40, y = 90;
		const X = i => x0 + i * gap;
		let s = "";
		for (let i = 0; i < n; i++) {
			const role = i === st.slow && i === st.fast ? "green" : i === st.slow ? "teal" : i === st.fast ? "orange" : null;
			s += `<circle cx="${X(i)}" cy="${y}" r="15" style="fill:${role ? `color-mix(in srgb, ${C(role)} 32%, ${C("bg-2")})` : BG};stroke:${role ? C(role) : LINE};stroke-width:2${GLOW(role)}"/>`;
			s += T(X(i), y, i, "text", 12);
			if (i < n - 1) s += arrow(X(i) + 16, y, X(i + 1) - 17, y);
		}
		if (st.loop >= 0) s += arrow(X(n - 1), y - 16, X(st.loop), y - 17, "lavender", false, 70);
		else s += T(X(n - 1) + 34, y, "null", "text-dim", 11, MONO);
		if (st.slow !== null && st.slow !== undefined) s += T(X(st.slow), y + 34, "🐢 slow", "teal", 11);
		if (st.fast !== null && st.fast !== undefined) s += T(X(st.fast), y + (st.fast === st.slow ? 50 : 34), "🐇 fast", "orange", 11);
		if (st.verdict) s += T(300, 170, st.verdict, st.ok ? "green" : "orange", 14);
		return svgWrap(186, s);
	}
	RUN.floyd = ({ n, loop }) => {
		const S = [], next = i => (i < n - 1 ? i + 1 : loop >= 0 ? loop : null);
		let slow = 0, fast = 0, it = 0;
		S.push({ text: `Список из ${n} узлов, ${loop >= 0 ? `последний ссылается на узел ${loop} — есть цикл` : "последний ссылается на nullptr"}. slow = fast = head.`, n, loop, slow, fast });
		while (fast !== null && next(fast) !== null) {
			it++;
			slow = next(slow); fast = next(next(fast));
			S.push({ text: `Итерация ${it}: slow на 1 шаг → ${slow}, fast на 2 шага → ${fast}.`, n, loop, slow, fast });
			if (slow === fast) { S.push({ text: `slow == fast — встретились в узле ${slow} за ${it} итераций: цикл есть.`, n, loop, slow, fast, verdict: "цикл найден", ok: true }); return S; }
		}
		S.push({ text: `fast дошёл до конца (${fast === null ? "fast = nullptr" : "fast->next = nullptr"}) — цикла нет.`, n, loop, slow, fast: fast === null ? null : fast, verdict: "цикла нет", ok: false });
		return S;
	};

	// ── двоичный поиск ────────────────────────────────────────────────────────
	function drawBin(st) {
		const roles = {};
		st.data.forEach((_, i) => { if (i < st.low || i > st.high) roles[i] = null; });
		if (st.mid !== null) roles[st.mid] = st.found ? "green" : "orange";
		const dim = Object.fromEntries(st.data.map((_, i) => [i, i < st.low || i > st.high]));
		let s = "";
		if (st.low <= st.high) {
			const w = Math.min(40, 500 / st.data.length - 4);
			s += `<rect x="${110 + st.low * (w + 4) - 3}" y="14" width="${(st.high - st.low + 1) * (w + 4) + 2}" height="42" rx="14" style="fill:${C("sky")};fill-opacity:.1;stroke:${C("sky")};stroke-opacity:.35"/>`;
			s += cells(110, 20, st.data, { roles, dim, ptr: { low: st.low, high: st.high, ...(st.mid !== null ? { mid: st.mid } : {}) }, label: `target = ${st.key}`, w });
		} else s += cells(110, 20, st.data, { dim: Object.fromEntries(st.data.map((_, i) => [i, true])), label: `target = ${st.key}`, w: Math.min(40, 500 / st.data.length - 4) });
		if (st.verdict) s += T(300, 112, st.verdict, st.found ? "green" : "red", 14);
		return svgWrap(128, s);
	}
	RUN.binsearch = ({ data, key }) => {
		const S = [];
		let low = 0, high = data.length - 1, cmp = 0;
		S.push({ text: `Ищем ${key}. low = 0, high = ${high}.`, data, key, low, high, mid: null, cmp });
		while (low <= high) {
			const mid = low + Math.floor((high - low) / 2);
			cmp++;
			if (data[mid] === key) { S.push({ text: `mid = ${mid}: arr[mid] = ${data[mid]} = target — найден, вернуть ${mid}.`, data, key, low, high, mid, found: true, cmp, verdict: `индекс ${mid}` }); return S; }
			if (data[mid] < key) { S.push({ text: `mid = ${low} + (${high} − ${low}) / 2 = ${mid}: arr[mid] = ${data[mid]} < ${key} → low = mid + 1 = ${mid + 1}`, data, key, low, high, mid, cmp }); low = mid + 1; }
			else { S.push({ text: `mid = ${low} + (${high} − ${low}) / 2 = ${mid}: arr[mid] = ${data[mid]} > ${key} → high = mid − 1 = ${mid - 1}`, data, key, low, high, mid, cmp }); high = mid - 1; }
		}
		S.push({ text: `low = ${low} > high = ${high} — отрезок пуст, вернуть −1.`, data, key, low, high, mid: null, cmp, verdict: "−1: нет в массиве" });
		return S;
	};

	// ── обмен без памяти ──────────────────────────────────────────────────────
	function drawSwap(st) {
		let s = "";
		const bits = v => (v & 255).toString(2).padStart(8, "0");
		[["a", st.a], ["b", st.b]].forEach(([name, v], r) => {
			const y = 22 + r * 52;
			s += T(30, y + 15, name, name === st.hot ? "orange" : "text", 15);
			s += box(52, y, 70, 30, name === st.hot ? "orange" : null) + T(87, y + 15, v, "text", 14);
			if (st.mode === "xor") [...bits(v)].forEach((b, i) => { s += box(150 + i * 32, y, 28, 30, b === "1" ? "sky" : null, 6) + T(164 + i * 32, y + 15, b, b === "1" ? "text" : "text-dim", 13); });
		});
		if (st.op) s += T(300, 140, st.op, "amber", 14, MONO);
		return svgWrap(158, s);
	}
	RUN.swap = ({ a, b, mode }) => {
		const S = [], ops = mode === "xor" ? [["a", "a = a ^ b", (x, y) => [x ^ y, y]], ["b", "b = a ^ b", (x, y) => [x, x ^ y]], ["a", "a = a ^ b", (x, y) => [x ^ y, y]]]
			: [["a", "a = a + b", (x, y) => [x + y, y]], ["b", "b = a − b", (x, y) => [x, x - y]], ["a", "a = a − b", (x, y) => [x - y, y]]];
		S.push({ text: `Исходно a = ${a}, b = ${b}. &a ≠ &b — разные переменные, меняем.`, a, b, mode });
		for (const [hot, op, f] of ops) {
			[a, b] = f(a, b);
			S.push({ text: `${op} → a = ${a}, b = ${b}${mode === "xor" ? " (XOR — побитово: 1, где биты разные)" : ""}`, a, b, mode, hot, op });
		}
		S.push({ text: `Готово: значения поменялись без третьей переменной.`, a, b, mode });
		return S;
	};

	// ── хэш-таблицы ───────────────────────────────────────────────────────────
	const MASK = (1n << 64n) - 1n;
	function hashOf(key, m) { let h = 0n; for (const ch of new TextEncoder().encode(key)) h = (h * 31n + BigInt(ch)) & MASK; return Number(h % BigInt(m)); }
	function drawChain(st) {
		let s = "";
		st.table.forEach((chain, i) => {
			const y = 14 + i * 36;
			s += box(40, y, 34, 28, i === st.bucket ? "orange" : null) + T(57, y + 14, i, "text-dim", 11, MONO);
			let x = 100;
			chain.forEach((nd, j) => {
				const role = i === st.bucket && j === st.at ? st.atRole ?? "amber" : null;
				s += arrow(x - 22, y + 14, x - 2, y + 14);
				s += box(x, y, 78, 28, role) + T(x + 39, y + 14, `${nd.k}: ${nd.v}`, "text", 11);
				x += 100;
			});
		});
		if (st.info) s += TL(10, 14 + st.table.length * 36 + 12, st.info, "text-dim", 11.5);
		return svgWrap(14 + st.table.length * 36 + 26, s);
	}
	RUN["hash-chain"] = ({ ops, m }) => {
		const S = [], table = Array.from({ length: m }, () => []);
		const cp = () => table.map(c => c.map(n => ({ ...n })));
		S.push({ text: `Пустая таблица на ${m} корзин. hash(key) = (Σ hash·31 + символ) mod ${m}.`, table: cp() });
		for (const [op, k, v] of ops) {
			const b = hashOf(k, m);
			S.push({ text: `${op}("${k}"${v !== undefined ? `, ${v}` : ""}): hash("${k}") = ${b} — корзина ${b}.`, table: cp(), bucket: b, info: table[b].length ? `в корзине ${table[b].length} эл. — идём по цепочке` : "корзина пуста" });
			let j = 0, hit = -1;
			for (const nd of table[b]) { S.push({ text: `сравниваем ключ «${nd.k}» с «${k}» — ${nd.k === k ? "совпал" : "не тот"}.`, table: cp(), bucket: b, at: j }); if (nd.k === k) { hit = j; break; } j++; }
			if (op === "insert") {
				if (hit >= 0) { table[b][hit].v = v; S.push({ text: `ключ уже есть — обновляем значение на ${v}.`, table: cp(), bucket: b, at: hit, atRole: "green" }); }
				else { table[b].push({ k, v }); S.push({ text: `ключа нет — push_back в конец цепочки${table[b].length > 1 ? " (коллизия!)" : ""}.`, table: cp(), bucket: b, at: table[b].length - 1, atRole: "green" }); }
			} else if (op === "find") S.push({ text: hit >= 0 ? `найден: value = ${table[b][hit].v}.` : "дошли до конца цепочки — ключа нет, find вернул false.", table: cp(), bucket: b, at: hit, atRole: hit >= 0 ? "green" : null });
			else if (op === "remove") {
				if (hit >= 0) { table[b].splice(hit, 1); S.push({ text: "erase — узел удалён из цепочки.", table: cp(), bucket: b }); }
				else S.push({ text: "ключа нет — remove вернул false.", table: cp(), bucket: b });
			}
		}
		S.push({ text: "Операции выполнены.", table: cp() });
		return S;
	};
	function drawOpen(st) {
		const w = Math.min(54, 560 / st.table.length - 4);
		let s = "";
		st.table.forEach((e, i) => {
			const x = 20 + i * (w + 4), y = 30;
			const role = i === st.probe ? st.probeRole ?? "orange" : i === st.firstTomb ? "lavender" : e.state === "T" ? null : null;
			s += box(x, y, w, 40, role);
			s += T(x + w / 2, y + 14, e.state === "O" ? e.k : e.state === "T" ? "†" : "", e.state === "T" ? "text-dim" : "text", 11);
			if (e.state === "O") s += T(x + w / 2, y + 29, e.v, "text-dim", 10);
			s += `<text x="${x + w / 2}" y="${y + 54}" text-anchor="middle" style="fill:${C("text-dim")};font-size:10.5px;${MONO}">${i}</text>`;
			if (i === st.home) s += T(x + w / 2, y - 12, "hash", "teal", 10, MONO);
		});
		s += TL(10, 112, "† — надгробие (TOMBSTONE): ячейка была занята, её удалили; пустая — EMPTY", "text-dim", 11);
		return svgWrap(126, s);
	}
	RUN["hash-open"] = ({ ops, m }) => {
		const S = [], table = Array.from({ length: m }, () => ({ state: "E" }));
		const cp = () => table.map(e => ({ ...e }));
		S.push({ text: `Пустая таблица на ${m} ячеек, линейное пробирование: (index + i) mod ${m}.`, table: cp() });
		for (const [op, k, v] of ops) {
			const h = hashOf(k, m);
			S.push({ text: `${op}("${k}"${v !== undefined ? `, ${v}` : ""}): hash = ${h}.`, table: cp(), home: h });
			let firstTomb = -1, done = false;
			for (let i = 0; i < m && !done; i++) {
				const c = (h + i) % m, e = table[c];
				if (op === "insert") {
					if (e.state === "O") {
						if (e.k === k) { e.v = v; S.push({ text: `ячейка ${c}: «${k}» уже здесь — обновляем значение.`, table: cp(), home: h, probe: c, probeRole: "green" }); done = true; }
						else S.push({ text: `ячейка ${c} занята «${e.k}» — пробуем следующую.`, table: cp(), home: h, probe: c, firstTomb });
					} else if (e.state === "T") {
						if (firstTomb === -1) firstTomb = c;
						S.push({ text: `ячейка ${c} — надгробие${firstTomb === c ? ", запоминаем как первое" : ""}; идём дальше: ключ может стоять за ним.`, table: cp(), home: h, probe: c, firstTomb });
					} else {
						const t = firstTomb !== -1 ? firstTomb : c;
						table[t] = { state: "O", k, v };
						S.push({ text: `ячейка ${c} пуста — ключа нет; кладём в ${firstTomb !== -1 ? `первое надгробие ${t}` : `ячейку ${t}`}.`, table: cp(), home: h, probe: t, probeRole: "green" });
						done = true;
					}
				} else {
					if (e.state === "E") { S.push({ text: `ячейка ${c} пуста — дальше ключа быть не может: ${op} вернул false.`, table: cp(), home: h, probe: c, probeRole: "red" }); done = true; }
					else if (e.state === "O" && e.k === k) {
						if (op === "remove") { e.state = "T"; S.push({ text: `нашли «${k}» в ${c} — ставим надгробие (не EMPTY, иначе оборвём цепочку поиска).`, table: cp(), home: h, probe: c, probeRole: "lavender" }); }
						else S.push({ text: `нашли «${k}» в ячейке ${c}: value = ${e.v}.`, table: cp(), home: h, probe: c, probeRole: "green" });
						done = true;
					} else S.push({ text: `ячейка ${c}: ${e.state === "T" ? "надгробие" : `«${e.k}»`} — не тот, идём дальше.`, table: cp(), home: h, probe: c });
				}
			}
			if (!done && op === "insert" && firstTomb !== -1) { table[firstTomb] = { state: "O", k, v }; S.push({ text: `пустых нет — кладём в первое надгробие ${firstTomb}.`, table: cp(), home: h, probe: firstTomb, probeRole: "green" }); }
		}
		S.push({ text: "Операции выполнены.", table: cp() });
		return S;
	};

	// ── сортировки за линейное время ──────────────────────────────────────────
	function drawCnt(st) {
		const w = Math.min(36, 520 / Math.max(st.arr.length, st.count.length) - 4);
		let s = cells(110, 14, st.arr, { roles: st.aRoles ?? {}, label: st.aLabel ?? "arr", w, ptr: st.aPtr ?? {} });
		s += cells(110, 92, st.count, { roles: st.cRoles ?? {}, label: st.cLabel ?? "count", w });
		s += cells(110, 170, st.out, { roles: st.oRoles ?? {}, label: "output", w });
		return svgWrap(226, s);
	}
	RUN.counting = ({ data }) => {
		const S = [], max = Math.max(...data), count = Array(max + 1).fill(0), out = Array(data.length).fill(null);
		const snap = (text, o = {}) => S.push({ text, arr: data, count: count.slice(), out: out.slice(), ...o });
		snap(`maxVal = ${max} → массив count на ${max + 1} ячеек (индекс = значение).`);
		data.forEach((x, i) => { count[x]++; snap(`count[${x}]++ — встретили ${x}.`, { aRoles: { [i]: "amber" }, cRoles: { [x]: "amber" } }); });
		for (let i = 1; i <= max; i++) { count[i] += count[i - 1]; snap(`count[${i}] += count[${i - 1}] → ${count[i]}: столько элементов ≤ ${i}.`, { cRoles: { [i]: "sky" }, cLabel: "префиксы" }); }
		for (let i = data.length - 1; i >= 0; i--) {
			const x = data[i], pos = count[x] - 1;
			out[pos] = x; count[x]--;
			snap(`i = ${i}: arr[i] = ${x} → output[count[${x}] − 1] = output[${pos}]; count[${x}]-- (с конца — сортировка устойчива).`, { aRoles: { [i]: "orange" }, cRoles: { [x]: "orange" }, oRoles: { [pos]: "green" }, cLabel: "префиксы" });
		}
		snap("arr = output — отсортировано за O(n + k).", { oRoles: Object.fromEntries(out.map((_, i) => [i, "green"])) });
		return S;
	};
	RUN.radix = ({ data }) => {
		const S = [];
		let arr = data.slice();
		const max = Math.max(...arr);
		const digitStr = (v, exp) => { const s = String(v), k = String(exp).length - 1, pos = s.length - 1 - k; return pos < 0 ? `0·${s}` : s; };
		S.push({ text: `maxVal = ${max}: проходов столько, сколько цифр в ${max}. Каждый проход — устойчивая сортировка подсчётом по одной цифре.`, arr, count: Array(10).fill(0), out: Array(arr.length).fill(null), cLabel: "count 0–9" });
		for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
			const count = Array(10).fill(0), out = Array(arr.length).fill(null), d = v => Math.floor(v / exp) % 10;
			const name = exp === 1 ? "единиц" : exp === 10 ? "десятков" : exp === 100 ? "сотен" : `разряда ${exp}`;
			arr.forEach((v, i) => count[d(v)]++);
			S.push({ text: `exp = ${exp}, цифра ${name}: ${arr.map(v => `${v}→${d(v)}`).join(", ")}; count посчитан.`, arr, count: count.slice(), out: out.slice(), cLabel: "count 0–9" });
			for (let i = 1; i < 10; i++) count[i] += count[i - 1];
			S.push({ text: "префиксные суммы: count[d] — сколько чисел с цифрой ≤ d.", arr, count: count.slice(), out: out.slice(), cLabel: "префиксы" });
			for (let i = arr.length - 1; i >= 0; i--) {
				const x = arr[i], pos = count[d(x)] - 1;
				out[pos] = x; count[d(x)]--;
				S.push({ text: `i = ${i}: ${x} (цифра ${d(x)}) → output[${pos}]`, arr, count: count.slice(), out: out.slice(), aRoles: { [i]: "orange" }, cRoles: { [d(x)]: "orange" }, oRoles: { [pos]: "green" }, cLabel: "префиксы" });
			}
			arr = out.slice();
			S.push({ text: `проход по разряду ${name} готов: ${arr.join(", ")}.`, arr, count: Array(10).fill(0), out: arr, oRoles: Object.fromEntries(arr.map((_, i) => [i, "green"])), cLabel: "count 0–9" });
		}
		return S;
	};
	function drawBucket(st) {
		const n = st.arr.length, w = Math.min(52, 520 / n - 4);
		let s = cells(110, 12, st.arr.map(v => v.toFixed(2)), { roles: st.aRoles ?? {}, label: "arr", w });
		const top = 84;
		s += TL(10, top + 12, "корзины");
		st.buckets.forEach((b, i) => {
			const x = 110 + i * (w + 4);
			s += `<rect x="${x}" y="${top}" width="${w}" height="${Math.max(30, b.length * 22 + 8)}" rx="7" style="fill:${i === st.bk ? `color-mix(in srgb, ${C("orange")} 22%, ${C("bg-2")})` : BG};stroke:${i === st.bk ? C("orange") : C("text-dim")};stroke-width:1.4"/>`;
			b.forEach((v, j) => { s += T(x + w / 2, top + 14 + j * 22, v.toFixed(2), "text", 10.5); });
			s += `<text x="${x + w / 2}" y="${top - 6}" text-anchor="middle" style="fill:${C("text-dim")};font-size:10.5px;${MONO}">${i}</text>`;
		});
		const h = top + Math.max(30, Math.max(...st.buckets.map(b => b.length)) * 22 + 8) + 20;
		if (st.out) s += cells(110, h, st.out.map(v => v === null ? "" : v.toFixed(2)), { roles: st.oRoles ?? {}, label: "результат", w });
		return svgWrap(h + 58, s);
	}
	RUN.bucket = ({ data }) => {
		const S = [], n = data.length, buckets = Array.from({ length: n }, () => []);
		const cp = () => buckets.map(b => b.slice());
		S.push({ text: `n = ${n} корзин; число x идёт в корзину ⌊n · x⌋ = ⌊${n} · x⌋.`, arr: data, buckets: cp() });
		data.forEach((x, i) => { let b = Math.floor(n * x); if (b >= n) b = n - 1; buckets[b].push(x); S.push({ text: `${x.toFixed(2)} → ⌊${n} · ${x.toFixed(2)}⌋ = ${b}`, arr: data, buckets: cp(), aRoles: { [i]: "amber" }, bk: b }); });
		buckets.forEach((b, i) => { if (b.length > 1) { b.sort((p, q) => p - q); S.push({ text: `сортируем корзину ${i} (std::sort): ${b.map(v => v.toFixed(2)).join(", ")}`, arr: data, buckets: cp(), bk: i }); } });
		const out = Array(n).fill(null);
		let k = 0;
		buckets.forEach((b, i) => b.forEach(v => { out[k] = v; S.push({ text: `выписываем корзину ${i}: arr[${k}] = ${v.toFixed(2)}`, arr: data, buckets: cp(), bk: i, out: out.slice(), oRoles: { [k]: "green" } }); k++; }));
		S.push({ text: "Готово: при равномерных данных в корзине в среднем по одному числу — O(n).", arr: data, buckets: cp(), out, oRoles: Object.fromEntries(out.map((_, i) => [i, "green"])) });
		return S;
	};

	// ── подсчёт операций во вложенных циклах ──────────────────────────────────
	function drawLoops(st) {
		let s = TL(10, 16, "итерации (i, j): каждая клетка — 2 операции (a += 1, b += 2)");
		const w = Math.min(46, 360 / Math.max(st.k, 1));
		for (let i = 0; i < st.n; i++) for (let j = 0; j < st.k; j++) {
			const x = 90 + j * (w + 4), y = 34 + i * 36, done = i < st.i || (i === st.i && j < st.j), now = i === st.i && j === st.j;
			s += box(x, y, w, 30, now ? "orange" : done ? "teal" : null, 6) + T(x + w / 2, y + 15, done || now ? "+2" : "", done ? "text-dim" : "text", 11);
		}
		for (let i = 0; i < st.n; i++) s += T(60, 49 + i * 36, `i = ${i}`, i === st.i ? "orange" : "text-dim", 11, MONO);
		for (let j = 0; j < st.k; j++) s += T(90 + j * (w + 4) + w / 2, 34 + st.n * 36 + 10, `j=${j}`, j === st.j ? "orange" : "text-dim", 10, MONO);
		const y = 34 + st.n * 36 + 34;
		s += T(300, y, `a = ${st.a}, b = ${st.b}`, "text", 13, MONO) + T(300, y + 24, `операций: ${st.ops}`, st.fin ? "green" : "amber", 14);
		return svgWrap(y + 40, s);
	}
	RUN.loops = ({ n, k }) => {
		const S = [];
		let a = 0, b = 0, ops = 2;
		S.push({ text: `int a = 0; int b = 0; — 2 операции до циклов.`, n, k, i: -1, j: -1, a, b, ops });
		for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
			a += 1; b += 2; ops += 2;
			S.push({ text: `i = ${i}, j = ${j}: a += 1, b += 2 → ещё 2 операции`, n, k, i, j, a, b, ops });
		}
		S.push({ text: `Итого T(${n}, ${k}) = 2 + 2 · ${n} · ${k} = ${ops}. Внутреннее тело выполнилось n · k = ${n * k} раз.`, n, k, i: n, j: 0, a, b, ops, fin: true });
		return S;
	};

	// ══ ЛЕК02 §5 и билеты 12–13: очередь, кольцевая очередь, стек, дека, ОПЗ ══
	//  ops — список операций: [push 3, push 5, pop] или строкой "push 3, push 5, pop"
	const parseOps = ops => (Array.isArray(ops) ? ops : String(ops ?? "").split(/[,;]/))
		.map(o => Array.isArray(o) ? o.map(String) : String(o).trim().split(/\s+/))
		.filter(o => o[0])
		.map(([op, v]) => [op.toLowerCase().replace(/-/g, "_"), v === undefined ? undefined : isNaN(+v) ? v : +v]);
	const OPN = {
		push: "push", enqueue: "push", add: "push", push_back: "push_back", pushback: "push_back", addlast: "push_back",
		push_front: "push_front", pushfront: "push_front", addfirst: "push_front",
		pop: "pop", dequeue: "pop", poll: "pop", pop_front: "pop_front", popfront: "pop_front", pop_back: "pop_back", popback: "pop_back",
		front: "front", peek: "peek", top: "peek", back: "back",
	};
	const opName = op => OPN[op] ?? op;
	const badOp = (op, ok) => { throw new Error(`struct: операция «${op}» здесь не бывает. Есть: ${ok.join(", ")}`); };
	const randOps = (kind) => {
		const v = () => rint(1, 99), out = [];
		if (kind === "deque") {
			out.push(["push_back", v()], ["push_back", v()], ["push_front", v()], ["push_front", v()], ["pop_back"], ["push_back", v()], ["pop_front"], ["front"], ["pop_front"], ["back"]);
			return out;
		}
		const n = rint(3, 4);
		for (let i = 0; i < n; i++) out.push(["push", v()]);
		out.push([kind === "stack" ? "peek" : "front"], ["pop"], ["push", v()], ["pop"], ["pop"]);
		return out;
	};
	const opsText = ops => ops.map(([o, v]) => v === undefined ? o : `${o} ${v}`).join(", ");

	// цепочка узлов: items [{v, role}], подписи над/под крайними, двойные стрелки для деки
	function drawChainQ(st, { both = false } = {}) {
		const n = st.items.length, gap = both ? 84 : 80, w = 52, y = 70;
		const x0 = Math.max(60, 300 - (n * gap) / 2);
		const X = i => x0 + i * gap;
		let s = "";
		st.items.forEach((it, i) => {
			s += box(X(i), y, w, 34, it.role) + T(X(i) + w / 2, y + 17, it.v, it.role === "red" ? "text-dim" : "text", 13);
			if (i < n - 1) {
				s += arrow(X(i) + w + 2, y + (both ? 11 : 17), X(i + 1) - 3, y + (both ? 11 : 17), "text-dim");
				if (both) s += arrow(X(i + 1) - 3, y + 24, X(i) + w + 2, y + 24, "text-dim");
			}
		});
		if (!n) s += T(300, y + 17, "пусто — head = tail = nullptr", "text-dim", 12, MONO);
		if (n) {
			const L = both ? "front" : "head", Rn = both ? "back" : "tail";
			if (n === 1) s += T(X(0) + w / 2, y + 52, `${L}, ${Rn}`, "teal", 11, MONO);
			else { s += T(X(0) + w / 2, y + 52, L, "teal", 11, MONO); s += T(X(n - 1) + w / 2, y + 52, Rn, "teal", 11, MONO); }
			s += T(X(0) - 26, y + 17, both ? "⇆" : "←", "text-dim", 13) + T(X(0) - 26, y - 6, both ? "" : "pop", "red", 10.5, MONO);
			s += T(X(n - 1) + w + 26, y + 17, both ? "⇆" : "←", "text-dim", 13) + T(X(n - 1) + w + 26, y - 6, both ? "" : "push", "green", 10.5, MONO);
		}
		if (st.out !== undefined) s += T(300, 22, `вернули ${st.out}`, "orange", 13);
		if (st.err) s += T(300, 22, st.err, "red", 13);
		s += TL(10, 150, `size = ${n}`, "text-dim", 11.5);
		return svgWrap(166, s);
	}
	RUN.queue = ({ ops }) => {
		const S = [], q = [];
		const items = (o = {}) => q.map((v, i) => ({ v, role: o[i] ?? null }));
		S.push({ text: `Очередь на связном списке: head — откуда берём, tail — куда кладём (FIFO). Операции: ${opsText(ops)}.`, items: items() });
		for (const [raw, v] of ops) {
			const op = opName(raw);
			if (op === "push") {
				q.push(v);
				S.push({ text: `push(${v}): Node* n = new Node(${v}); ${q.length > 1 ? "tail->next = n" : "очередь была пуста → head = n"}; tail = n; size++. O(1).`, items: items({ [q.length - 1]: "green" }) });
			} else if (op === "pop") {
				if (!q.length) { S.push({ text: "pop(): head == nullptr — очередь пуста, извлекать нечего (исключение).", items: items(), err: "очередь пуста" }); continue; }
				S.push({ text: `pop(): берём из начала — head указывает на ${q[0]}.`, items: items({ 0: "red" }) });
				const x = q.shift();
				S.push({ text: `x = head->value = ${x}; head = head->next${q.length ? "" : "; head стал nullptr → tail = nullptr"}; delete; size--. Вернули ${x}. O(1).`, items: items(), out: x });
			} else if (op === "front" || op === "peek") {
				S.push(q.length ? { text: `front(): смотрим на head, не извлекая: ${q[0]}.`, items: items({ 0: "orange" }), out: q[0] } : { text: "front(): очередь пуста.", items: items(), err: "очередь пуста" });
			} else badOp(raw, ["push", "pop", "front"]);
		}
		S.push({ text: `Готово. Первым пришёл — первым ушёл: элементы выходят в порядке добавления.`, items: items() });
		return S;
	};
	RUN.deque = ({ ops }) => {
		const S = [], q = [];
		const items = (o = {}) => q.map((v, i) => ({ v, role: o[i] ?? null }));
		S.push({ text: `Дека (двусторонняя очередь) на двусвязном списке: добавлять и удалять можно с обоих концов за O(1). Операции: ${opsText(ops)}.`, items: items() });
		for (const [raw, v] of ops) {
			const op = opName(raw === "push" ? "push_back" : raw === "pop" ? "pop_front" : raw);
			if (op === "push_back") { q.push(v); S.push({ text: `push_back(${v}): новый узел после back; ${q.length > 1 ? "back->next = n, n->prev = back" : "дека была пуста → front = n"}; back = n.`, items: items({ [q.length - 1]: "green" }) }); }
			else if (op === "push_front") { q.unshift(v); S.push({ text: `push_front(${v}): новый узел перед front; ${q.length > 1 ? "n->next = front, front->prev = n" : "дека была пуста → back = n"}; front = n.`, items: items({ 0: "green" }) }); }
			else if (op === "pop_front" || op === "pop_back") {
				const fr = op === "pop_front";
				if (!q.length) { S.push({ text: `${op}(): дека пуста.`, items: items(), err: "дека пуста" }); continue; }
				S.push({ text: `${op}(): удаляем с ${fr ? "начала" : "конца"} — узел ${fr ? q[0] : q[q.length - 1]}.`, items: items({ [fr ? 0 : q.length - 1]: "red" }) });
				const x = fr ? q.shift() : q.pop();
				S.push({ text: `${fr ? "front = front->next; front->prev = nullptr" : "back = back->prev; back->next = nullptr"}${q.length ? "" : " — дека опустела, front = back = nullptr"}; delete. Вернули ${x}.`, items: items(), out: x });
			} else if (op === "front" || op === "back" || op === "peek") {
				const fr = op !== "back";
				S.push(q.length ? { text: `${fr ? "front" : "back"}(): ${fr ? q[0] : q[q.length - 1]}.`, items: items({ [fr ? 0 : q.length - 1]: "orange" }), out: fr ? q[0] : q[q.length - 1] } : { text: `${op}(): дека пуста.`, items: items(), err: "дека пуста" });
			} else badOp(raw, ["push_front", "push_back", "pop_front", "pop_back", "front", "back"]);
		}
		S.push({ text: `Готово. Только push_back + pop_front — это очередь, только push_back + pop_back — стек.`, items: items() });
		return S;
	};

	function drawStack(st) {
		const n = st.items.length, w = 70, hh = 32, x = 250, yb = 210;
		let s = "";
		s += `<path d="M${x - 8},${yb - Math.max(n, 4) * (hh + 4) - 6} L${x - 8},${yb + 6} L${x + w + 8},${yb + 6} L${x + w + 8},${yb - Math.max(n, 4) * (hh + 4) - 6}" style="fill:none;stroke:${LINE};stroke-width:2;stroke-linecap:round"/>`;
		st.items.forEach((it, i) => {
			const y = yb - (i + 1) * (hh + 4);
			s += box(x, y, w, hh, it.role) + T(x + w / 2, y + hh / 2, it.v, it.role === "red" ? "text-dim" : "text", 13);
			s += `<text x="${x - 20}" y="${y + hh / 2}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text-dim")};font-size:10.5px;${MONO}">${i}</text>`;
		});
		if (n) { const y = yb - n * (hh + 4); s += T(x + w + 44, y + hh / 2, `← top = ${n - 1}`, "teal", 11.5, MONO); }
		else s += T(x + w / 2, yb - 20, "пусто", "text-dim", 12, MONO);
		if (st.out !== undefined) s += T(x + w + 150, 60, `вернули ${st.out}`, "orange", 13);
		if (st.err) s += T(x + w + 150, 60, st.err, "red", 13);
		s += TL(10, yb, `size = ${n}`, "text-dim", 11.5);
		return svgWrap(226, s);
	}
	RUN.stack = ({ ops }) => {
		const S = [], a = [];
		const items = (o = {}) => a.map((v, i) => ({ v, role: o[i] ?? null }));
		S.push({ text: `Стек на массиве: всё делается с вершины top (LIFO). Операции: ${opsText(ops)}.`, items: items() });
		for (const [raw, v] of ops) {
			const op = opName(raw);
			if (op === "push") { a.push(v); S.push({ text: `push(${v}): data[++top] = ${v} → top = ${a.length - 1}. O(1)*.`, items: items({ [a.length - 1]: "green" }) }); }
			else if (op === "pop") {
				if (!a.length) { S.push({ text: "pop(): top = −1 — стек пуст (исключение / underflow).", items: items(), err: "стек пуст" }); continue; }
				S.push({ text: `pop(): снимаем вершину data[${a.length - 1}] = ${a[a.length - 1]}.`, items: items({ [a.length - 1]: "red" }) });
				const x = a.pop();
				S.push({ text: `return data[top−−] → вернули ${x}, top = ${a.length - 1}. O(1).`, items: items(), out: x });
			} else if (op === "peek" || op === "front") {
				S.push(a.length ? { text: `top(): смотрим на вершину, не снимая: ${a[a.length - 1]}.`, items: items({ [a.length - 1]: "orange" }), out: a[a.length - 1] } : { text: "top(): стек пуст.", items: items(), err: "стек пуст" });
			} else badOp(raw, ["push", "pop", "top"]);
		}
		S.push({ text: `Готово. Последним пришёл — первым ушёл: снимаем в обратном порядке.`, items: items() });
		return S;
	};

	// кольцевая очередь: массив cap, head — откуда берём, tail — куда кладём, count
	function drawRing(st) {
		const cap = st.a.length, cx = 300, cy = 118, R = 78, cw = 44;
		let s = "";
		s += `<circle cx="${cx}" cy="${cy}" r="${R}" style="fill:none;stroke:${LINE};stroke-width:1.5;stroke-dasharray:3 5"/>`;
		for (let i = 0; i < cap; i++) {
			const ang = -Math.PI / 2 + (2 * Math.PI * i) / cap, x = cx + R * Math.cos(ang), y = cy + R * Math.sin(ang);
			const used = st.used[i], role = st.roles?.[i] ?? (used ? "sky" : null);
			s += box(x - cw / 2, y - 16, cw, 32, role) + T(x, y, used || st.roles?.[i] === "red" ? st.a[i] ?? "" : "", used ? "text" : "text-dim", 13);
			s += `<text x="${cx + (R + 38) * Math.cos(ang)}" y="${cy + (R + 38) * Math.sin(ang)}" text-anchor="middle" dominant-baseline="central" style="fill:${C("text-dim")};font-size:10.5px;${MONO}">${i}</text>`;
		}
		// стрелки head и tail из центра
		const pt = (i, r) => { const ang = -Math.PI / 2 + (2 * Math.PI * i) / cap; return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)]; };
		const [hx, hy] = pt(st.head, R - 26), [tx, ty] = pt(st.tail, R - 26);
		if (st.head === st.tail) s += arrow(cx, cy, hx, hy, "orange") + T(cx, cy + 14, "head = tail", "orange", 10.5, MONO);
		else { s += arrow(cx, cy, hx, hy, "red") + arrow(cx, cy, tx, ty, "green"); s += T((cx + hx) / 2 + 12, (cy + hy) / 2, "head", "red", 10.5, MONO) + T((cx + tx) / 2 + 12, (cy + ty) / 2, "tail", "green", 10.5, MONO); }
		// линейный вид массива
		s += cells(110, 238, st.a.map((v, i) => st.used[i] ? v : ""), { roles: Object.fromEntries(st.a.map((_, i) => [i, st.roles?.[i] ?? (st.used[i] ? "sky" : null)])), ptr: st.head === st.tail ? { "head, tail": st.head } : { head: st.head, tail: st.tail }, label: "data[]", w: 40 });
		s += TL(10, 322, `count = ${st.count} из ${cap}${st.count === 0 ? " — пусто" : st.count === cap ? " — полно" : ""}`, st.count === 0 || st.count === cap ? "amber" : "text-dim", 12);
		if (st.out !== undefined) s += T(500, 30, `вернули ${st.out}`, "orange", 13);
		if (st.err) s += T(500, 30, st.err, "red", 13);
		return svgWrap(336, s);
	}
	RUN.ring = ({ ops, cap }) => {
		const S = [], a = Array(cap).fill(null), used = Array(cap).fill(false);
		let head = 0, tail = 0, count = 0;
		const snap = (text, o = {}) => S.push({ text, a: a.slice(), used: used.slice(), head, tail, count, ...o });
		snap(`Кольцевая очередь на массиве из ${cap} ячеек: head — откуда берём, tail — куда положим следующий, индексы растут по модулю ${cap}. Пусто: count == 0, полно: count == ${cap}. Операции: ${opsText(ops)}.`);
		for (const [raw, v] of ops) {
			const op = opName(raw);
			if (op === "push") {
				if (count === cap) { snap(`push(${v}): count == capacity = ${cap} — очередь полна, класть некуда (переполнение). head == tail, но это «полно», а не «пусто» — их различает count.`, { err: "очередь полна", roles: { [tail]: "red" } }); continue; }
				a[tail] = v; used[tail] = true;
				const was = tail;
				tail = (tail + 1) % cap; count++;
				snap(`push(${v}): data[tail = ${was}] = ${v}; tail = (${was} + 1) % ${cap} = ${tail}${was + 1 === cap ? " — перескочили в начало массива" : ""}; count = ${count}.`, { roles: { [was]: "green" } });
			} else if (op === "pop") {
				if (count === 0) { snap(`pop(): count == 0 — очередь пуста (head == tail = ${head}).`, { err: "очередь пуста" }); continue; }
				const x = a[head], was = head;
				used[head] = false;
				head = (head + 1) % cap; count--;
				snap(`pop(): x = data[head = ${was}] = ${x}; head = (${was} + 1) % ${cap} = ${head}${was + 1 === cap ? " — по кругу в начало" : ""}; count = ${count}. Вернули ${x}.`, { out: x, roles: { [was]: "red" } });
			} else if (op === "front" || op === "peek") {
				snap(count ? `front(): data[head = ${head}] = ${a[head]}.` : "front(): очередь пуста.", count ? { out: a[head], roles: { [head]: "orange" } } : { err: "очередь пуста" });
			} else badOp(raw, ["push", "pop", "front"]);
		}
		snap(`Готово. Ни одного сдвига элементов: и push, и pop — O(1), память — один массив из ${cap} ячеек.`);
		return S;
	};

	// ── сортировочная станция (Дейкстра): инфикс → ОПЗ, и вычисление ОПЗ ──────
	const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
	const RIGHT = { "^": true };
	const tokenize = s => {
		const src = String(s).replace(/−/g, "-").replace(/[×·]/g, "*").replace(/:/g, "/"), out = [];
		const re = /\s*(\d+(?:\.\d+)?|[A-Za-zА-Яа-я_][A-Za-zА-Яа-я_0-9]*|[-+*/^()])/y;
		let i = 0;
		while (i < src.length && !/^\s*$/.test(src.slice(i))) {
			re.lastIndex = i;
			const m = re.exec(src);
			if (!m) throw new Error(`struct: не понял выражение около «${src.slice(i).trim().slice(0, 8)}»`);
			out.push(m[1]); i = re.lastIndex;
		}
		if (!out.length) throw new Error("struct: пустое выражение");
		return out;
	};
	const isNum = t => /^[\d.]+$|^[A-Za-zА-Яа-я_]/.test(t);
	function drawSY(st) {
		let s = "";
		const tw = Math.min(36, 520 / Math.max(st.tok.length, 1) - 4);
		s += cells(110, 16, st.tok, { roles: st.tRoles ?? {}, label: st.rpn ? "ОПЗ" : "вход", w: tw, idx: false, dim: Object.fromEntries(st.tok.map((_, i) => [i, i < st.pos])) });
		// стек снизу вверх, вертикально
		const sx = 120, hh = 26, base = Math.max(226, 84 + (st.depth ?? 4) * (hh + 3));
		s += TL(10, base - 10, st.rpn ? "стек чисел" : "стек операторов");
		s += `<path d="M${sx - 6},${base - Math.max(st.stack.length, 4) * (hh + 3) - 6} L${sx - 6},${base + 4} L${sx + 66},${base + 4} L${sx + 66},${base - Math.max(st.stack.length, 4) * (hh + 3) - 6}" style="fill:none;stroke:${LINE};stroke-width:1.8;stroke-linecap:round"/>`;
		st.stack.forEach((v, i) => {
			const y = base - (i + 1) * (hh + 3), role = st.sRoles?.[i] ?? null;
			s += box(sx, y, 60, hh, role) + T(sx + 30, y + hh / 2, typeof v === "number" ? +v.toFixed(3) : v, "text", 12.5);
		});
		if (!st.stack.length) s += T(sx + 30, base - 14, "∅", "text-dim", 12);
		else s += TL(sx + 74, base - st.stack.length * (hh + 3) + hh / 2, "← вершина", "text-dim", 10.5);
		if (!st.rpn) {
			s += TL(260, 78, "выход (ОПЗ)");
			const w = 30;
			st.out.forEach((v, i) => { const x = 260 + (i % 10) * (w + 4), y = 92 + Math.floor(i / 10) * 36; s += box(x, y, w, 28, i === st.out.length - 1 && st.oNew ? "green" : null) + T(x + w / 2, y + 14, v, "text", 12); });
			if (!st.out.length) s += TL(260, 106, "∅", "text-dim", 12);
		}
		if (st.calc) s += T(380, 120, st.calc, "orange", 14, MONO);
		if (st.verdict) s += T(380, 180, st.verdict, st.ok === false ? "red" : "green", 14);
		return svgWrap(base + 18, s);
	}
	function shunt(tok, S) {
		const out = [], st = [];
		const snap = (text, o = {}) => S && S.push({ text, tok, stack: st.slice(), out: out.slice(), pos: o.pos ?? 0, ...o });
		snap(`Алгоритм сортировочной станции: читаем токены слева направо. Числа — сразу в выход, операторы ждут в стеке. Приоритеты: ^ (3, правоассоциативный) > * / (2) > + − (1).`);
		tok.forEach((t, i) => {
			const cur = { tRoles: { [i]: "orange" }, pos: i };
			if (isNum(t)) { out.push(t); snap(`«${t}» — операнд: сразу в выход.`, { ...cur, oNew: true }); return; }
			if (t === "(") { st.push(t); snap(`«(» — кладём в стек: она отгородит операторы внутри скобок.`, { ...cur, sRoles: { [st.length - 1]: "green" } }); return; }
			if (t === ")") {
				snap(`«)» — выталкиваем операторы в выход до открывающей скобки.`, cur);
				while (st.length && st[st.length - 1] !== "(") { const o = st.pop(); out.push(o); snap(`pop «${o}» → выход.`, { ...cur, oNew: true }); }
				if (!st.length) throw new Error("struct: в выражении лишняя «)»");
				st.pop();
				snap(`Нашли «(» — выбрасываем обе скобки, в ОПЗ их нет.`, cur);
				return;
			}
			if (!(t in PREC)) throw new Error(`struct: неизвестный оператор «${t}»`);
			while (st.length && st[st.length - 1] !== "(") {
				const top = st[st.length - 1];
				const pop = PREC[top] > PREC[t] || (PREC[top] === PREC[t] && !RIGHT[t]);
				if (!pop) { snap(`«${t}» (${PREC[t]}): на вершине «${top}» (${PREC[top]}) — ${PREC[top] === PREC[t] ? "приоритеты равны, но «^» правоассоциативный" : "приоритет ниже"} — не выталкиваем.`, { ...cur, sRoles: { [st.length - 1]: "amber" } }); break; }
				st.pop(); out.push(top);
				snap(`«${t}» (${PREC[t]}): на вершине «${top}» (${PREC[top]}) — ${PREC[top] > PREC[t] ? "приоритет выше" : "приоритет тот же, оператор левоассоциативный"} → pop «${top}» в выход.`, { ...cur, oNew: true });
			}
			st.push(t);
			snap(`push «${t}» в стек операторов.`, { ...cur, sRoles: { [st.length - 1]: "green" } });
		});
		if (st.length) snap(`Вход кончился — выталкиваем всё, что осталось в стеке.`, { pos: tok.length });
		while (st.length) { const o = st.pop(); if (o === "(") throw new Error("struct: в выражении не закрыта «(»"); out.push(o); snap(`pop «${o}» → выход.`, { pos: tok.length, oNew: true }); }
		return out;
	}
	RUN.shunting = ({ expr }) => {
		const S = [], tok = tokenize(expr);
		const out = shunt(tok, S);
		S.push({ text: `Готово: ${expr} → ${out.join(" ")}. Каждый токен попал в стек и вышел из него не больше одного раза — O(n).`, tok, stack: [], out, pos: tok.length, verdict: out.join(" "), ok: true });
		const depth = Math.max(4, ...S.map(x => x.stack.length));
		S.forEach(x => { x.depth = depth; });
		return S;
	};
	const apply = (a, o, b) => ({ "+": a + b, "-": a - b, "*": a * b, "/": a / b, "^": a ** b })[o];
	RUN.rpn = ({ expr, rpn }) => {
		const S = [], tok = rpn ? tokenize(rpn) : shunt(tokenize(expr), null), st = [];
		const snap = (text, o = {}) => S.push({ text, tok, stack: st.slice(), out: [], rpn: true, pos: o.pos ?? 0, ...o });
		snap(`Вычисляем ОПЗ «${tok.join(" ")}»${rpn ? "" : ` (из ${expr})`} одним стеком: число — в стек, оператор — снимает два верхних и кладёт результат.`);
		tok.forEach((t, i) => {
			const cur = { tRoles: { [i]: "orange" }, pos: i };
			if (isNum(t)) {
				const v = Number(t);
				if (Number.isNaN(v)) throw new Error(`struct: для вычисления нужны числа, а не «${t}»`);
				st.push(v); snap(`«${t}» — число: push.`, { ...cur, sRoles: { [st.length - 1]: "green" } }); return;
			}
			if (st.length < 2) throw new Error(`struct: оператору «${t}» не хватает операндов — ОПЗ записана неверно`);
			snap(`«${t}» — оператор: снимаем b = ${+st[st.length - 1].toFixed(3)} (вершина) и a = ${+st[st.length - 2].toFixed(3)}.`, { ...cur, sRoles: { [st.length - 1]: "red", [st.length - 2]: "red" } });
			const b = st.pop(), a = st.pop(), r = apply(a, t, b);
			st.push(r);
			snap(`a ${t} b = ${+a.toFixed(3)} ${t} ${+b.toFixed(3)} = ${+r.toFixed(3)} → push.`, { ...cur, sRoles: { [st.length - 1]: "green" }, calc: `${+a.toFixed(3)} ${t} ${+b.toFixed(3)} = ${+r.toFixed(3)}` });
		});
		if (st.length !== 1) throw new Error("struct: после вычисления в стеке не одно число — ОПЗ записана неверно");
		snap(`Токены кончились, в стеке одно число — это ответ: ${+st[0].toFixed(4)}.`, { pos: tok.length, verdict: `= ${+st[0].toFixed(4)}`, sRoles: { 0: "green" } });
		const depth = Math.max(4, ...S.map(x => x.stack.length));
		S.forEach(x => { x.depth = depth; });
		return S;
	};
	const EXPRS = ["a + b * c", "(a + b) * c", "a * (b - c) / d", "a + b * c - d / e", "(a + b) * (c - d)", "a ^ b ^ c - d", "a - b + c * d", "a * b ^ c + d", "(a + b * c) / (d - e)", "a + b * (c ^ d - e)"];
	const genExpr = () => {
		for (;;) {
			const tpl = EXPRS[rint(0, EXPRS.length - 1)];
			const e = tpl.replace(/[a-e]/g, (ch, i) => tpl.slice(i - 3, i) === " ^ " ? 2 : tpl.slice(i + 1, i + 4) === " ^ " ? rint(2, 3) : rint(1, 9));
			const st = [];
			for (const t of shunt(tokenize(e), null)) { if (isNum(t)) st.push(+t); else { const b2 = st.pop(), a2 = st.pop(); st.push(apply(a2, t, b2)); } }
			if (Number.isFinite(st[0])) return e;
		}
	};
	const ringOps = cap => {
		const v = () => rint(1, 99), out = [];
		for (let i = 0; i < cap - 1; i++) out.push(["push", v()]);
		out.push(["pop"], ["pop"]);
		for (let i = 0; i < 3; i++) out.push(["push", v()]);
		out.push(["push", v()], ["front"]);
		for (let i = 0; i <= cap; i++) out.push(["pop"]);
		return out;
	};

	// ── описание режимов ──────────────────────────────────────────────────────
	const words = ["cat", "dog", "owl", "fox", "bee", "ant", "elk", "yak", "emu", "cow"];
	const MODES = {
		"ll-find":   { name: "Односвязный список · поиск по индексу", ico: "🔗", draw: drawList, gen: () => { const d = Array.from({ length: rint(4, 6) }, () => rint(1, 30)); return { data: d, index: rint(0, d.length - 1) }; }, legend: [["amber", "пройдено"], ["green", "найден"]] },
		"ll-insert": { name: "Односвязный список · вставка по индексу", ico: "🔗", draw: drawList, gen: () => { const d = Array.from({ length: rint(3, 5) }, () => rint(1, 30)); return { data: d, value: rint(31, 60), index: rint(0, d.length) }; }, legend: [["orange", "новый узел"], ["teal", "предыдущий (cur)"], ["green", "вставлен"]] },
		"ll-remove": { name: "Односвязный список · удаление по индексу", ico: "🔗", draw: drawList, gen: () => { const d = Array.from({ length: rint(3, 6) }, () => rint(1, 30)); return { data: d, index: rint(0, d.length - 1) }; }, legend: [["teal", "prev"], ["red", "удаляемый"]] },
		dynarray:    { name: "Динамический массив · рост ёмкости ×1.5", ico: "📦", draw: drawDyn, gen: () => ({ pushes: Array.from({ length: rint(7, 11) }, () => rint(1, 99)), capacity: rint(1, 3) }), legend: [["green", "записали"], ["amber", "скопировали"]] },
		brackets:    { name: "Проверка скобок стеком", ico: "🧱", draw: drawBr, gen: () => ({ s: ["([{}])", "{[()()]}", "([)]", "(()", "[{()}]()", "())"][rint(0, 5)] }), legend: [["sky", "push"], ["green", "пара совпала"], ["red", "ошибка"]] },
		floyd:       { name: "Алгоритм Флойда · черепаха и заяц", ico: "🐢", draw: drawFloyd, gen: () => { const n = rint(5, 9); return { n, loop: Math.random() < 0.75 ? rint(0, n - 2) : -1 }; }, legend: [["teal", "slow"], ["orange", "fast"], ["green", "встреча"]] },
		loops:       { name: "Подсчёт операций во вложенных циклах", ico: "🔁", draw: drawLoops, gen: () => ({ n: rint(2, 4), k: rint(2, 5) }), legend: [["orange", "текущая итерация"], ["teal", "выполнено"], ["amber", "счётчик операций"]] },
		binsearch:   { name: "Двоичный поиск", ico: "🔎", draw: drawBin, gen: () => { const d = [...new Set(Array.from({ length: 12 }, () => rint(1, 60)))].sort((a, b) => a - b); return { data: d, key: Math.random() < 0.75 ? d[rint(0, d.length - 1)] : rint(1, 60) }; }, legend: [["orange", "mid"], ["sky", "отрезок [low, high]"], ["green", "найден"]] },
		swap:        { name: "Обмен без дополнительной памяти", ico: "🔁", draw: drawSwap, gen: () => ({ a: rint(1, 99), b: rint(1, 99), mode: input?.mode ?? "xor" }), legend: [["orange", "изменилась"], ["sky", "бит = 1"]] },
		"hash-chain":{ name: "Хэш-таблица · метод цепочек", ico: "⛓️", draw: drawChain, gen: () => { const ks = shuffle(words.slice()).slice(0, 6); return { m: 5, ops: [...ks.map((k, i) => ["insert", k, i + 1]), ["find", ks[2]], ["remove", ks[0]], ["find", ks[0]]] }; }, legend: [["orange", "корзина"], ["amber", "сравниваем"], ["green", "результат"]] },
		"hash-open": { name: "Хэш-таблица · открытая адресация", ico: "🚪", draw: drawOpen, gen: () => { const ks = shuffle(words.slice()).slice(0, 5); return { m: 7, ops: [...ks.map((k, i) => ["insert", k, i + 1]), ["remove", ks[1]], ["find", ks[3]], ["insert", ks[1], 9]] }; }, legend: [["orange", "проба"], ["lavender", "надгробие"], ["green", "результат"]] },
		counting:    { name: "Сортировка подсчётом", ico: "🧮", draw: drawCnt, gen: () => ({ data: Array.from({ length: rint(7, 10) }, () => rint(0, 7)) }), legend: [["amber", "считаем"], ["sky", "префикс"], ["orange", "ставим"], ["green", "на месте"]] },
		radix:       { name: "Поразрядная сортировка (LSD)", ico: "🔢", draw: drawCnt, gen: () => ({ data: Array.from({ length: rint(6, 8) }, () => rint(1, 999)) }), legend: [["orange", "ставим"], ["green", "после прохода"]] },
		bucket:      { name: "Блочная сортировка", ico: "🪣", draw: drawBucket, gen: () => ({ data: Array.from({ length: rint(6, 8) }, () => Math.round(Math.random() * 99) / 100) }), legend: [["amber", "раскладываем"], ["orange", "корзина"], ["green", "результат"]] },
		// новые режимы: fill — дополнить данные пользователя недостающими (случайными)
		queue:       { name: "Очередь (FIFO) на связном списке", ico: "🚶", draw: drawChainQ, gen: () => ({ ops: randOps("queue") }), fill: g => ({ ops: g.ops !== undefined ? parseOps(g.ops) : randOps("queue") }), legend: [["green", "добавили"], ["red", "извлекаем"], ["orange", "смотрим"]] },
		stack:       { name: "Стек (LIFO) на массиве", ico: "🥞", draw: drawStack, gen: () => ({ ops: randOps("stack") }), fill: g => ({ ops: g.ops !== undefined ? parseOps(g.ops) : randOps("stack") }), legend: [["green", "push"], ["red", "pop"], ["orange", "top"]] },
		deque:       { name: "Дека на двусвязном списке", ico: "↔️", draw: st => drawChainQ(st, { both: true }), gen: () => ({ ops: randOps("deque") }), fill: g => ({ ops: g.ops !== undefined ? parseOps(g.ops) : randOps("deque") }), legend: [["green", "добавили"], ["red", "удаляем"], ["orange", "смотрим"]] },
		ring:        { name: "Кольцевая очередь на массиве", ico: "⭕", draw: drawRing, gen: () => { const cap = rint(4, 6); return { cap, ops: ringOps(cap) }; }, fill: g => { const cap = Math.max(2, Math.floor(+(g.cap ?? g.capacity)) || 5); return { cap, ops: g.ops !== undefined ? parseOps(g.ops) : ringOps(cap) }; }, legend: [["sky", "занято"], ["green", "положили"], ["red", "забрали / ошибка"], ["orange", "front"]] },
		shunting:    { name: "Сортировочная станция · инфикс → ОПЗ", ico: "🚉", draw: drawSY, gen: () => ({ expr: genExpr() }), fill: g => ({ expr: g.expr !== undefined ? String(g.expr) : genExpr() }), legend: [["orange", "текущий токен"], ["green", "положили / вывели"], ["amber", "на вершине, остаётся"]] },
		rpn:         { name: "Вычисление выражения в ОПЗ", ico: "🧮", draw: drawSY, gen: () => ({ expr: genExpr(), rpn: undefined }), fill: g => g.rpn !== undefined && g.rpn !== null ? { rpn: String(g.rpn) } : { expr: g.expr !== undefined ? String(g.expr) : genExpr() }, legend: [["orange", "текущий токен"], ["red", "снимаем a и b"], ["green", "результат"]] },
	};

	return {
		ok: !!MODES[algo], names: Object.keys(MODES), info: MODES[algo], legend: MODES[algo]?.legend ?? [],
		first: skip => { const g = { ...input }; for (const k of skip) delete g[k]; if (MODES[algo].fill) return MODES[algo].fill(g); return Object.keys(g).length ? g : MODES[algo].gen(); },
		gen: () => MODES[algo].gen(),
		run: opt => RUN[algo](opt),
		draw: st => MODES[algo].draw(st),
		stats: st => st.cmp !== undefined ? [["сравнений", st.cmp]] : [],
	};
}

// ══ связь с движком ══════════════════════════════════════════════════════
const KEY = "struct";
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

// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД plot — графики функций. В конспекте:
//      ```viz
//      plot: [1, log2(n), n, n*log2(n), n^2, 2^n]
//      x: [1, 16]
//      y: [0, 100]
//      ```
//  plot     — список функций: строка «n^2» или { f, label, color, fill: [a, b], dash, note }
//  x, y     — диапазоны осей; без y — по данным. Что выше y — обрезается (подпись у края)
//  mode     — static (по умолчанию): рисунок во всю ширину; язычок справа — панель с разбором функций
//             sweep: точка едет по оси, значения в панели
//             reveal: кривые появляются по одной (подписи шагов — note у функции)
//             param:  ползунок параметра — param: { N: [1, 30] }
//  log      — true: логарифмическая шкала по y (в панели — переключатель lin/log)
//  var      — имя переменной оси (по умолчанию — найдётся само: n, x, t…)
//  labels, colors — подписи и цвета списком (вместо объектов)
//  points   — [[x, y, "подпись"], …] — отмеченные точки
//  xlabel, ylabel — подписи осей; steps — сколько шагов у sweep; notes — { x: "текст шага" }
//  at       — в какой точке x показывать значения в режимах param и reveal (по умолчанию — середина)
//
//  Формулы: + − * / ^ ( ), умножение можно без «*» (2k, n log2(n)), n² n³ ⁿ, n!, |x| — abs(x)
//  функции: sin cos tan asin acos atan sinh cosh tanh exp ln log (= ln) log2 lg (= log10)
//           sqrt cbrt abs floor ceil round sign min max; log(b, x) — по основанию b
//  суммы:   sum(k, 1, N, sin((2k-1)x)/(2k-1)) · prod(k, 1, n, k);  константы pi (π), e
//  Формулы с запятой внутри списка — в кавычках: "log(3, n)".
// ══════════════════════════════════════════════════════════════════════════

// ══ формулы: разбор в замыкание без eval ═════════════════════════════════
const FN = {
	sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
	sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log, log2: Math.log2,
	lg: Math.log10, log10: Math.log10, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor,
	ceil: Math.ceil, round: Math.round, sign: Math.sign, min: Math.min, max: Math.max,
	log: (a, b) => b === undefined ? Math.log(a) : Math.log(b) / Math.log(a),
	fact: x => gamma(x + 1),
};
const CONST = { pi: Math.PI, "π": Math.PI, e: Math.E };
function gamma(z) {   // Ланцош; для целых — точно
	if (Number.isInteger(z) && z > 0 && z < 171) { let r = 1; for (let k = 2; k < z; k++) r *= k; return r; }
	if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
	const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61566109551357,
		12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
	z -= 1; let x = c[0]; for (let k = 1; k < g + 2; k++) x += c[k] / (z + k);
	const t = z + g + 0.5;
	return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * x;
}
const SUP = { "²": "^2", "³": "^3", "ⁿ": "^n", "ˣ": "^x", "⁴": "^4" };

function compile(src) {
	const s = String(src).replace(/[²³ⁿˣ⁴]/g, ch => SUP[ch]).replace(/[·×]/g, "*").replace(/−/g, "-").replace(/\*\*/g, "^");
	const toks = [];
	const rx = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([A-Za-zА-Яа-яπ_][\wА-Яа-я]*)|([-+*/^(),!|]))/y;
	let m;
	rx.lastIndex = 0;
	while (rx.lastIndex < s.length) {
		const at = rx.lastIndex;
		if (!(m = rx.exec(s))) { if (/^\s*$/.test(s.slice(at))) break; throw new Error(`формула «${src}»: непонятный символ «${s.slice(at).trim()[0]}»`); }
		toks.push(m[1] !== undefined ? { t: "num", v: Number(m[1]) } : m[2] !== undefined ? { t: "id", v: m[2] } : { t: "op", v: m[3] });
	}
	let p = 0;
	const peek = () => toks[p], eat = v => { if (peek()?.v === v) { p++; return true; } return false; };
	const need = v => { if (!eat(v)) throw new Error(`формула «${src}»: ждал «${v}»`); };
	const vars = new Set();
	const startsFactor = t => t && (t.t === "num" || t.t === "id" || t.v === "(" || t.v === "|");

	function add() {
		let a = mul();
		for (;;) {
			if (eat("+")) { const l = a, r = mul(); a = e => l(e) + r(e); }
			else if (eat("-")) { const l = a, r = mul(); a = e => l(e) - r(e); }
			else return a;
		}
	}
	function mul() {
		let a = unary();
		for (;;) {
			if (eat("*")) { const l = a, r = unary(); a = e => l(e) * r(e); }
			else if (eat("/")) { const l = a, r = unary(); a = e => l(e) / r(e); }
			else if (startsFactor(peek()) && !(peek().v === "|" && inAbs)) { const l = a, r = unary(); a = e => l(e) * r(e); }
			else return a;
		}
	}
	function unary() {
		if (eat("-")) { const a = unary(); return e => -a(e); }
		if (eat("+")) return unary();
		return pow();
	}
	function pow() {
		const b = post();
		if (eat("^")) { const x = unary(); return e => b(e) ** x(e); }
		return b;
	}
	function post() {
		let a = prim();
		while (eat("!")) { const f = a; a = e => gamma(f(e) + 1); }
		return a;
	}
	let inAbs = false;
	function prim() {
		const t = toks[p++];
		if (!t) throw new Error(`формула «${src}»: оборвалась`);
		if (t.t === "num") return () => t.v;
		if (t.v === "(") { const a = add(); need(")"); return a; }
		if (t.v === "|") { const was = inAbs; inAbs = true; const a = add(); inAbs = was; need("|"); return e => Math.abs(a(e)); }
		if (t.t !== "id") throw new Error(`формула «${src}»: лишний «${t.v}»`);
		const name = t.v;
		if ((name === "sum" || name === "prod") && peek()?.v === "(") {
			p++;
			const k = toks[p++];
			if (k?.t !== "id") throw new Error(`формула «${src}»: ${name}(k, от, до, выражение) — первым идёт имя счётчика`);
			need(","); const lo = add(); need(","); const hi = add(); need(","); const body = add(); need(")");
			vars.delete(k.v);
			return e => {
				const a = Math.ceil(lo(e)), b = Math.floor(hi(e)), env = { ...e };
				let r = name === "sum" ? 0 : 1;
				for (let j = a; j <= b && j - a < 100000; j++) { env[k.v] = j; r = name === "sum" ? r + body(env) : r * body(env); }
				return r;
			};
		}
		if (peek()?.v === "(" && FN[name]) {
			p++;
			const args = [];
			if (!eat(")")) { do args.push(add()); while (eat(",")); need(")"); }
			const f = FN[name];
			return e => f(...args.map(a => a(e)));
		}
		if (peek()?.v === "(" && name.length >= 3) throw new Error(`формула «${src}»: неизвестная функция «${name}»`);
		if (name in CONST) return () => CONST[name];
		if (FN[name]) {   // sin x, log2 n — функция без скобок: берёт следующий множитель
			const a = pow(), f = FN[name];
			return e => f(a(e));
		}
		vars.add(name);
		return e => { const v = e[name]; if (v === undefined) throw new Error(`формула «${src}»: неизвестная переменная «${name}»`); return v; };
	}
	const f = add();
	if (p < toks.length) throw new Error(`формула «${src}»: лишнее «${toks[p].v}»`);
	return { f, vars };
}

// ══ подготовка спеки ═════════════════════════════════════════════════════
const PALETTE = ["teal", "sky", "amber", "orange", "pink", "purple", "green", "coral", "lavender", "mint", "blue", "rose"];
const pretty = s => String(s).replace(/\*\*/g, "^").replace(/\^2(?![\d.])/g, "²").replace(/\^3(?![\d.])/g, "³")
	.replace(/\^n\b/g, "ⁿ").replace(/\^x\b/g, "ˣ").replace(/log2\(([^()]+)\)/g, "log₂ $1").replace(/log2 /g, "log₂ ")
	.replace(/\*/g, "·").replace(/sqrt\(([^()]+)\)/g, "√$1").replace(/\bpi\b/g, "π");
const range = (r, d) => Array.isArray(r) && r.length === 2 && r.every(v => Number.isFinite(Number(v))) ? r.map(Number) : d;

function prep(spec) {
	const raw = Array.isArray(spec.plot) ? spec.plot : [spec.plot];
	const labels = spec.labels ?? [], colors = spec.colors ?? [];
	const fs = raw.map((it, k) => {
		const o = typeof it === "object" && it !== null ? it : { f: String(it) };
		const c = compile(o.f);
		return { ...o, src: String(o.f), fn: c.f, vars: c.vars, label: String(o.label ?? labels[k] ?? pretty(o.f)), color: o.color ?? colors[k] ?? PALETTE[k % PALETTE.length] };
	});
	const par = spec.param && typeof spec.param === "object" ? Object.entries(spec.param)[0] : null;
	const parName = par?.[0] ?? null;
	const free = new Set(fs.flatMap(f => [...f.vars]).filter(v => v !== parName));
	const xv = spec.var ?? (free.size === 1 ? [...free][0] : free.has("x") ? "x" : free.has("n") ? "n" : [...free][0] ?? "x");
	const X = range(spec.x, [-5, 5]);
	const mode = spec.mode ?? (par ? "param" : "static");
	if (Number.isFinite(Number(spec.at))) spec.at = Number(spec.at);
	const pv = par ? (Array.isArray(par[1]) && par[1].length === 2 ? par[1].map(Number) : [1, 10]) : null;
	return { fs, xv, X, mode, par: par ? { name: parName, lo: pv[0], hi: pv[1] } : null, log: !!spec.log };
}

const evalAt = (f, env) => { try { const v = f.fn(env); return Number.isFinite(v) ? v : NaN; } catch (e) { if (/неизвестная/.test(e.message)) throw e; return NaN; } };

// ══ шаги ═════════════════════════════════════════════════════════════════
function ticksFor(lo, hi, want = 6) {
	const raw = (hi - lo) / want, mag = 10 ** Math.floor(Math.log10(raw || 1)), norm = raw / mag;
	const st = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
	const out = [];
	for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-9; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v);
	return out;
}
const isInt = v => Math.abs(v - Math.round(v)) < 1e-9;
function fmt(v) {
	if (!Number.isFinite(v)) return "—";
	const a = Math.abs(v);
	if (a >= 1e7) { const e = Math.floor(Math.log10(a)); return `${(v / 10 ** e).toFixed(2)}·10${String(e).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]).join("")}`; }
	if (a < 1e-12) return "0";
	if (isInt(v)) return Math.round(v).toLocaleString("ru-RU");
	if (a >= 100) return String(+v.toFixed(1));
	if (a >= 1) return String(+v.toPrecision(4));
	return String(+v.toPrecision(3));
}

function steps(spec) {
	const S = prep(spec);
	const [x0, x1] = S.X;
	const base = S.par ? { [S.par.name]: S.par.lo } : {};
	// проверка формул на одной точке — понятная ошибка сразу
	for (const f of S.fs) evalAt(f, { ...base, [S.xv]: (x0 + x1) / 2 });
	const out = [];
	if (S.mode === "static") {
		out.push({ show: S.fs.length, at: null, env: base, text: "" });
	} else if (S.mode === "reveal") {
		S.fs.forEach((f, k) => out.push({ show: k + 1, at: Number.isFinite(Number(spec.at)) ? Number(spec.at) : x1, env: base,
			text: f.note ?? `Добавили <b>${f.label}</b>${k ? "" : " — первая кривая"}.` }));
	} else if (S.mode === "param") {
		const { name, lo, hi } = S.par, span = hi - lo, n = isInt(lo) && isInt(hi) && span <= 60 ? span + 1 : 40;
		for (let k = 0; k < n; k++) {
			const v = n === span + 1 ? lo + k : lo + span * k / (n - 1);
			out.push({ show: S.fs.length, at: null, env: { [name]: v }, pv: v,
				text: spec.notes?.[v] ?? `<b>${name} = ${fmt(v)}</b>${k ? "" : " — двигай ползунок или жми ▶"}` });
		}
	} else {
		const span = x1 - x0, n = Number(spec.steps) || (isInt(x0) && isInt(x1) && span <= 60 ? span + 1 : 40);
		for (let k = 0; k < n; k++) {
			const x = n === span + 1 && isInt(x0) ? x0 + k : x0 + span * k / (n - 1);
			const vals = S.fs.map(f => [f.label, evalAt(f, { ...base, [S.xv]: x })]).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
			const auto = vals.length > 1 ? `<b>${S.xv} = ${fmt(x)}</b>: больше всех — ${vals[0][0]} (${fmt(vals[0][1])}), меньше всех — ${vals.at(-1)[0]} (${fmt(vals.at(-1)[1])})` : `<b>${S.xv} = ${fmt(x)}</b>`;
			out.push({ show: S.fs.length, at: x, env: base, text: spec.notes?.[x] ?? auto });
		}
	}
	out.S = S;
	return out;
}

// ══ панель ════════════════════════════════════════════════════════════════
const C = c => /^(var\(|#)/.test(c) ? c : `var(--arc-${c})`;
function readout(S, x, env, show) {
	if (x === null || x === undefined) return "";
	const rows = S.fs.map((f, k) => {
		const v = k < show ? evalAt(f, { ...env, [S.xv]: x }) : NaN;
		return `<i style="--lc:${C(f.color)}"></i><span>${f.label}</span><b>${k < show ? fmt(v) : "…"}</b>`;
	}).join("");
	return `<div class="av-read"><div class="av-read-h">${S.xv} = ${fmt(x)}</div>${rows}</div>`;
}
function info(st, spec, stepsArr) {
	const S = (stepsArr ?? st._steps)?.S ?? st._S;
	const at = st.at ?? (Number.isFinite(Number(spec.at)) ? Number(spec.at) : (S.X[0] + S.X[1]) / 2);
	const stats = [];   // n / N и так есть в пояснении и в таблице — капсулу не дублируем
	return { stats, extra: readout(S, at, st.env, st.show) };
}

const title = spec => {
	try {
		const S = prep(spec), n = S.fs.length, w = n % 10 === 1 && n % 100 !== 11 ? "функция" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "функции" : "функций";
		return { icon: "📈", name: S.par ? `График · параметр ${S.par.name}` : n === 1 ? `График · ${S.fs[0].label}` : `График · ${n} ${w}` };
	}
	catch { return { icon: "📈", name: "График" }; }
};
const legend = () => [];
function allPositive(spec) {
	try {
		const S = prep(spec), [x0, x1] = S.X, e = S.par ? { [S.par.name]: S.par.lo } : {};
		return S.fs.every(f => { for (let k = 0; k <= 60; k++) { const v = evalAt(f, { ...e, [S.xv]: x0 + (x1 - x0) * k / 60 }); if (Number.isFinite(v) && v < 0) return false; } return true; });
	} catch { return false; }
}
const toggles = spec => allPositive(spec) ? [{ key: "log", on: "log", off: "lin", tip: "шкала по y: lin — равные шаги (0, 20, 40…), log — каждое деление ×10 (1, 10, 100…)" }] : [];
const isStatic = spec => (spec.mode ?? (spec.param ? "param" : "static")) === "static";

// ══ сцена ════════════════════════════════════════════════════════════════
function stage(el, spec, stepsArr, env) {
	const S = stepsArr.S;
	stepsArr.forEach(s => { s._S = S; });
	const W = 640, H = 380, L = 54, R = 92, T = 30, B = 44;
	const [x0, x1] = S.X, pw = W - L - R, ph = H - T - B;
	const NS = 560;
	const SUPD = "⁰¹²³⁴⁵⁶⁷⁸⁹";
	const pow10 = v => { const e = Math.round(Math.log10(v)); return e >= 4 || e <= -2 ? `10${e < 0 ? "⁻" : ""}${String(Math.abs(e)).split("").map(d => SUPD[d]).join("")}` : fmt(v); };
	const fmtTick = v => Math.abs(v) >= 1e4 ? fmt(v) : String(+v.toFixed(6));

	// диапазон y: из спеки или по данным (с учётом всех шагов параметра)
	const envs = S.par ? stepsArr.map(s => s.env) : [stepsArr[0].env];
	let y0, y1;
	const samples = [];
	for (const e of envs) for (const f of S.fs) for (let k = 0; k <= 120; k++) { const v = evalAt(f, { ...e, [S.xv]: x0 + (x1 - x0) * k / 120 }); if (Number.isFinite(v)) samples.push(v); }
	if (S.log) {
		const pos = samples.filter(v => v > 0);
		const lo = pos.length ? Math.min(...pos) : 1, hi = pos.length ? Math.max(...pos) : 10;
		y0 = 10 ** Math.floor(Math.log10(lo)); y1 = 10 ** Math.ceil(Math.log10(hi * 1.0001));
		if (y1 <= y0) y1 = y0 * 10;
	} else if (range(spec.y, null)) [y0, y1] = range(spec.y, null);
	else {
		const lo = Math.min(...samples, 0), hi = Math.max(...samples, 0), pad = (hi - lo || 1) * 0.08;
		y0 = lo < 0 ? lo - pad : 0; y1 = hi + pad;
	}
	const PX = x => L + (x - x0) / (x1 - x0) * pw;
	const PY = y => S.log ? (y > 0 ? T + (Math.log10(y1) - Math.log10(y)) / (Math.log10(y1) - Math.log10(y0)) * ph : NaN)
		: T + (y1 - y) / (y1 - y0) * ph;
	const clampY = py => Math.max(T - ph, Math.min(T + 2 * ph, py));

	// ── статичный слой: сетка, оси, кривые, подписи ──────────────────────
	const id = "avp" + Math.random().toString(36).slice(2, 8);
	function base(show, e) {
		let s = `<defs><clipPath id="${id}"><rect x="${L}" y="${T - 1}" width="${pw}" height="${ph + 2}"/></clipPath></defs>`;
		const xt = ticksFor(x0, x1), yt = S.log ? (() => { const o = []; for (let p = Math.log10(y0); p <= Math.log10(y1) + 1e-9; p++) o.push(10 ** p); return o; })() : ticksFor(y0, y1, 5);
		const grid = `stroke:color-mix(in srgb, var(--arc-text) 7%, transparent);stroke-width:1`;
		for (const v of xt) { const x = PX(v); s += `<line x1="${x}" y1="${T}" x2="${x}" y2="${T + ph}" style="${grid}"/><text class="tk" x="${x}" y="${T + ph + 18}" text-anchor="middle">${fmtTick(v)}</text>`; }
		for (const v of yt) { const y = PY(v); s += `<line x1="${L}" y1="${y}" x2="${L + pw}" y2="${y}" style="${grid}"/><text class="tk" x="${L - 8}" y="${y + 4}" text-anchor="end">${S.log ? pow10(v) : fmtTick(v)}</text>`; }
		// оси: x — по y = 0, если он в диапазоне; y — по x = 0, если он в диапазоне
		const ay = !S.log && y0 < 0 && y1 > 0 ? PY(0) : T + ph, ax = x0 < 0 && x1 > 0 ? PX(0) : L;
		const axis = `stroke:color-mix(in srgb, var(--arc-text) 45%, transparent);stroke-width:1.5`;
		s += `<line x1="${L}" y1="${ay}" x2="${L + pw + 10}" y2="${ay}" style="${axis}"/><line x1="${ax}" y1="${T + ph}" x2="${ax}" y2="${T - 10}" style="${axis}"/>`;
		s += `<text class="ax" x="${L + pw + 14}" y="${ay === T + ph ? T + ph + 20 : ay + 4}">${spec.xlabel ?? S.xv}</text>`;
		if (spec.ylabel) s += `<text class="ax" x="${ax}" y="${T - 16}" text-anchor="middle">${spec.ylabel}</text>`;
		if (S.log) s += `<text class="ax" x="${L + pw}" y="${T - 12}" text-anchor="end" style="fill:var(--av-c)">шкала y — логарифмическая</text>`;

		let curves = "";
		const labs = [];
		S.fs.forEach((f, k) => {
			if (k >= show) return;
			const c = C(f.color), pts = [];
			for (let j = 0; j <= NS; j++) { const x = x0 + (x1 - x0) * j / NS; pts.push([x, evalAt(f, { ...e, [S.xv]: x })]); }
			// заливка под кривой на [a, b]
			if (Array.isArray(f.fill)) {
				const [a, b] = f.fill.map(Number), zero = S.log ? T + ph : PY(Math.max(y0, Math.min(y1, 0)));
				const seg = pts.filter(([x, v]) => x >= a && x <= b && Number.isFinite(PY(v)));
				if (seg.length) curves += `<path d="M${PX(seg[0][0])},${zero} ${seg.map(([x, v]) => `L${PX(x).toFixed(1)},${clampY(PY(v)).toFixed(1)}`).join(" ")} L${PX(seg.at(-1)[0])},${zero} Z" style="fill:${c};fill-opacity:.16;stroke:none"/>`;
			}
			let d = "", pen = false;
			for (const [x, v] of pts) {
				const py = PY(v);
				if (!Number.isFinite(py)) { pen = false; continue; }
				d += `${pen ? "L" : "M"}${PX(x).toFixed(1)},${clampY(py).toFixed(1)} `;
				pen = true;
			}
			curves += `<path d="${d}" style="fill:none;stroke:${c};stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;${f.dash ? "stroke-dasharray:7 6;" : ""}filter:drop-shadow(0 0 5px color-mix(in srgb, ${c} 40%, transparent))"/>`;
			// подпись: у правого края, а если кривая ушла вверх — там, где ушла
			let lx = null, ly = null, top = false;
			for (let j = pts.length - 1; j >= 0; j--) {
				const py = PY(pts[j][1]);
				if (Number.isFinite(py) && py >= T - 0.5 && py <= T + ph + 0.5) {
					if (j < pts.length - 1 && PY(pts[j + 1][1]) < T) { top = true; lx = PX(pts[j][0]); ly = T - 6; }
					else { lx = PX(pts[j][0]) + 8; ly = py; }
					break;
				}
			}
			if (lx !== null) labs.push({ x: lx, y: ly, top, t: f.label, c });
		});
		s += `<g clip-path="url(#${id})">${curves}</g>`;
		// подписи справа не налезают друг на друга
		const side = labs.filter(l => !l.top).sort((a, b) => b.y - a.y);
		side.forEach((l, k) => { l.y = Math.min(l.y, k ? side[k - 1].y - 16 : T + ph - 4); });
		for (const l of labs) if (l.t.length > 13) l.t = l.t.slice(0, 12) + "…";
		for (const l of labs) s += `<text class="lb" x="${l.x}" y="${l.y + (l.top ? 0 : 4)}" text-anchor="${l.top ? "middle" : "start"}" style="fill:${l.c}">${l.t}</text>`;
		for (const [px, py, t] of spec.points ?? []) {
			const X = PX(Number(px)), Y = PY(Number(py));
			if (!Number.isFinite(Y)) continue;
			s += `<circle cx="${X}" cy="${Y}" r="5" style="fill:var(--arc-text);stroke:var(--av-c);stroke-width:2"/>`;
			if (t) s += `<text class="lb" x="${X + 8}" y="${Y - 8}" style="fill:var(--arc-text)">${t}</text>`;
		}
		return s;
	}

	// ── курсор: вертикаль + точки на кривых (+ подсказка, если нет панели) ─
	function cursor(x, show, e, tip) {
		if (x === null || x === undefined || x < x0 || x > x1) return "";
		const X = PX(x);
		let s = `<line x1="${X}" y1="${T}" x2="${X}" y2="${T + ph}" style="stroke:var(--av-c);stroke-width:1.5;stroke-dasharray:4 4;opacity:.8"/>`;
		const vals = [];
		S.fs.forEach((f, k) => {
			if (k >= show) return;
			const v = evalAt(f, { ...e, [S.xv]: x }), Y = PY(v);
			vals.push([f, v]);
			if (Number.isFinite(Y) && Y >= T && Y <= T + ph) s += `<circle cx="${X}" cy="${Y}" r="5.5" style="fill:var(--arc-bg-2);stroke:${C(f.color)};stroke-width:2.5;filter:drop-shadow(0 0 6px ${C(f.color)})"/>`;
		});
		s += `<text class="ax" x="${X}" y="${T + ph + 34}" text-anchor="middle" style="fill:var(--av-c);font-weight:800">${S.xv} = ${fmt(x)}</text>`;
		if (tip) {
			const w = 150, hh = 16 * vals.length + 12, bx = X + 12 + w > L + pw ? X - 12 - w : X + 12, by = T + 6;
			s += `<rect x="${bx}" y="${by}" width="${w}" height="${hh}" rx="10" style="fill:color-mix(in srgb, var(--arc-bg) 88%, transparent);stroke:color-mix(in srgb, var(--arc-text) 16%, transparent)"/>`;
			vals.forEach(([f, v], k) => {
				s += `<circle cx="${bx + 12}" cy="${by + 14 + k * 16}" r="4" style="fill:${C(f.color)}"/>`;
				s += `<text class="tip" x="${bx + 22}" y="${by + 18 + k * 16}">${f.label}</text><text class="tip b" x="${bx + w - 10}" y="${by + 18 + k * 16}" text-anchor="end">${fmt(v)}</text>`;
			});
		}
		return s;
	}

	el.innerHTML = `<svg class="av-plot" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><g class="base"></g><g class="cur"></g><rect class="hit" x="${L}" y="${T}" width="${pw}" height="${ph}" style="fill:transparent"/></svg>`;
	const svg = el.firstChild, gBase = svg.querySelector(".base"), gCur = svg.querySelector(".cur"), hit = svg.querySelector(".hit");
	let curStep = null, lastKey = null;
	const solo = () => env?.hover ? false : env?.isOpen ? !env.isOpen() : true;   // подсказка у курсора — когда панели не видно

	const toX = ev => {
		const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
		const p = pt.matrixTransform(svg.getScreenCTM().inverse());
		const x = x0 + (Math.max(L, Math.min(L + pw, p.x)) - L) / pw * (x1 - x0);
		return snap ? Math.min(x1, Math.max(x0, Math.round(x))) : x;
	};
	// целые шаги (n = 1, 2, …) — курсор прилипает к целым
	const snap = (S.mode === "sweep" && stepsArr.every(s => isInt(s.at))) || (S.mode === "static" && /^[nkm]$/.test(S.xv) && isInt(x0) && isInt(x1));
	hit.addEventListener("pointermove", ev => {
		if (!curStep) return;
		const x = toX(ev);
		gCur.innerHTML = cursor(x, curStep.show, curStep.env, solo());
		env?.cursor?.(x);
		env?.hover?.({ stats: [], extra: readout(S, x, curStep.env, curStep.show) });
	});
	hit.addEventListener("pointerleave", () => {
		if (!curStep) return;
		gCur.innerHTML = curStep.at === null ? "" : cursor(curStep.at, curStep.show, curStep.env, false);
		env?.cursor?.(null);
		env?.hover?.(null);
	});

	return {
		draw(st) {
			curStep = st;
			const key = `${st.show}|${JSON.stringify(st.env)}`;
			if (key !== lastKey) { gBase.innerHTML = base(st.show, st.env); lastKey = key; }
			const at = st.at ?? (S.mode !== "static" && Number.isFinite(Number(spec.at)) ? Number(spec.at) : null);
			gCur.innerHTML = at === null ? "" : cursor(at, st.show, st.env, false);
		},
	};
}

// ══ выезжающая панель (режим static): что за функции и как себя ведут ═══
//  На отрезке: min, max, нули; в точке под курсором: значение и наклон f′;
//  площадь под кривой, если задан fill; точки пересечения кривых.
function side(body, spec, stepsArr, AV, envAt) {
	const S = stepsArr.S, [x0, x1] = S.X, e = envAt ?? stepsArr[0].env, N = 900;
	const at = (f, x) => evalAt(f, { ...e, [S.xv]: x });
	const grid = Array.from({ length: N + 1 }, (_, k) => x0 + (x1 - x0) * k / N);
	// корни g(x) = 0: смена знака → деление пополам; скачок (tan, sign) — не корень
	const roots = g => {
		const out = [], ys = grid.map(g), eps = (x1 - x0) / N * 1.5;
		const add = r => { if (out.length < 8 && !out.some(o => Math.abs(o - r) < eps)) out.push(r); };
		for (let k = 0; k <= N; k++) {
			const ya = ys[k];
			if (!Number.isFinite(ya)) continue;
			const sc = Math.max(1, Math.abs(ys[k - 1] ?? 0), Math.abs(ys[k + 1] ?? 0));
			if (ya === 0) { add(grid[k]); continue; }
			// касание без смены знака: |g| в локальном минимуме почти ноль
			if (k > 0 && k < N && Math.abs(ya) <= Math.abs(ys[k - 1]) && Math.abs(ya) <= Math.abs(ys[k + 1]) && Math.abs(ya) < 1e-7 * sc) { add(grid[k]); continue; }
			if (k === N) continue;
			let a = grid[k], b = grid[k + 1], fa = ya, fb = ys[k + 1];
			if (!Number.isFinite(fb) || fa * fb > 0 || fb === 0) continue;
			for (let j = 0; j < 60; j++) { const m = (a + b) / 2, fm = g(m); if (fa * fm <= 0) { b = m; fb = fm; } else { a = m; fa = fm; } }
			const r = (a + b) / 2;
			if (Math.abs(g(r)) <= 1e-6 * Math.max(1, Math.abs(ys[k]), Math.abs(ys[k + 1]))) add(r);   // скачок (tan, sign) — не корень
		}
		return out.sort((a, b) => a - b);
	};
	const simpson = (f, a, b, n = 600) => { const h = (b - a) / n; let s = at(f, a) + at(f, b); for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * at(f, a + k * h); return s * h / 3; };
	const xs = v => `${S.xv} = ${fmt(v)}`;
	const list = (arr, more) => arr.length ? arr.slice(0, 4).map(xs).join(" · ") + (arr.length > 4 || more ? " · …" : "") : "нет";

	const cards = S.fs.map(f => {
		let mn = null, mx = null;
		for (const x of grid) { const v = at(f, x); if (!Number.isFinite(v)) continue; if (!mn || v < mn[1]) mn = [x, v]; if (!mx || v > mx[1]) mx = [x, v]; }
		const z = roots(x => at(f, x));
		const area = Array.isArray(f.fill) ? simpson(f, Number(f.fill[0]), Number(f.fill[1])) : null;
		const showSrc = pretty(f.src) !== f.label;
		return `<div class="pf" style="--lc:${C(f.color)}">
			<div class="pf-h"><i></i><b>${f.label}</b></div>
			${showSrc ? `<div class="pf-f">${S.xv} ↦ ${pretty(f.src)}</div>` : ""}
			<div class="pf-row"><span>min</span><b>${mn ? `${fmt(mn[1])}` : "—"}</b><em>${mn ? `при ${xs(mn[0])}` : ""}</em></div>
			<div class="pf-row"><span>max</span><b>${mx ? `${fmt(mx[1])}` : "—"}</b><em>${mx ? `при ${xs(mx[0])}` : ""}</em></div>
			<div class="pf-row"><span>нули</span><em class="w">${list(z)}</em></div>
			${area !== null ? `<div class="pf-row"><span>площадь</span><b>${fmt(area)}</b><em>на [${fmt(Number(f.fill[0]))}, ${fmt(Number(f.fill[1]))}]</em></div>` : ""}
			<div class="pf-live"></div>
		</div>`;
	}).join("");

	const cross = [];
	for (let a = 0; a < S.fs.length; a++) for (let b = a + 1; b < S.fs.length; b++) {
		for (const r of roots(x => at(S.fs[a], x) - at(S.fs[b], x))) cross.push([S.fs[a], S.fs[b], r, at(S.fs[a], r)]);
	}
	const crossHtml = cross.length ? `<div class="pf-sec">Пересечения</div>${cross.slice(0, 8).map(([f, g, r, v]) =>
		`<div class="pf-x"><i style="--lc:${C(f.color)}"></i><i style="--lc:${C(g.color)}"></i><span>${f.label} = ${g.label}</span><b>${xs(r)}</b><em>значение ${fmt(v)}</em></div>`).join("")}` : "";

	body.innerHTML = `<div class="pf-hint">Наведи на график — значения и наклон в точке</div>
		<div class="pf-cur"></div>
		<div class="pf-sec">Функции на отрезке [${fmt(x0)}, ${fmt(x1)}]</div>${cards}${crossHtml}`;
	const curBox = body.querySelector(".pf-cur"), hint = body.querySelector(".pf-hint"), lives = [...body.querySelectorAll(".pf-live")];
	const h = (x1 - x0) * 1e-5;
	return {
		cursor(x) {
			hint.style.display = x === null ? "" : "none";
			curBox.innerHTML = x === null ? "" : `<b>${xs(x)}</b>`;
			S.fs.forEach((f, k) => {
				if (x === null) { lives[k].innerHTML = ""; return; }
				const v = at(f, x), d = (at(f, x + h) - at(f, x - h)) / (2 * h);
				lives[k].innerHTML = `<span>f(${fmt(x)})</span><b>${fmt(v)}</b><span>f′</span><b>${Number.isFinite(d) ? fmt(Math.abs(d) < 1e-9 ? 0 : d) : "—"}</b>`;
			});
		},
	};
}

// ══ разбор в панели плеера (sweep, reveal, param): тот же side(), свёрнутым блоком ══
//  Считается, только когда блок раскрыт; в param — для текущего значения параметра.
function more(el, spec, stepsArr) {
	let key = null, api = null, st = null, x = null;
	const render = () => {
		if (!el.isConnected || !st || !el.closest("details")?.open) return;
		const k = JSON.stringify(st.env);
		if (k !== key) { key = k; api = side(el, spec, stepsArr, null, st.env); }
		api?.cursor(x);
	};
	el.closest("details")?.addEventListener("toggle", render);
	return {
		title: stepsArr.S.par ? `Разбор функций при ${stepsArr.S.par.name} = …` : "Разбор функций",
		step(s) { st = s; x = null; render(); const d = el.closest("details")?.querySelector("summary span"); if (d && stepsArr.S.par) d.textContent = `при ${stepsArr.S.par.name} = ${fmt(s.pv)}`; },
		cursor(v) { x = v; if (api && el.closest("details")?.open) api.cursor(v); },
	};
}

module.exports = { title, steps, stage, info, legend, toggles, isStatic, side, more, compile, pretty, fmt };

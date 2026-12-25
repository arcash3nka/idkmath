// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД surface — поверхности (матанализ, ФНП). В конспекте:
//      ```viz
//      surface: x^2 - y^2
//      ```
//  surface  — z = f(x, y) формулой (как в plot) или параметрически: [x(u,v), y(u,v), z(u,v)]
//  x, y     — область (по умолчанию [-2, 2]); для параметрической — u, v
//  z        — обрезать по высоте: z: [-3, 3]
//  levels   — линии уровня на «полу» и на поверхности: levels: 10 (или true)
//  section  — сечение: { x: 1 } или { y: 0 } или списком
//  tangent  — касательная плоскость в точке: tangent: [1, 1]
//  points   — отмеченные точки: [[0, 0, "седло"]]
//  grid     — густота сетки (по умолчанию 56); wire: false — без сетки на поверхности
//  param    — ползунок параметра: param: { a: [0, 2] } (плеер, как у plot)
//  panel: open — разбор открыт сразу; spin: true — медленно вращать
//  Мышь: тянуть — вращать · Cmd/Ctrl + колесо или щипок — ближе/дальше · двойной клик — вид по умолчанию.
//  Справа язычок — разбор: min/max, стационарные точки (гессиан: минимум / максимум / седло),
//  при наведении — f, ∂f/∂x, ∂f/∂y, |∇f|. Формулы — те же, что в plot (разборщик общий).
// ══════════════════════════════════════════════════════════════════════════

const needs = ["vendor/three.cjs", "kinds/plot.js"];
const P = () => AV.lib["kinds/plot.js"];
const T3 = () => AV.lib["vendor/three.cjs"];

// ══ спека ════════════════════════════════════════════════════════════════
const rng = (r, d) => Array.isArray(r) && r.length === 2 && r.every(v => Number.isFinite(Number(evalNum(v)))) ? r.map(evalNum) : d;
function evalNum(v) { if (typeof v === "number") return v; try { return P().compile(String(v)).f({}); } catch { return NaN; } }

function prep(spec) {
	const { compile } = P();
	const par = spec.param && typeof spec.param === "object" ? Object.entries(spec.param)[0] : null;
	const para = Array.isArray(spec.surface);
	if (para && spec.surface.length !== 3) throw new Error("surface: параметрическая поверхность — три формулы [x(u,v), y(u,v), z(u,v)]");
	const fs = (para ? spec.surface : [spec.surface]).map(s => compile(String(s)));
	const A = para ? rng(spec.u, [0, 2 * Math.PI]) : rng(spec.x, [-2, 2]);
	const B = para ? rng(spec.v, [0, Math.PI]) : rng(spec.y, [-2, 2]);
	const ev = (f, e) => { try { const v = f.f(e); return Number.isFinite(v) ? v : NaN; } catch (err) { if (/неизвестная/.test(err.message)) throw err; return NaN; } };
	const pv = par ? (Array.isArray(par[1]) ? par[1].map(evalNum) : [0, 1]) : null;
	return {
		para, fs, A, B, par: par ? { name: par[0], lo: pv[0], hi: pv[1] } : null,
		zr: rng(spec.z, null), src: (para ? spec.surface : [spec.surface]).map(String),
		f: (x, y, e = {}) => ev(fs[0], { ...e, x, y }),
		xyz: (a, b, e = {}) => para ? [ev(fs[0], { ...e, u: a, v: b }), ev(fs[1], { ...e, u: a, v: b }), ev(fs[2], { ...e, u: a, v: b })] : [a, b, ev(fs[0], { ...e, x: a, y: b })],
	};
}

// ══ шаги: рисунок (1 шаг) или ползунок параметра ══════════════════════════
function steps(spec) {
	const S = prep(spec);
	const base = S.par ? { [S.par.name]: S.par.lo } : {};
	S.xyz((S.A[0] + S.A[1]) / 2, (S.B[0] + S.B[1]) / 2, base);   // понятная ошибка в формуле — сразу
	let out;
	if (S.par && spec.mode !== "static") {
		const { name, lo, hi } = S.par, isInt = v => Math.abs(v - Math.round(v)) < 1e-9, span = hi - lo;
		const n = isInt(lo) && isInt(hi) && span <= 40 ? span + 1 : 30;
		out = Array.from({ length: n }, (_, k) => { const v = n === span + 1 ? lo + k : lo + span * k / (n - 1); return { env: { [name]: v }, pv: v, text: spec.notes?.[v] ?? `<b>${name} = ${P().fmt(v)}</b>${k ? "" : " — двигай ползунок или жми ▶"}` }; });
	} else out = [{ env: base, text: "" }];
	out.S = S;
	return out;
}
const isStatic = spec => !(spec.param && spec.mode !== "static");
const title = spec => {
	try { const S = prep(spec); return { icon: "🏔️", name: S.para ? "Параметрическая поверхность" : `z = ${P().pretty(S.src[0])}` }; }
	catch { return { icon: "🏔️", name: "Поверхность" }; }
};
const legend = () => [];
const info = st => ({ vars: st.pv !== undefined ? [[Object.keys(st.env)[0], P().fmt(st.pv), "amber"]] : [] });

// ══ анализ: экстремумы, стационарные точки, производные ═══════════════════
function analyze(S, e) {
	const [x0, x1] = S.A, [y0, y1] = S.B, N = 120, hx = (x1 - x0) * 1e-4, hy = (y1 - y0) * 1e-4;
	const f = (x, y) => S.f(x, y, e);
	const fx = (x, y) => (f(x + hx, y) - f(x - hx, y)) / (2 * hx), fy = (x, y) => (f(x, y + hy) - f(x, y - hy)) / (2 * hy);
	const H = (x, y) => {
		const a = (f(x + hx, y) - 2 * f(x, y) + f(x - hx, y)) / (hx * hx), c = (f(x, y + hy) - 2 * f(x, y) + f(x, y - hy)) / (hy * hy);
		const b = (f(x + hx, y + hy) - f(x + hx, y - hy) - f(x - hx, y + hy) + f(x - hx, y - hy)) / (4 * hx * hy);
		return [a, b, c];
	};
	let mn = null, mx = null;
	const g2 = [];
	for (let i = 0; i <= N; i++) { g2.push([]); for (let j = 0; j <= N; j++) {
		const x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N, z = f(x, y);
		if (Number.isFinite(z)) { if (!mn || z < mn[2]) mn = [x, y, z]; if (!mx || z > mx[2]) mx = [x, y, z]; }
		const gx = fx(x, y), gy = fy(x, y);
		g2[i].push(Number.isFinite(gx + gy) ? gx * gx + gy * gy : Infinity);
	} }
	// стационарные: локальные минимумы |∇f|² на сетке → Ньютон по ∇f = 0
	const crit = [], span = Math.max(x1 - x0, y1 - y0);
	for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
		const v = g2[i][j];
		let isMin = true;
		for (let di = -1; di <= 1 && isMin; di++) for (let dj = -1; dj <= 1; dj++) if ((di || dj) && g2[i + di][j + dj] < v) { isMin = false; break; }
		if (!isMin) continue;
		let x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N;
		for (let it = 0; it < 40; it++) {
			const [a, b, c] = H(x, y), d = a * c - b * b, gx = fx(x, y), gy = fy(x, y);
			if (!Number.isFinite(d) || Math.abs(d) < 1e-12) break;
			const dx = (c * gx - b * gy) / d, dy = (a * gy - b * gx) / d;
			x -= dx; y -= dy;
			if (Math.hypot(dx, dy) < 1e-10 * span) break;
		}
		const gn = Math.hypot(fx(x, y), fy(x, y)), scale = Math.max(1, Math.abs(f(x, y)));
		if (!(x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9) || !(gn < 1e-5 * scale * Math.max(1, 1 / span))) continue;
		if (crit.some(p => Math.hypot(p[0] - x, p[1] - y) < 1e-3 * span)) continue;
		const [a, b, c] = H(x, y), D = a * c - b * b, eps = 1e-6 * Math.max(1, Math.abs(a) + Math.abs(c));
		const kind = D > eps ? (a > 0 ? "минимум" : "максимум") : D < -eps ? "седло" : "D = 0 — нужно доисследовать";
		crit.push([Math.abs(x) < 1e-9 ? 0 : x, Math.abs(y) < 1e-9 ? 0 : y, f(x, y), kind, D, a]);
		if (crit.length >= 12) break;
	}
	return { mn, mx, crit, f, fx, fy, H };
}

// ══ сцена (three.js) ══════════════════════════════════════════════════════
const css = (el, name, d) => (getComputedStyle(el).getPropertyValue(`--arc-${name}`).trim() || d);
function stage(el, spec, stepsArr, env) {
	const THREE = T3(), S = stepsArr.S, { fmt, pretty } = P();
	el.classList.add("av-surf-host");
	const box = document.createElement("div"); box.className = "av-surf"; el.appendChild(box);
	const overlay = document.createElement("div"); overlay.className = "av-surf-ov"; box.appendChild(overlay);
	const tip = document.createElement("div"); tip.className = "av-surf-tip"; box.appendChild(tip);
	const hint = document.createElement("div"); hint.className = "av-surf-hint"; hint.textContent = "тяни — вращать · ⌘/Ctrl + колесо — ближе · двойной клик — сброс"; box.appendChild(hint);
	let renderer = null, scene, cam, mesh = null, group = null, curStep = null, raf = 0, dirty = true, lost = false;
	const view = { th: -0.75, ph: 1.08, r: 6.2 };
	const reset = () => { view.th = -0.75; view.ph = 1.08; view.r = 6.2; dirty = true; };

	// координаты: математические (x, y, z) → куб [-1, 1]³; в three ось вверх — Y
	let map = null;
	function buildMap(e) {
		const pts = [];
		const N = 40;
		for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const p = S.xyz(S.A[0] + (S.A[1] - S.A[0]) * i / N, S.B[0] + (S.B[1] - S.B[0]) * j / N, e); if (p.every(Number.isFinite)) pts.push(p); }
		const lo = [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...pts.map(p => p[k])));
		if (!S.para) { lo[0] = S.A[0]; hi[0] = S.A[1]; lo[1] = S.B[0]; hi[1] = S.B[1]; }
		if (S.zr) { lo[2] = S.zr[0]; hi[2] = S.zr[1]; }
		for (let k = 0; k < 3; k++) if (hi[k] - lo[k] < 1e-9) { lo[k] -= 1; hi[k] += 1; }
		const c = lo.map((v, k) => (v + hi[k]) / 2);
		let h = lo.map((v, k) => (hi[k] - v) / 2);
		if (S.para) { const m = Math.max(...h); h = [m, m, m]; }                // параметрическая — без искажений
		else h[2] = h[2] * 1.25;                                               // график — чуть приплюснут, как в учебниках
		const to = (x, y, z) => new THREE.Vector3((x - c[0]) / h[0], (Math.max(lo[2], Math.min(hi[2], z)) - c[2]) / h[2], -(y - c[1]) / h[1]);
		return { lo, hi, c, h, to, back: v => [v.x * h[0] + c[0], -v.z * h[1] + c[1], v.y * h[2] + c[2]], floor: (lo[2] - c[2]) / h[2] };
	}

	const COL = () => ["indigo", "blue", "sky", "teal", "green", "lime", "amber"].map(n => new THREE.Color(css(el, n, "#88aaff")));
	const grad = (cols, t) => { t = Math.max(0, Math.min(1, t)) * (cols.length - 1); const k = Math.min(cols.length - 2, Math.floor(t)); return cols[k].clone().lerp(cols[k + 1], t - k); };
	const line = (pts, color, opacity = 1) => { const g = new THREE.BufferGeometry().setFromPoints(pts); return new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })); };
	const segs = (arr, color, opacity = 1) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })); };
	const quad = (a, b, c, d, color, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap(v => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })); };

	function buildScene(e) {
		if (group) { scene.remove(group); group.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); }
		group = new THREE.Group(); scene.add(group);
		map = buildMap(e);
		const N = Math.max(12, Math.min(140, Number(spec.grid) || 56)), cols = COL();
		const pos = [], color = [], idx = [], val = [];
		for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
			const a = S.A[0] + (S.A[1] - S.A[0]) * i / N, b = S.B[0] + (S.B[1] - S.B[0]) * j / N, p = S.xyz(a, b, e);
			const ok = p.every(Number.isFinite), v = ok ? map.to(...p) : new THREE.Vector3(0, map.floor, 0);
			pos.push(v.x, v.y, v.z); val.push(ok ? p[2] : NaN);
			const c = grad(cols, ok ? (p[2] - map.lo[2]) / (map.hi[2] - map.lo[2]) : 0); color.push(c.r, c.g, c.b);
		}
		const id = (i, j) => i * (N + 1) + j;
		for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
			const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
			if (q.some(k => !Number.isFinite(val[k]))) continue;
			idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
		}
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
		g.setIndex(idx); g.computeVertexNormals();
		mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.94 }));
		group.add(mesh);
		const text = new THREE.Color(css(el, "text", "#cdd6f4"));
		// сетка на поверхности — каждая N/8-я линия
		if (spec.wire !== false) {
			const w = [], step = Math.max(1, Math.round(N / 10));
			for (let i = 0; i <= N; i += step) for (let j = 0; j < N; j++) { const a = id(i, j), b = id(i, j + 1); if (Number.isFinite(val[a] + val[b])) w.push(pos[3 * a], pos[3 * a + 1], pos[3 * a + 2], pos[3 * b], pos[3 * b + 1], pos[3 * b + 2]); }
			for (let j = 0; j <= N; j += step) for (let i = 0; i < N; i++) { const a = id(i, j), b = id(i + 1, j); if (Number.isFinite(val[a] + val[b])) w.push(pos[3 * a], pos[3 * a + 1], pos[3 * a + 2], pos[3 * b], pos[3 * b + 1], pos[3 * b + 2]); }
			group.add(segs(w, text, 0.22));
		}
		// рамка-куб и пол
		const L = map.floor, Bx = [[-1, L, -1], [1, L, -1], [1, L, 1], [-1, L, 1]];
		const fr = [];
		for (let k = 0; k < 4; k++) { const a = Bx[k], b = Bx[(k + 1) % 4]; fr.push(...a, ...b); }
		for (const [x, , z] of Bx) fr.push(x, L, z, x, 1.05, z);
		group.add(segs(fr, text, 0.14));
		// линии уровня (марширующие квадраты) — на полу и на поверхности
		if (!S.para && spec.levels) {
			const K = spec.levels === true ? 10 : Math.max(2, Math.min(30, Number(spec.levels) || 10));
			const Ng = N, Z = (i, j) => val[id(i, j)];
			for (let k = 1; k < K; k++) {
				const lev = map.lo[2] + (map.hi[2] - map.lo[2]) * k / K, cc = grad(cols, k / K), fl = [], on = [];
				const P2 = (i, j) => [S.A[0] + (S.A[1] - S.A[0]) * i / Ng, S.B[0] + (S.B[1] - S.B[0]) * j / Ng];
				for (let i = 0; i < Ng; i++) for (let j = 0; j < Ng; j++) {
					const c4 = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], zs = c4.map(([a, b]) => Z(a, b));
					if (zs.some(z => !Number.isFinite(z))) continue;
					const cut = [];
					for (let s = 0; s < 4; s++) { const z1 = zs[s], z2 = zs[(s + 1) % 4]; if ((z1 < lev) !== (z2 < lev)) { const t = (lev - z1) / (z2 - z1), A = P2(...c4[s]), B2 = P2(...c4[(s + 1) % 4]); cut.push([A[0] + (B2[0] - A[0]) * t, A[1] + (B2[1] - A[1]) * t]); } }
					for (let s = 0; s + 1 < cut.length; s += 2) for (const q of [cut[s], cut[s + 1]]) { const v = map.to(q[0], q[1], lev); fl.push(v.x, L + 0.002, v.z); on.push(v.x, v.y + 0.004, v.z); }
				}
				group.add(segs(fl, cc, 0.85)); group.add(segs(on, cc, 0.55));
			}
		}
		// сечения x = c / y = c: кривая + полупрозрачная плоскость
		for (const sec of [].concat(spec.section ?? [])) {
			if (S.para || !sec) continue;
			const ax = "x" in sec ? "x" : "y", c = evalNum(sec[ax]), pts = [];
			for (let k = 0; k <= 200; k++) { const t = (ax === "x" ? S.B : S.A)[0] + ((ax === "x" ? S.B : S.A)[1] - (ax === "x" ? S.B : S.A)[0]) * k / 200; const [x, y] = ax === "x" ? [c, t] : [t, c]; const z = S.f(x, y, e); if (Number.isFinite(z)) pts.push(map.to(x, y, z)); }
			const orange = new THREE.Color(css(el, "orange", "#fab387"));
			group.add(line(pts, orange));
			const a = ax === "x" ? map.to(c, S.B[0], map.lo[2]) : map.to(S.A[0], c, map.lo[2]), b = ax === "x" ? map.to(c, S.B[1], map.lo[2]) : map.to(S.A[1], c, map.lo[2]);
			group.add(quad(a, b, new THREE.Vector3(b.x, 1, b.z), new THREE.Vector3(a.x, 1, a.z), orange, 0.1));
		}
		// касательная плоскость
		if (!S.para && Array.isArray(spec.tangent)) {
			const [a, b] = spec.tangent.map(evalNum), an = analyze(S, e), z0 = S.f(a, b, e), fxa = an.fx(a, b), fyb = an.fy(a, b);
			const r = 0.28 * Math.max(S.A[1] - S.A[0], S.B[1] - S.B[0]), pz = (x, y) => z0 + fxa * (x - a) + fyb * (y - b);
			const pink = new THREE.Color(css(el, "pink", "#f5c2e7"));
			const cs = [[a - r, b - r], [a + r, b - r], [a + r, b + r], [a - r, b + r]].map(([x, y]) => map.to(x, y, pz(x, y)));
			group.add(quad(...cs, pink, 0.32));
			const fr2 = []; for (let k = 0; k < 4; k++) fr2.push(cs[k].x, cs[k].y, cs[k].z, cs[(k + 1) % 4].x, cs[(k + 1) % 4].y, cs[(k + 1) % 4].z);
			group.add(segs(fr2, pink, 0.9));
			dot(map.to(a, b, z0), pink);
		}
		for (const [px, py, label] of spec.points ?? []) {
			const x = evalNum(px), y = evalNum(py), z = S.f(x, y, e);
			if (Number.isFinite(z)) dot(map.to(x, y, z), new THREE.Color(css(el, "text", "#fff")), label);
		}
		dirty = true;
	}
	const labels = [];
	function dot(v, color, text) {
		const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color }));
		m.position.copy(v); group.add(m);
		if (text) labels.push({ v, text });
	}

	// подписи осей и концов — HTML поверх сцены (чёткий текст в шрифте хранилища)
	function drawOverlay() {
		if (!map) return;
		const W = box.clientWidth, Hh = box.clientHeight, L = map.floor, V = (x, y, z) => new THREE.Vector3(x, y, z), items = [];
		const proj = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * Hh, p.z]; };
		const out = (v, k = 0.16) => V(v.x * (1 + k), v.y, v.z * (1 + k));   // чуть наружу от куба
		// x и y — по тем рёбрам пола, что ближе к зрителю (ниже на экране); z — по левому вертикальному ребру
		const xEdges = [[V(-1, L, -1), V(1, L, -1)], [V(-1, L, 1), V(1, L, 1)]], yEdges = [[V(1, L, 1), V(1, L, -1)], [V(-1, L, 1), V(-1, L, -1)]];
		const front = es => es.slice().sort((a, b) => (proj(b[0])[1] + proj(b[1])[1]) - (proj(a[0])[1] + proj(a[1])[1]))[0];
		const ex = front(xEdges), ey = front(yEdges);
		const nm = S.para ? ["x", "y", "z"] : ["x", "y", "z"];
		items.push([out(ex[0]), fmt(map.lo[0]), "tk"], [out(ex[1]), fmt(map.hi[0]), "tk"], [out(ex[0].clone().lerp(ex[1], 0.5), 0.3), nm[0], "ax"]);
		items.push([out(ey[0]), fmt(map.lo[1]), "tk"], [out(ey[1]), fmt(map.hi[1]), "tk"], [out(ey[0].clone().lerp(ey[1], 0.5), 0.3), nm[1], "ax"]);
		const cz = [V(-1, L, -1), V(1, L, -1), V(1, L, 1), V(-1, L, 1)].sort((a, b) => proj(a)[0] - proj(b)[0])[0];
		const zc = out(cz, 0.12);
		items.push([zc, fmt(map.lo[2]), "tk"], [V(zc.x, 1, zc.z), fmt(map.hi[2]), "tk"], [V(zc.x, 1.22, zc.z), nm[2], "ax"]);
		for (const l of labels) items.push([l.v.clone().add(V(0, 0.1, 0)), l.text, "pt"]);
		// подписи не налезают: на экране раздвигаем пересекающиеся по вертикали
		const P = items.map(([v, t, c]) => { const [x, y, z] = proj(v); return { x, y, z, t: String(t), c, w: String(t).length * 7.5 + 8 }; }).filter(p => p.z < 1);
		P.sort((a, b) => a.y - b.y);
		for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) {
			const a = P[j], b = P[i];
			if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < 14) b.y = a.y + 14;
		}
		overlay.innerHTML = P.map(p => `<span class="${p.c}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px">${p.t}</span>`).join("");
	}

	// ── жизнь сцены: создаём WebGL, только когда блок на экране ─────────────
	function init() {
		if (renderer || lost) return;
		renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		box.prepend(renderer.domElement);
		scene = new THREE.Scene();
		cam = new THREE.PerspectiveCamera(34, 1.6, 0.1, 100);
		scene.add(new THREE.HemisphereLight(0xffffff, new THREE.Color(css(el, "bg", "#1e1e2e")), 0.7));
		const sun = new THREE.DirectionalLight(0xffffff, 1.25); sun.position.set(2, 4, 3); scene.add(sun);
		const sun2 = new THREE.DirectionalLight(0xffffff, 0.4); sun2.position.set(-3, -1, -2); scene.add(sun2);
		const cv = renderer.domElement;
		let drag = null;
		cv.addEventListener("pointerdown", ev => { drag = [ev.clientX, ev.clientY, view.th, view.ph]; try { cv.setPointerCapture(ev.pointerId); } catch {} spin = false; hint.classList.add("off"); tip.style.display = "none"; });
		cv.addEventListener("pointermove", ev => {
			if (drag) { view.th = drag[2] - (ev.clientX - drag[0]) * 0.008; view.ph = Math.max(0.12, Math.min(Math.PI - 0.12, drag[3] - (ev.clientY - drag[1]) * 0.008)); dirty = true; return; }
			hover(ev);
		});
		const end = ev => { drag = null; try { cv.releasePointerCapture(ev.pointerId); } catch {} };
		cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
		cv.addEventListener("pointerleave", () => { tip.style.display = "none"; hov = null; dirty = true; env?.cursor?.(null); env?.hover?.(null); });
		cv.addEventListener("wheel", ev => { if (!(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault(); view.r = Math.max(3, Math.min(14, view.r * Math.exp(ev.deltaY * 0.004))); dirty = true; }, { passive: false });
		cv.addEventListener("dblclick", reset);
		cv.addEventListener("webglcontextlost", ev => { ev.preventDefault(); lost = true; });
		resize();
		if (curStep) { buildScene(curStep.env); }
		loop();
	}
	let spin = !!spec.spin, hov = null, hovMesh = null;
	function hover(ev) {
		if (!mesh || S.para) return;
		const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
		ray.setFromCamera(new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), cam);
		const hit = ray.intersectObject(mesh)[0];
		if (!hit) { tip.style.display = "none"; if (hovMesh) hovMesh.visible = false; dirty = true; env?.cursor?.(null); env?.hover?.(null); return; }
		const [x, y] = map.back(hit.point);
		hov = [x, y];
		if (!hovMesh) { hovMesh = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(css(el, "orange", "#fab387")) })); scene.add(hovMesh); }
		hovMesh.visible = true; hovMesh.position.copy(hit.point); dirty = true;
		const e = curStep?.env ?? {}, z = S.f(x, y, e), h = Math.max(S.A[1] - S.A[0], S.B[1] - S.B[0]) * 1e-5;
		const gx = (S.f(x + h, y, e) - S.f(x - h, y, e)) / (2 * h), gy = (S.f(x, y + h, e) - S.f(x, y - h, e)) / (2 * h);
		const solo = env?.hover ? false : env?.isOpen ? !env.isOpen() : true;
		env?.cursor?.([x, y, z, gx, gy]);
		env?.hover?.({ extra: readout(x, y, z, gx, gy) });
		if (solo) {
			tip.innerHTML = readout(x, y, z, gx, gy);
			tip.style.display = "block";
			const bw = box.clientWidth, px = ev.clientX - box.getBoundingClientRect().left, py = ev.clientY - box.getBoundingClientRect().top;
			tip.style.left = `${px + 14 + 190 > bw ? px - 200 : px + 14}px`; tip.style.top = `${Math.max(6, py - 20)}px`;
		} else tip.style.display = "none";
	}
	const readout = (x, y, z, gx, gy) => `<div class="av-read"><div class="av-read-h">(${fmt(x)}, ${fmt(y)})</div><i style="--lc:var(--arc-orange)"></i><span>f</span><b>${fmt(z)}</b><i style="--lc:var(--arc-sky)"></i><span>∂f/∂x</span><b>${fmt(gx)}</b><i style="--lc:var(--arc-teal)"></i><span>∂f/∂y</span><b>${fmt(gy)}</b><i style="--lc:var(--arc-amber)"></i><span>|∇f|</span><b>${fmt(Math.hypot(gx, gy))}</b></div>`;
	function resize() {
		if (!renderer) return;
		const w = Math.max(200, box.clientWidth), h = Math.round(Math.max(260, Math.min(520, w * 0.62)));
		box.style.height = `${h}px`;
		renderer.setSize(w, h, false); renderer.domElement.style.width = "100%"; renderer.domElement.style.height = `${h}px`;
		cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true;
	}
	function loop() {
		raf = requestAnimationFrame(loop);
		if (spin && visible) { view.th += 0.004; dirty = true; }
		if (!dirty || !renderer) return;
		dirty = false;
		const { th, ph, r } = view;
		cam.position.set(r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph), r * Math.sin(ph) * Math.cos(th));
		cam.lookAt(0, 0, 0);
		renderer.render(scene, cam);
		drawOverlay();
	}
	let visible = false;
	const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) init(); }, { rootMargin: "200px" }) : null;
	io ? io.observe(box) : init();
	const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => resize()) : null;
	ro?.observe(box);
	box.style.height = "360px";

	return {
		draw(st) {
			const changed = !curStep || JSON.stringify(curStep.env) !== JSON.stringify(st.env);
			curStep = st;
			if (renderer && changed) { labels.length = 0; buildScene(st.env); }
		},
		destroy() {
			cancelAnimationFrame(raf); io?.disconnect(); ro?.disconnect();
			if (renderer) { group?.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); renderer.dispose(); renderer.forceContextLoss?.(); renderer = null; }
		},
	};
}

// ══ панель-разбор ═════════════════════════════════════════════════════════
function side(body, spec, stepsArr, AVx, envAt) {
	const S = stepsArr.S, { fmt, pretty } = P(), e = envAt ?? stepsArr[0].env;
	const row = (k, v, c) => `<div class="pf-row"><span>${k}</span><em class="w"${c ? ` style="color:var(--arc-${c})"` : ""}>${v}</em></div>`;
	const card = (t, rows, c = "sky") => `<div class="pf" style="--lc:var(--arc-${c})"><div class="pf-h"><i></i><b>${t}</b></div>${rows}</div>`;
	if (S.para) {
		body.innerHTML = card("Параметрическая поверхность", row("x(u, v)", pretty(S.src[0])) + row("y(u, v)", pretty(S.src[1])) + row("z(u, v)", pretty(S.src[2])) + row("u", `[${fmt(S.A[0])}, ${fmt(S.A[1])}]`) + row("v", `[${fmt(S.B[0])}, ${fmt(S.B[1])}]`), "sky");
		return {};
	}
	const an = analyze(S, e), P2 = p => `(${fmt(p[0])}, ${fmt(p[1])})`;
	let h = card(`z = ${pretty(S.src[0])}`, row("область", `x ∈ [${fmt(S.A[0])}, ${fmt(S.A[1])}], y ∈ [${fmt(S.B[0])}, ${fmt(S.B[1])}]`)
		+ (an.mn ? row("min", `${fmt(an.mn[2])} в ${P2(an.mn)}`) : "") + (an.mx ? row("max", `${fmt(an.mx[2])} в ${P2(an.mx)}`) : ""), "sky");
	h += card("Стационарные точки (∇f = 0)", an.crit.length ? an.crit.map(c => row(P2(c), `${c[3]} · f = ${fmt(c[2])} · D = ${fmt(c[4])}`, c[3] === "минимум" ? "green" : c[3] === "максимум" ? "rose" : c[3] === "седло" ? "amber" : null)).join("")
		+ `<div class="pf-f">D = f<sub>xx</sub>·f<sub>yy</sub> − f<sub>xy</sub>²: D &gt; 0 и f<sub>xx</sub> &gt; 0 — минимум, f<sub>xx</sub> &lt; 0 — максимум, D &lt; 0 — седло</div>` : row("нет", "в области ∇f нигде не обнуляется"), "amber");
	if (Array.isArray(spec.tangent)) {
		const [a, b] = spec.tangent.map(evalNum), z0 = an.f(a, b), A = an.fx(a, b), B = an.fy(a, b);
		const sgn = v => v < 0 ? `− ${fmt(-v)}` : `+ ${fmt(v)}`;
		h += card(`Касательная плоскость в (${fmt(a)}, ${fmt(b)})`, row("z =", `${fmt(z0)} ${sgn(A)}·(x ${sgn(-a)}) ${sgn(B)}·(y ${sgn(-b)})`), "pink");
	}
	for (const sec of [].concat(spec.section ?? [])) if (sec) { const ax = "x" in sec ? "x" : "y"; h += card(`Сечение ${ax} = ${fmt(evalNum(sec[ax]))}`, row("кривая", `z = f(${ax === "x" ? `${fmt(evalNum(sec.x))}, y` : `x, ${fmt(evalNum(sec.y))}`})`), "orange"); }
	h += `<div class="pf-hint">Наведи на поверхность — f, ∂f/∂x, ∂f/∂y и |∇f| в точке</div><div class="pf-cur"></div>`;
	body.innerHTML = h;
	const cur = body.querySelector(".pf-cur"), hint = body.querySelector(".pf-hint");
	return {
		cursor(p) {
			if (!p) { cur.innerHTML = ""; hint.style.display = ""; return; }
			hint.style.display = "none";
			const [x, y, z, gx, gy] = p;
			cur.innerHTML = `<div class="av-read"><div class="av-read-h">(${fmt(x)}, ${fmt(y)})</div><i style="--lc:var(--arc-orange)"></i><span>f</span><b>${fmt(z)}</b><i style="--lc:var(--arc-sky)"></i><span>∂f/∂x</span><b>${fmt(gx)}</b><i style="--lc:var(--arc-teal)"></i><span>∂f/∂y</span><b>${fmt(gy)}</b><i style="--lc:var(--arc-amber)"></i><span>|∇f|</span><b>${fmt(Math.hypot(gx, gy))}</b></div>`;
		},
	};
}
function more(el, spec, stepsArr) {
	let key = null, api = null, st = null;
	const render = () => { if (!st || !el.closest("details")?.open) return; const k = JSON.stringify(st.env); if (k !== key) { key = k; api = side(el, spec, stepsArr, null, st.env); } };
	el.closest("details")?.addEventListener("toggle", render);
	return { title: "Разбор поверхности", step(s) { st = s; render(); }, cursor(p) { api?.cursor?.(p); } };
}

module.exports = { needs, title, steps, stage, info, legend, isStatic, side, more, analyze, prep };

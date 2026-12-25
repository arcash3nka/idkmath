// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ДВИЖОК ПЛЕЕРА — общий для всех видов (kinds/*.js).
//  «Сцена» (с 22.12.2026): сверху название и инструменты, дальше рисунок во всю
//  ширину, под ним пояснение шага (рядом — счётчики и переменные), внизу кнопки
//  и дорожка: деление на шаг, а если шагов слишком много для ширины — сплошная.
//  Кнопки — только значки, подсказка — при наведении.
//  Клавиши (мышь над плеером): ← → шаг, пробел — играть/пауза, Home/End.
//
//  Вид отдаёт объект:
//    title(spec)          → { icon, name }
//    steps(spec)          → [{ text, … }]  — шаги; text — пояснение (можно HTML)
//    stage(el, spec, steps, env) → { draw(step, i), destroy?() }  — сцена;
//                         env.frames(el, steps, step => svg) — готовая сцена из SVG-кадров
//    info?(step, spec)    → { stats: [[подпись, число]], vars: [[имя, значение, цвет?]], extra: html }
//    legend?(spec)        → [[цвет, подпись]]
//    random?(spec)        → новая спека (появляется кнопка 🎲)
//    toggles?(spec)       → [{ key, on, off, tip }] — кнопки-переключатели в панели (lin/log)
//    more?(el, spec, steps) → { step?(st), cursor?(x) } — свёрнутый блок «📊 …» под кнопками плеера
//    needs?: [пути]       — что загрузить заранее (three.js, другой вид) → AV.lib[путь]
//    isStatic?(spec)      → true — рисунок без шагов: сцена во всю ширину, панель выезжает по язычку
//    side?(body, spec, steps) → { cursor?(x) } — что показать в выезжающей панели
//  env (4-й аргумент stage): frames(...) — сцена из SVG-кадров; hover(info | null) — показать
//  в панели живые значения (наведение мышью), null — вернуть шаг; reload(spec) — перерисовать
//  с новой спекой, шаг сохраняется.
//  Общие ключи спеки: color (цвет палитры), speed (мс на шаг), start (номер шага), title.
// ══════════════════════════════════════════════════════════════════════════

const ICON = {
	first: '<path d="M17.5 6.5 10 12l7.5 5.5z" fill="currentColor"/><path d="M6.5 6v12"/>',
	prev:  '<path d="m14.5 6-6 6 6 6"/>',
	next:  '<path d="m9.5 6 6 6-6 6"/>',
	last:  '<path d="M6.5 6.5 14 12l-7.5 5.5z" fill="currentColor"/><path d="M17.5 6v12"/>',
	play:  '<path d="M8.5 5.8v12.4a1 1 0 0 0 1.52.85l9.9-6.2a1 1 0 0 0 0-1.7l-9.9-6.2a1 1 0 0 0-1.52.85z" fill="currentColor" stroke="none"/>',
	pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.3" fill="currentColor" stroke="none"/>',
	again: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5V9h4.5"/>',
	dice:  '<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="9" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.3" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.3" fill="currentColor" stroke="none"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
const SPEEDS = [0.5, 1, 2, 4];

function h(tag, cls, parent, html) {
	const e = document.createElement(tag);
	if (cls) e.className = cls;
	if (html !== undefined) e.innerHTML = html;
	parent?.appendChild(e);
	return e;
}
// цвет: имя из палитры (teal) → var(--arc-teal); var(...) и #hex — как есть
const col = c => !c ? null : /^(var\(|#|rgb|hsl|color-mix)/.test(c) ? c : `var(--arc-${c})`;
const esc = s => String(s).replace(/[&<>]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);

// ── Кадры-рисунки (SVG строкой на шаг) ───────────────────────────────────
//  Общая рамка по всем шагам: рисунок заполняет сцену и не прыгает между шагами.
//  minW — не увеличивать мелкий рисунок сильнее, чем до этой ширины.
function frames(el, steps, drawFn, { minW = 430, pad = 16 } = {}) {
	let vb = null;
	const measure = () => {
		if (typeof document === "undefined") return "";
		const tmp = h("div", "av-custom", document.body);   // тот же шрифт, что в сцене, иначе длинная надпись упирается в край
		tmp.style.cssText = "position:fixed;left:-10000px;top:0;width:640px;visibility:hidden";
		let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
		for (const st of steps) {
			tmp.innerHTML = drawFn(st);
			const b = tmp.querySelector("svg")?.getBBox?.();
			if (!b || !b.width) continue;
			x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
		}
		tmp.remove();
		if (x0 === Infinity) return "";
		let x = x0 - pad, y = y0 - pad, w = x1 - x0 + 2 * pad;
		if (w < minW) { x -= (minW - w) / 2; w = minW; }
		return `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${(y1 - y0 + 2 * pad).toFixed(1)}`;
	};
	return {
		draw(st) {
			if (vb === null) vb = measure();
			el.innerHTML = `<div class="av-custom">${drawFn(st)}</div>`;
			const s = el.querySelector("svg");
			if (s && vb) { s.setAttribute("viewBox", vb); s.removeAttribute("width"); }
		},
	};
}

// ── Рисунок без шагов (kind.isStatic): сцена во всю ширину + выезжающая панель ──
//  Язычок со стрелкой справа от сцены открывает панель: название, переключатели
//  и то, что рисует вид в kind.side(body, spec, steps) → { cursor?(x | null) }.
//  Нет kind.side — только сцена. spec.panel: open — открыта сразу.
function mountDrawer(el, spec, kind, AV) {
	const wrap = h("div", "av-wrap", el);
	let stage = null, side = null, open = spec.panel === "open" || spec.panel === true;
	const run = sp => {
		stage?.destroy?.();
		wrap.innerHTML = "";
		const root = h("div", `av av-drawer${open ? " is-open" : ""}`, wrap);
		if (sp.color) root.style.setProperty("--av-c", col(sp.color));
		const stageBox = h("div", "av-stage", root);
		const canvas = h("div", "av-canvas", stageBox);
		const steps = kind.steps(sp, AV);
		if (kind.side) {
			// колонка без своей высоты (её задаёт рисунок), панель лежит в ней и прокручивается
			const panel = h("div", "av-panel av-side-in", h("div", "av-side", root));
			const top = h("div", "av-top", panel);
			const t = kind.title?.(sp) ?? {};
			h("div", "av-title", top, `<i>${t.icon ?? "✦"}</i><span>${esc(sp.title ?? t.name ?? "")}</span>`);
			const tools = h("div", "av-tools", top);
			for (const tg of kind.toggles?.(sp) ?? []) {
				const b = h("button", `av-btn av-speed av-tog${sp[tg.key] ? " is-on" : ""}`, tools, esc(sp[tg.key] ? tg.on : tg.off));
				b.title = tg.tip ?? "";
				b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); run({ ...sp, [tg.key]: !sp[tg.key] }); });
			}
			side = kind.side(h("div", "av-side-body", panel), sp, steps, AV);
			const handle = h("button", "av-handle", null, icon(open ? "next" : "prev"));
			stageBox.after(handle);                         // рядом со сценой, а не поверх: не закрывает подписи
			handle.title = "панель с подробностями";
			handle.addEventListener("click", e => {
				e.preventDefault(); e.stopPropagation();
				open = !open;
				root.classList.toggle("is-open", open);
				handle.innerHTML = icon(open ? "next" : "prev");
			});
		}
		stage = kind.stage(canvas, sp, steps, { ...AV, frames, reload: run, cursor: x => side?.cursor?.(x), isOpen: () => open });
		stage.draw(steps[0], 0);
	};
	run(spec);
	return () => stage?.destroy?.();
}

// Зависимости вида (kind.needs: ["vendor/three.cjs", "kinds/plot.js"]) грузятся до отрисовки
// и лежат в AV.lib[путь] — вид берёт их синхронно. Плагин перезапускать не нужно.
async function mount(el, spec, kind, AV) {
	if (kind.needs?.length) {
		if (!AV.load) throw new Error("загрузчик не умеет подгружать зависимости — обнови плагин Arc Viz");
		AV.lib ??= {};
		for (const dep of kind.needs) AV.lib[dep] = await AV.load(dep);
	}
	return mountSync(el, spec, kind, AV);
}
function mountSync(el, spec, kind, AV) {
	if (kind.isStatic?.(spec)) return mountDrawer(el, spec, kind, AV);
	let cur = spec, steps = [], i = 0, timer = null, speed = 1, stage = null, hover = false;

	const wrap = h("div", "av-wrap", el);
	const root = h("div", "av", wrap);
	if (spec.color) root.style.setProperty("--av-c", col(spec.color));

	// ── шапка и сцена ────────────────────────────────────────────────────
	const top = h("div", "av-top", root);
	const title = h("div", "av-title", top);
	const tools = h("div", "av-tools", top);
	const canvas = h("div", "av-canvas", h("div", "av-stage", root));
	const legend = h("div", "av-legend", root);
	const btn = (parent, name, tip, fn, cls = "") => {
		const b = h("button", `av-btn ${cls}`, parent, icon(name));
		b.title = tip; b.setAttribute("aria-label", tip);
		b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); fn(); });
		return b;
	};
	const togs = h("span", "av-togs", tools);
	if (kind.random) btn(tools, "dice", "новые случайные данные", () => load({ ...cur, ...kind.random(cur) }));
	const speedB = h("button", "av-btn av-speed", tools, "1×");
	speedB.title = "скорость проигрывания";
	speedB.addEventListener("click", e => {
		e.preventDefault(); e.stopPropagation();
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		speedB.textContent = `${speed}×`;
	});

	// ── под сценой: пояснение и состояние ────────────────────────────────
	const info = h("div", "av-info", root);
	const cap = h("div", "av-cap", info);
	const state = h("div", "av-state", info);
	const stats = h("div", "av-stats", state);
	const vars = h("div", "av-vars", state);
	const extra = h("div", "av-extra", state);

	// ── кнопки и дорожка ─────────────────────────────────────────────────
	const dock = h("div", "av-dock", root);
	btn(dock, "prev", "шаг назад (←)", () => { stop(); go(i - 1); });
	const play = btn(dock, "play", "играть / пауза (пробел)", () => toggle(), "av-play");
	btn(dock, "next", "шаг вперёд (→)", () => { stop(); go(i + 1); });
	const track = h("div", "av-track", dock);
	track.title = "нажми или потяни — перейти к шагу; Home и End — в начало и в конец";
	const count = h("div", "av-count", dock);
	// деления, пока на шаг приходится хотя бы 7 px, иначе сплошная полоса с бегунком
	let segs = null, fill = null, thumb = null, trackKey = "";
	function buildTrack() {
		const w = track.clientWidth, n = steps.length, bySeg = n > 1 && w / n >= 7, k = `${n}:${bySeg}`;
		if (!w || k === trackKey) return;
		trackKey = k; track.innerHTML = ""; segs = fill = thumb = null;
		track.classList.toggle("is-seg", bySeg);
		if (bySeg) segs = steps.map(() => h("i", "", track));
		else { fill = h("div", "av-fill", track); thumb = h("div", "av-thumb", track); }
		paintTrack();
	}
	function paintTrack() {
		if (segs) return segs.forEach((s, k) => { s.className = k === i ? "is-now" : k < i ? "is-on" : ""; });
		if (!fill) return;
		const p = steps.length > 1 ? i / (steps.length - 1) * 100 : 100;
		fill.style.width = `${p}%`; thumb.style.left = `${p}%`;
	}
	// под кнопками — раскрывается вниз, кнопки при этом не двигаются
	const moreBox = h("details", "av-more", root);
	let more = null;

	// ── содержимое панели для шага ───────────────────────────────────────
	// Блок, который хоть раз бывает непустым, остаётся на месте на всех шагах
	// (пустой — невидим, но место держит): плеер не прыгает, кнопки стоят.
	const BOX = [stats, cap, vars, extra];
	function fillInfo(st) { showInfo(kind.info?.(st, cur) ?? {}, st.text ?? ""); }
	function showInfo(inf, text) {
		stats.innerHTML = (inf.stats ?? []).map(([k, v]) => `<span class="av-pill">${k ? `<em${String(k).length <= 3 ? ' class="raw"' : ""}>${esc(k)}</em>` : ""}${esc(v)}</span>`).join("");
		if (text !== null) cap.innerHTML = text;
		vars.innerHTML = (inf.vars ?? []).map(([k, v, c]) => `<span class="av-var"${c ? ` style="--vc:${col(c)}"` : ""}><em>${esc(k)}</em>${esc(v)}</span>`).join("");
		extra.innerHTML = inf.extra ?? "";
		for (const e of BOX) e.style.visibility = e.innerHTML ? "" : "hidden";
	}
	// замер: самый высокий вариант каждого блока по всем шагам → min-height
	let measuredW = 0;
	function reserve() {
		const w = info.clientWidth;
		if (!w || w === measuredW || !steps.length) return;
		measuredW = w;
		const max = BOX.map(() => 0), used = BOX.map(() => false);
		for (const e of BOX) { e.style.minHeight = ""; e.style.display = ""; }
		// показывать нечего, кроме пояснения, — оно занимает всю ширину
		const infs = steps.map(st => kind.info?.(st, cur) ?? {});
		info.classList.toggle("is-solo", !infs.some(x => x.stats?.length || x.vars?.length || x.extra));
		const measure = () => { max.fill(0); for (const st of steps) {
			fillInfo(st);
			BOX.forEach((e, k) => { if (e.innerHTML) { used[k] = true; max[k] = Math.max(max[k], e.offsetHeight); } });
		} };
		// списки высокие (стек, компоненты) — им вся ширина под пояснением: строк меньше, пустого места тоже
		info.classList.remove("is-tall"); measure();
		if (max[0] + max[2] + max[3] > 96) { info.classList.add("is-tall"); measure(); }
		BOX.forEach((e, k) => { e.style.display = used[k] ? "" : "none"; e.style.minHeight = used[k] ? `${max[k]}px` : ""; });
		fillInfo(steps[i]);
	}
	const ro = new ResizeObserver(() => { reserve(); buildTrack(); });
	ro.observe(info);

	// ── отрисовка шага ───────────────────────────────────────────────────
	function draw() {
		const st = steps[i], n = steps.length, w = String(n).length;
		stage.draw(st, i);
		more?.step?.(st);
		count.innerHTML = `<b>${i + 1}</b> / ${n}`; count.style.minWidth = `${2 * w + 3}ch`;
		fillInfo(st);
		paintTrack();
		play.innerHTML = icon(timer ? "pause" : i >= n - 1 ? "again" : "play");
		play.classList.toggle("is-on", !!timer);
	}
	const calm = matchMedia("(prefers-reduced-motion: reduce)");
	const go = k => {
		const was = cap.innerHTML; i = Math.max(0, Math.min(steps.length - 1, k)); draw();
		// новое пояснение мягко проявляется; на быстром проигрывании не мельтешит
		if (cap.innerHTML !== was && !calm.matches && !(timer && (Number(cur.speed) || 900) / speed < 450)) cap.animate([{ opacity: .25, transform: "translateY(4px)" }, {}], { duration: 200, easing: "ease-out" });
	};

	// ── проигрывание ─────────────────────────────────────────────────────
	const stop = () => { if (timer) { clearTimeout(timer); timer = null; draw(); } };
	const tick = () => {
		if (i >= steps.length - 1) { timer = null; draw(); return; }
		go(i + 1);
		timer = setTimeout(tick, (Number(cur.speed) || 900) / speed);
	};
	const toggle = () => {
		if (timer) return stop();
		if (i >= steps.length - 1) go(0);
		timer = setTimeout(tick, (Number(cur.speed) || 900) / speed / 2);
		draw();
	};

	// ── дорожка: клик и перетаскивание ───────────────────────────────────
	const seek = e => {
		const r = track.getBoundingClientRect();
		const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
		go(segs ? Math.floor(x * steps.length) : Math.round(x * (steps.length - 1)));
	};
	track.addEventListener("pointerdown", e => { stop(); track.setPointerCapture(e.pointerId); seek(e); });
	track.addEventListener("pointermove", e => { if (track.hasPointerCapture(e.pointerId)) seek(e); });

	// ── клавиши, пока мышь над плеером ───────────────────────────────────
	root.addEventListener("mouseenter", () => hover = true);
	root.addEventListener("mouseleave", () => hover = false);
	const onKey = e => {
		if (!hover || e.metaKey || e.ctrlKey || e.altKey) return;
		const a = document.activeElement;
		if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
		const act = { ArrowRight: () => { stop(); go(i + 1); }, ArrowLeft: () => { stop(); go(i - 1); }, " ": toggle,
			Home: () => { stop(); go(0); }, End: () => { stop(); go(steps.length - 1); } }[e.key];
		if (act) { e.preventDefault(); e.stopPropagation(); act(); }
	};
	document.addEventListener("keydown", onKey, true);

	// ── загрузка спеки ───────────────────────────────────────────────────
	function load(sp, keep = false) {
		if (timer) { clearTimeout(timer); timer = null; }
		const was = i;
		cur = sp;
		steps = kind.steps(cur, AV);
		if (!steps?.length) throw new Error("вид не вернул ни одного шага");
		const t = kind.title?.(cur) ?? {};
		title.innerHTML = `<i>${t.icon ?? "✦"}</i><span>${esc(cur.title ?? t.name ?? "")}</span>`;
		legend.innerHTML = (kind.legend?.(cur) ?? []).map(([c, label]) => `<span style="--lc:${col(c)}">${esc(label)}</span>`).join("");
		legend.style.display = legend.innerHTML ? "" : "none";
		togs.innerHTML = "";
		for (const tg of kind.toggles?.(cur) ?? []) {
			const b = h("button", `av-btn av-speed av-tog${cur[tg.key] ? " is-on" : ""}`, togs, esc(cur[tg.key] ? tg.on : tg.off));
			b.title = tg.tip ?? "";
			b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); load({ ...cur, [tg.key]: !cur[tg.key] }, true); });
		}
		stage?.destroy?.();
		canvas.innerHTML = "";
		moreBox.innerHTML = "";
		more = null;
		if (kind.more) {
			const sum = h("summary", "", moreBox, `<b></b> <span></span>`);
			more = kind.more(h("div", "av-more-body", moreBox), cur, steps, AV);
			sum.querySelector("b").textContent = more?.title?.replace(/ при .*$/, "") ?? "Подробнее";
		}
		moreBox.style.display = more ? "" : "none";
		const env = { ...AV, frames, reload: sp2 => load(sp2, true), cursor: x => more?.cursor?.(x),
			hover: inf => inf ? showInfo(inf, null) : fillInfo(steps[i]) };
		stage = kind.stage(canvas, cur, steps, env);
		i = Math.max(0, Math.min(steps.length - 1, keep ? was : Number(cur.start) - 1 || 0));
		measuredW = 0; trackKey = "";
		reserve(); buildTrack();
		go(i);
	}
	load(spec);

	return () => {
		if (timer) clearTimeout(timer);
		document.removeEventListener("keydown", onKey, true);
		ro.disconnect();
		stage?.destroy?.();
	};
}

module.exports = { mount, frames, col, esc, h, icon };

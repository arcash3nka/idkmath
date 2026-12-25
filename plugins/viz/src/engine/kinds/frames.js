// ══════════════════════════════════════════════════════════════════════════
//  ARC VIZ · ВИД frames — решение задачи по шагам, как на доске. В конспекте:
//      ```viz
//      frames:
//        - text: "Находим производную"
//          show: "$$f'(x) = 3x^2 - 3$$"
//        - text: "Приравниваем к нулю"
//          show: "$$3x^2 - 3 = 0 \Rightarrow x = \pm 1$$"
//      ```
//  Шаг:  show  — что пишем на доске: обычный markdown Obsidian ($$формулы$$, ==выделение==,
//                таблицы, callout-ы; длинное — блоком YAML «show: |»). Строка вместо объекта — тоже show.
//        text  — пояснение шага в панели справа
//        title — подпись шага на доске («Шаг 2. Производная»)
//        vars  — значения в панели: { x: 1, "f(x)": -2 }
//  mode: board (по умолчанию) — шаги копятся, прошлые бледнеют, текущий подсвечен
//        slides — на доске только текущий шаг
//  title — название задачи в панели.
//  Формулы рисует Obsidian (MathJax) — нужен плагин Arc Viz с доступом к API (после обновления
//  плагин выключить и включить один раз). Без него — текст как есть и подсказка.
// ══════════════════════════════════════════════════════════════════════════

function framesOf(spec) {
	const raw = spec.frames;
	if (!Array.isArray(raw) || !raw.length) throw new Error("frames: нужен список шагов — каждый с show (что на доске) и text (пояснение)");
	return raw.map((f, k) => {
		const o = typeof f === "object" && f !== null ? f : { show: String(f) };
		if (o.show === undefined && o.text === undefined) throw new Error(`frames: в шаге ${k + 1} нет ни show, ни text`);
		return { show: o.show === undefined ? "" : String(o.show), text: o.text === undefined ? "" : String(o.text), title: o.title === undefined ? null : String(o.title), vars: o.vars && typeof o.vars === "object" ? o.vars : null };
	});
}

function steps(spec) {
	const F = framesOf(spec);
	const out = F.map((f, k) => ({ k, text: f.text, vars: f.vars }));
	out.F = F;
	return out;
}
const title = spec => ({ icon: "🧮", name: spec.title ?? "Решение по шагам" });
const legend = () => [];
const info = st => ({ vars: st.vars ? Object.entries(st.vars).map(([k, v]) => [k, String(v), "amber"]) : [] });

// запасной вывод без Obsidian: экранированный текст, **жирный**, ==выделение==, `код`
const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const plain = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/==(.+?)==/g, "<mark>$1</mark>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\n/g, "<br>");

function stage(el, spec, stepsArr, env) {
	const F = stepsArr.F, slides = spec.mode === "slides";
	const board = document.createElement("div");
	board.className = `av-board${slides ? " slides" : ""}`;
	el.appendChild(board);
	const O = env?.obsidian, comp = O?.Component ? new O.Component() : null;
	comp?.load();
	const cards = F.map((f, k) => {
		const c = document.createElement("div");
		c.className = "av-fr is-future";
		const head = document.createElement("div");
		head.className = "av-fr-h";
		head.innerHTML = `<span class="av-fr-n">${k + 1}</span>${f.title ? `<span class="av-fr-t">${esc(f.title)}</span>` : ""}`;
		const body = document.createElement("div");
		body.className = "av-fr-b markdown-rendered";
		c.append(head, body);
		board.appendChild(c);
		if (O?.MarkdownRenderer?.render && env.app) {
			O.MarkdownRenderer.render(env.app, f.show, body, "", comp).catch(e => { body.innerHTML = plain(f.show); console.error("frames:", e); });
		} else body.innerHTML = plain(f.show);
		return c;
	});
	if (!O?.MarkdownRenderer) {
		const warn = document.createElement("div");
		warn.className = "av-fr-warn";
		warn.textContent = "формулы покажутся после перезапуска плагина Arc Viz (выключить и включить в «Сторонних плагинах»)";
		board.appendChild(warn);
	}
	return {
		draw(st, i) {
			cards.forEach((c, k) => {
				c.classList.toggle("is-past", k < i);
				c.classList.toggle("is-cur", k === i);
				c.classList.toggle("is-future", k > i);
			});
			// текущий шаг — в поле зрения доски (прокрутка внутри доски, не страницы)
			const cur = cards[i];
			if (cur && !slides && board.scrollHeight > board.clientHeight + 4) {
				const top = cur.offsetTop - board.offsetTop - 12;
				board.scrollTo({ top: Math.max(0, top - (board.clientHeight - cur.offsetHeight) / 3), behavior: "smooth" });
			}
		},
		destroy() { comp?.unload(); },
	};
}

module.exports = { title, steps, stage, info, legend, framesOf };

// Обёртка для сайта: находит блоки .viz, грузит плеер, когда блок рядом с экраном,
// и убирает за собой при переходе на другую страницу.
type Render = (element: HTMLElement, data: Record<string, unknown>) => Promise<() => void>

const base = () => new URL(`${document.body.dataset.basepath ?? ""}/static/plugins/viz/`, location.href)
let engine: Promise<Render> | undefined

function load(): Promise<Render> {
  return (engine ??= (async () => {
    const style = document.createElement("link")
    style.rel = "stylesheet"
    style.href = new URL("player.css", base()).href
    style.dataset.persist = "true"
    const styled = new Promise((done) => (style.onload = style.onerror = done))
    document.head.append(style)
    const [module] = await Promise.all([import(new URL("player.js", base()).href), styled])
    return module.renderPlayer
  })())
}

function setup() {
  const blocks = document.querySelectorAll<HTMLElement>(".viz:not(.is-ready)")
  if (!blocks.length) return
  const disposers: (() => void)[] = []
  let gone = false

  const mount = async (block: HTMLElement) => {
    try {
      const render = await load()
      if (gone) return
      block.replaceChildren()
      disposers.push(await render(block, JSON.parse(block.dataset.viz!)))
    } catch (err) {
      block.replaceChildren(`Рисунок не построен: ${(err as Error).message}`)
      block.className = "viz-error"
      return
    }
    block.classList.add("is-ready")
  }

  const near = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        near.unobserve(target)
        void mount(target as HTMLElement)
      }
    },
    { rootMargin: "800px 0px" },
  )
  blocks.forEach((block) => near.observe(block))
  window.addCleanup(() => {
    gone = true
    near.disconnect()
    disposers.forEach((dispose) => dispose?.())
  })
}

document.addEventListener("nav", setup)
document.addEventListener("render", setup)

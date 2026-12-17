// Each package initializes one live document per open gallery. Reparenting via
// moveBefore preserves the browsing context, including complex precomputed art.
type View = {
  el: HTMLElement
  frame: () => number
  present: (f: number) => void
  fail: () => void
}
function documentPlayer(id: string) {
  const origin = 'app://' + id.toLowerCase() + '.motion.local'
  const host = document.createElement('iframe')
  host.title = id + ' 实时动效'
  host.sandbox.add('allow-scripts', 'allow-same-origin')
  host.tabIndex = -1
  host.src = origin + '/index.html?paused'
  const views: View[] = []
  let ready = false,
    seq = 0,
    first = 1
  function draw(view: View) {
    if (view !== views.at(-1)) return
    host.style.transform = 'scale(' + (view.el.clientWidth || 480) / 1920 + ')'
    if (ready)
      host.contentWindow?.postMessage(
        { frame: view.frame(), seq: ++seq },
        origin,
      )
  }
  function activate() {
    const view = views.at(-1)
    first = seq + 1
    if (!view) {
      host.remove()
      window.removeEventListener('message', message)
      return
    }
    if (host.parentElement !== view.el) {
      if (host.isConnected && 'moveBefore' in view.el) {
        const parent = view.el as HTMLElement & {
          moveBefore(node: Node, before: Node | null): void
        }
        parent.moveBefore(host, null)
      } else {
        ready = false
        view.el.appendChild(host)
      }
    }
    draw(view)
  }
  function message(e: MessageEvent) {
    const view = views.at(-1)
    if (!view || e.source !== host.contentWindow || e.origin !== origin) return
    if (e.data?.ready) {
      ready = true
      draw(view)
    } else if (e.data?.error) view.fail()
    else if (
      Number.isSafeInteger(e.data?.frame) &&
      e.data.seq >= first &&
      e.data.seq <= seq
    )
      view.present(e.data.frame)
  }
  window.addEventListener('message', message)
  return { views, activate, draw }
}
export function createPortViews() {
  const instances = new Map<string, ReturnType<typeof documentPlayer>>()
  return (id: string, view: View) => {
    const player = instances.get(id) ?? documentPlayer(id)
    instances.set(id, player)
    player.views.push(view)
    player.activate()
    return {
      draw: () => player.draw(view),
      release() {
        const at = player.views.indexOf(view)
        if (at < 0) return
        player.views.splice(at, 1)
        if (at === player.views.length) player.activate()
        if (!player.views.length) instances.delete(id)
      },
    }
  }
}

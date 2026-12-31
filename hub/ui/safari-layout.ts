let observer: ResizeObserver | undefined
/**
 * Safari behält bei verschachtelten Rastern alte Zeilenhöhen, wenn eine Spalte schmaler wird (Chat auf, Fenster kleiner):
 * Text ragt dann über die nächste Zeile. Ein kurzer Wechsel vererbter Textmaße lässt alles neu berechnen, ohne Flackern.
 * Als ref am Hauptbereich benutzen.
 */
export function keepSafariLayout(main: HTMLElement | null) {
  observer?.disconnect(); observer = undefined
  if (!main || typeof ResizeObserver === 'undefined' || !CSS.supports('font', '-apple-system-body')) return
  let width = 0
  observer = new ResizeObserver(entries => {
    const next = entries[0]!.contentRect.width, changed = width > 0 && next !== width
    width = next
    if (!changed) return
    const { style } = document.body
    style.wordSpacing = '.01px'; style.lineHeight = '1.501'
    void document.body.offsetHeight
    style.wordSpacing = ''; style.lineHeight = ''
  })
  observer.observe(main)
}

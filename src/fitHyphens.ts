/** Titles hyphenate only where a word is wider than its line (class hyphens-fit); otherwise whole words wrap. */
export const FIT_HYPHENS_SELECTOR = [
  '.v-card-title',
  '.v-card-subtitle',
  '.section-title-h4',
  '.section-title-h5',
  '.section-title-h6',
  '.cms-content :is(h1, h2, h3, h4, h5, h6)',
  '.content-section-titles :is(h1, h2, h3, h4, h5, h6)',
  '.v-expansion-panel-title',
  '.curtain-title',
  '.curtain-title-measure',
].join(', ')

const minWordLength = 8

/** True if a word of el is wider than el's content box (measured unbroken, also when already hyphenated). */
function hasOverlongWord(el: HTMLElement): boolean {
  const style = getComputedStyle(el)
  const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  if (width <= 0) return false
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  let node: Node | null
  while ((node = walker.nextNode())) {
    const text = node.textContent ?? ''
    const re = /\S+/g
    let m: RegExpExecArray | null
    while ((m = re.exec(text))) {
      if (m[0].replace(/­/g, '').length < minWordLength) continue
      range.setStart(node, m.index)
      range.setEnd(node, m.index + m[0].length)
      let sum = 0
      for (const r of range.getClientRects()) sum += r.width
      if (sum > width + 1) return true
    }
  }
  return false
}

function update(root: ParentNode) {
  const els = root.querySelectorAll<HTMLElement>(FIT_HYPHENS_SELECTOR)
  const fit = [...els].map(hasOverlongWord)
  // change classes only where needed, so the mutation observer settles
  els.forEach((el, i) => {
    if (el.classList.contains('hyphens-fit') !== fit[i]) el.classList.toggle('hyphens-fit', fit[i])
  })
}

/**
 * Keeps hyphens-fit up to date on resize and DOM changes (client only).
 * Returns: function that stops observing.
 */
export function fitHyphens(root: HTMLElement = document.body): () => void {
  let frame = 0
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(root) })
  }
  const mutations = new MutationObserver(schedule)
  mutations.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] })
  const resize = new ResizeObserver(schedule)
  resize.observe(root)
  document.fonts?.ready.then(schedule)
  schedule()
  return () => {
    mutations.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
  }
}

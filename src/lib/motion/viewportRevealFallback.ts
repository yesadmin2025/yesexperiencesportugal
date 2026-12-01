/**
 * One shared, idle viewport check for one-shot editorial reveals.
 * IntersectionObserver remains the primary animation trigger. Safari can
 * miss an intersection after a fast scroll or layout update; if the user
 * stops with content on screen, it must still enter its final readable state.
 * No global timeout that reveals every offscreen scene, and no per-frame
 * layout reads. Pending entries are removed on reveal or component cleanup.
 */
const pending = new Map<Element, () => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function checkVisible() {
  timer = undefined;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  for (const [el, reveal] of Array.from(pending)) {
    if (!el.isConnected) {
      pending.delete(el);
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && rect.bottom > 0 &&
        rect.top < vh * 0.92 && rect.right > 0 && rect.left < vw) {
      reveal();
    }
  }
  if (!pending.size) stop();
}
function schedule() {
  if (timer !== undefined) clearTimeout(timer);
  timer = setTimeout(checkVisible, 140);
}
function stop() {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
  window.removeEventListener("scroll", schedule);
  window.removeEventListener("resize", schedule);
}
export function watchViewportReveal(el: Element, reveal: () => void): () => void {
  if (!pending.size) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }
  pending.set(el, reveal);
  schedule();
  return () => {
    pending.delete(el);
    if (!pending.size) stop();
  };
}

/**
 * One shared, throttled viewport check for one-shot editorial reveals.
 * IntersectionObserver remains the primary animation trigger. Safari can
 * miss an intersection during fast scrolling. Reveal content the visitor
 * has reached or passed, even if they scroll back before IO fires.
 * Future chapters remain animated; no per-frame layout reads or global
 * timeout. Pending entries are removed on reveal or component cleanup.
 */
const pending = new Map<Element, () => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function checkVisible() {
  timer = undefined;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const reached: Array<() => void> = [];
  for (const [el, reveal] of Array.from(pending)) {
    if (!el.isConnected) {
      pending.delete(el);
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 &&
        rect.top < vh * 0.92 && rect.right > 0 && rect.left < vw) {
      reached.push(reveal);
    }
  }
  // Batch geometry reads before changing any DOM or React reveal state.
  for (const reveal of reached) reveal();
  if (!pending.size) stop();
}
function schedule() {
  if (timer !== undefined) return;
  timer = setTimeout(checkVisible, 100);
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

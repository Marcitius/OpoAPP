// Treat a software keyboard as a change in visible space, not as a reason to
// focus a field. In particular, opening a sheet never opens the keyboard.
const inputTypes = new Set([
  "text",
  "email",
  "url",
  "tel",
  "number",
  "password",
  "search",
]);
function editingField(): HTMLElement | null {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || el.getAttribute("inputmode") === "none")
    return null;
  if (el instanceof HTMLInputElement)
    return !el.disabled && !el.readOnly && inputTypes.has(el.type) ? el : null;
  if (el instanceof HTMLTextAreaElement)
    return !el.disabled && !el.readOnly ? el : null;
  return el.isContentEditable ? el : null;
}
type Box = { top: number; bottom: number };
function fieldBounds(el: HTMLElement, room: number): Box {
  const r = el.getBoundingClientRect();
  if (el.isContentEditable) {
    const selection = window.getSelection();
    if (selection?.focusNode && el.contains(selection.focusNode)) {
      const node = selection.focusNode,
        at = selection.focusOffset,
        range = document.createRange();
      range.setStart(node, at);
      range.collapse(true);
      const rect = range.getClientRects()[0];
      if (rect?.height) return rect;
      // Empty paragraphs in WebKit have no collapsed Range rectangle.
      const line = (
        node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement
      ) as Element | null;
      const lineRect = line?.getBoundingClientRect();
      if (lineRect?.height && lineRect.height <= room) return lineRect;
    }
  }
  if (el instanceof HTMLTextAreaElement && r.height > room) {
    // A tall textarea scrolls internally. Measure just its current line without
    // touching the value, native selection, composition, or undo stack.
    const css = getComputedStyle(el),
      mirror = document.createElement("div");
    for (const key of [
      "font",
      "line-height",
      "letter-spacing",
      "word-spacing",
      "text-indent",
      "text-align",
      "direction",
      "tab-size",
      "padding",
      "border",
      "word-break",
      "overflow-wrap",
    ])
      mirror.style.setProperty(key, css.getPropertyValue(key));
    Object.assign(mirror.style, {
      position: "fixed",
      left: "-10000px",
      top: "0",
      visibility: "hidden",
      whiteSpace: "pre-wrap",
      overflowWrap: "break-word",
      boxSizing: "border-box",
      width:
        el.clientWidth +
        parseFloat(css.borderLeftWidth) +
        parseFloat(css.borderRightWidth) +
        "px",
      pointerEvents: "none",
    });
    const pos =
      el.selectionDirection === "backward"
        ? el.selectionStart
        : el.selectionEnd;
    mirror.append(document.createTextNode(el.value.slice(0, pos)));
    const marker = document.createElement("span");
    marker.textContent = el.value.slice(pos, pos + 1) || "\u200b";
    mirror.append(marker);
    document.body.append(mirror);
    const markerTop = marker.offsetTop,
      line = parseFloat(css.lineHeight) || parseFloat(css.fontSize) * 1.25;
    mirror.remove();
    const top = Math.max(
      r.top,
      Math.min(r.bottom - line, r.top + markerTop - el.scrollTop),
    );
    return { top, bottom: top + line };
  }
  return r;
}
function needed(area: Box, box: Box) {
  const pad = Math.min(
    12,
    Math.max(0, (area.bottom - area.top - (box.bottom - box.top)) / 2),
  );
  if (box.top < area.top + pad) return box.top - area.top - pad;
  if (box.bottom > area.bottom - pad) return box.bottom - area.bottom + pad;
  return 0;
}
function reveal(el: HTMLElement, view: Box) {
  if (el.isContentEditable && window.getSelection()?.isCollapsed === false)
    return;
  const zone = el.closest(
    '[role="dialog"],.review-overlay,.study-session,.settings-screen,.modal-backdrop,.overlay-portal',
  );
  const doc = document.scrollingElement,
    locked = document.documentElement.classList.contains(
      "opogc-surface-locked",
    );
  for (
    let p = el.parentElement;
    p && p !== doc && p !== document.body;
    p = p.parentElement
  ) {
    if (
      /^(auto|scroll|overlay)$/.test(getComputedStyle(p).overflowY) &&
      p.scrollHeight > p.clientHeight + 1
    ) {
      const b = p.getBoundingClientRect();
      const area = {
        top: Math.max(view.top, b.top + p.clientTop),
        bottom: Math.min(view.bottom, b.top + p.clientTop + p.clientHeight),
      };
      const bar = el.isContentEditable
        ? el
            .closest(".material-editor")
            ?.querySelector<HTMLElement>(".material-toolbar")
        : null;
      if (
        bar &&
        p.contains(bar) &&
        getComputedStyle(bar).position === "sticky"
      ) {
        const br = bar.getBoundingClientRect();
        if (br.top <= area.top + 1 && br.bottom > area.top)
          area.top = Math.min(br.bottom, area.bottom - 34);
      }
      if (area.bottom - area.top > 24) {
        const delta = needed(area, fieldBounds(el, area.bottom - area.top));
        if (Math.abs(delta) > 1) p.scrollTop += delta;
      }
    }
    if (p === zone) break;
  }
  // Only a regular page may scroll the document. Never move a page behind a
  // sheet or an underlying study session to reveal a control on the top layer.
  if (!zone && !locked && doc) {
    const delta = needed(view, fieldBounds(el, view.bottom - view.top));
    if (Math.abs(delta) > 1) doc.scrollTop += delta;
  }
}
type KeyboardGeometry = EventTarget & { boundingRect: DOMRectReadOnly };
export function watchAppViewport() {
  const root = document.documentElement,
    vv = window.visualViewport;
  const vk = (navigator as Navigator & { virtualKeyboard?: KeyboardGeometry })
    .virtualKeyboard;
  const touch =
    navigator.maxTouchPoints > 0 || matchMedia("(any-pointer: coarse)").matches;
  const set = (name: string, value: number) => {
    const px = Math.round(value) + "px";
    if (root.style.getPropertyValue(name) !== px)
      root.style.setProperty(name, px);
  };
  let idleHeight = 0,
    lastWidth = window.innerWidth,
    frame = 0,
    revealFrame = 0,
    settle = 0,
    opened = false;
  let visible: Box = { top: 0, bottom: window.innerHeight };
  let floating: DOMRectReadOnly | undefined;
  function refresh() {
    frame = 0;
    if (vv && Math.abs(vv.scale - 1) > 0.04) return; // respect deliberate pinch zoom
    const top = vv?.offsetTop ?? 0,
      w = window.innerWidth,
      vh = vv?.height ?? window.innerHeight;
    const field = editingField(),
      geo = vk?.boundingRect;
    const rect = geo && geo.height > 0 && geo.width > 0 ? geo : undefined;
    const docked = rect && rect.width >= w * 0.8 && rect.bottom >= top + vh - 3;
    const height = Math.max(1, docked ? Math.min(vh, rect.top - top) : vh);
    floating = docked ? undefined : rect;
    if (Math.abs(w - lastWidth) > 8) {
      idleHeight = 0;
      lastWidth = w;
    }
    if (!field && !opened) idleHeight = Math.max(vh, window.innerHeight);
    const nominal = Math.max(idleHeight, window.innerHeight, root.clientHeight);
    const reduced = nominal - height > Math.min(105, nominal * 0.18);
    const hasKeyboard = touch && !!field && (!!rect || reduced);
    if (!field && !reduced) idleHeight = Math.max(vh, window.innerHeight);
    opened = hasKeyboard;
    set("--visual-height", height);
    set("--visual-offset", top);
    set(
      "--keyboard-inset",
      opened ? Math.max(0, window.innerHeight - (top + height)) : 0,
    );
    root.toggleAttribute("data-soft-keyboard", opened);
    visible = { top, bottom: top + height };
    if (opened) queueReveal();
  }
  function queueReveal() {
    if (!opened || revealFrame) return;
    revealFrame = requestAnimationFrame(() => {
      revealFrame = 0;
      const current = editingField();
      if (!current || !opened || (vv && Math.abs(vv.scale - 1) > 0.04)) return;
      let area = visible;
      if (floating) {
        const f = fieldBounds(current, area.bottom - area.top),
          fr = current.getBoundingClientRect();
        if (
          fr.right > floating.left &&
          fr.left < floating.right &&
          f.bottom > floating.top &&
          f.top < floating.bottom
        ) {
          area =
            floating.top - area.top >= area.bottom - floating.bottom
              ? { top: area.top, bottom: floating.top }
              : { top: floating.bottom, bottom: area.bottom };
        }
      }
      if (area.bottom - area.top > 24) reveal(current, area);
    });
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  function focusChange() {
    queue();
    clearTimeout(settle);
    settle = window.setTimeout(queue, 320);
  }
  function selectionChange() {
    if (
      opened &&
      document.activeElement instanceof HTMLElement &&
      document.activeElement.isContentEditable
    )
      queueReveal();
  }
  refresh();
  vv?.addEventListener("resize", queue);
  vv?.addEventListener("scroll", queue);
  window.addEventListener("resize", queue);
  vk?.addEventListener("geometrychange", queue);
  if (touch) {
    document.addEventListener("focusin", focusChange);
    document.addEventListener("focusout", focusChange);
    document.addEventListener("input", queueReveal);
    document.addEventListener("selectionchange", selectionChange);
  }
  return () => {
    vv?.removeEventListener("resize", queue);
    vv?.removeEventListener("scroll", queue);
    window.removeEventListener("resize", queue);
    vk?.removeEventListener("geometrychange", queue);
    document.removeEventListener("focusin", focusChange);
    document.removeEventListener("focusout", focusChange);
    document.removeEventListener("input", queueReveal);
    document.removeEventListener("selectionchange", selectionChange);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(revealFrame);
    clearTimeout(settle);
    root.removeAttribute("data-soft-keyboard");
    for (const key of [
      "--visual-height",
      "--visual-offset",
      "--keyboard-inset",
    ])
      root.style.removeProperty(key);
  };
}

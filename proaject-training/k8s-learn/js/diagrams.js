/* Diagram helpers. Each returns an HTML string: <figure class="diagram"><svg>…</svg></figure>
   kinds: user | control | node | pod | svc | store  (colors come from CSS variables) */
window.D = (function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const defs = '<defs><marker id="dg-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker></defs>';

  function box(x, y, w, h, label, sub, kind) {
    return `<g class="dg-box k-${kind || 'node'}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>` +
      `<text class="dg-t" x="${x + w / 2}" y="${y + (sub ? h / 2 - 3 : h / 2 + 5)}">${esc(label)}</text>` +
      (sub ? `<text class="dg-s" x="${x + w / 2}" y="${y + h / 2 + 15}">${esc(sub)}</text>` : '') + '</g>';
  }

  function wrap(svg, W, H, caption) {
    return `<figure class="diagram"><svg viewBox="0 0 ${W} ${H}" style="min-width:${Math.min(W, 640)}px;max-width:${Math.round(W * 1.15)}px;margin:0 auto" role="img" aria-label="${esc(caption || 'diagram')}">${defs}${svg}</svg>` +
      (caption ? `<figcaption>${esc(caption)}</figcaption>` : '') + '</figure>';
  }

  /* flow([{label, sub, kind, arrow}], {caption, w, h, gap, dur})
     `arrow` on a step labels the arrow leaving it. An animated dot travels along each arrow. */
  function flow(steps, o) {
    o = o || {};
    const bw = o.w || 150, bh = o.h || 66, gap = o.gap || 62, pad = 12, n = steps.length;
    const W = pad * 2 + n * bw + (n - 1) * gap, H = bh + pad * 2 + 8;
    let s = '';
    steps.forEach((st, i) => {
      const x = pad + i * (bw + gap), y = pad + 8;
      s += box(x, y, bw, bh, st.label, st.sub, st.kind);
      if (i < n - 1) {
        const x1 = x + bw, x2 = x1 + gap, yy = y + bh / 2, dur = o.dur || 2.2;
        s += `<path class="dg-arrow" d="M${x1 + 2},${yy} L${x2 - 3},${yy}" marker-end="url(#dg-ah)"/>`;
        if (st.arrow) s += `<text class="dg-al" x="${(x1 + x2) / 2}" y="${yy - 9}" text-anchor="middle">${esc(st.arrow)}</text>`;
        const begin = (i * dur / n).toFixed(2);
        s += `<circle class="dg-dot" r="4" cx="0" cy="0" opacity="0"><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="M${x1},${yy} L${x2},${yy}"/>` +
          `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.88;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
      }
    });
    return wrap(s, W, H, o.caption);
  }

  /* nest({groups:[{title, kind, items:[{label, kind}]}]}, {title, caption})
     Draws boxes inside boxes, e.g. a Node containing Pods. */
  function nest(o) {
    const gw = o.gw || 170, ih = 36, ig = 9, gpad = 12, gap = 22, pad = 12, top = o.title ? 30 : 10;
    const maxItems = Math.max.apply(null, o.groups.map(g => g.items.length));
    const gh = 34 + maxItems * (ih + ig) + gpad;
    const W = pad * 2 + o.groups.length * gw + (o.groups.length - 1) * gap, H = top + gh + pad;
    let s = '';
    if (o.title) s += `<text class="dg-gt" x="${W / 2}" y="20">${esc(o.title)}</text>`;
    o.groups.forEach((g, i) => {
      const x = pad + i * (gw + gap), y = top;
      s += `<g class="k-${g.kind || 'node'}"><rect class="dg-group" x="${x}" y="${y}" width="${gw}" height="${gh}" rx="14" style="stroke:var(--kc)"/>` +
        `<text class="dg-gt" x="${x + gw / 2}" y="${y + 22}">${esc(g.title)}</text></g>`;
      g.items.forEach((it, j) => {
        s += box(x + gpad, y + 34 + j * (ih + ig), gw - gpad * 2, ih, it.label, it.sub, it.kind || 'pod');
      });
    });
    return wrap(s, W, H, o.caption);
  }

  return { flow, nest, box, esc };
})();

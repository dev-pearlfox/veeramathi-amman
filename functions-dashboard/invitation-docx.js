// The Word download, part 1: reads the pages of the invitation preview AS LAID OUT by the browser and writes each one as one Word page
// (WordprocessingML, the XML inside a .docx). Part 2 (invitation-word.js) wraps the pages into a file.
//
// Nothing flows, so nothing can drift or spill onto a second page: every LINE of text is its own small Word frame pinned to the exact
// page position the browser put it at (same x, y, font size, weight, colour, alignment), and every border line, box and fill is a
// drawn rectangle at the exact measured position. Editing a word works as usual; adding a new line means copying a neighbouring one.
// Pictures (deity photo, ornaments) are not carried over. The preview's fonts (Noto Sans / Serif Tamil, see docx-fonts.js) are embedded
// in the file, so Word draws the same letter shapes and widths.
// The pages must be on screen (class inv-measuring) with --inv-zoom 1 when this runs, so the browser can measure them.

const DX = { pageW: 864, pageH: 1152 };   // px at 96 dpi: 9 x 12 in
const dxTw = (px) => Math.round(px * 15);   // 1 px = 15 twips (1/1440 in)
const dxPt = (px) => (Math.round(px * 75) / 100).toFixed(2) + "pt";   // 1 px = 0.75 pt, as VML wants it
const dxNum = (v) => parseFloat(v) || 0;
const dxHex = (rgb) => {   // "rgb(1, 2, 3)" -> "010203"; null when transparent
  const m = String(rgb).match(/[\d.]+/g);
  return !m || (m[3] !== undefined && Number(m[3]) === 0) ? null : m.slice(0, 3).map((v) => Math.round(Number(v)).toString(16).padStart(2, "0")).join("").toUpperCase();
};
const dxRect = (el, ctx) => { const b = el.getBoundingClientRect(); return { left: b.left - ctx.ox, top: b.top - ctx.oy, right: b.right - ctx.ox, bottom: b.bottom - ctx.oy, width: b.width, height: b.height }; };
const dxHidden = (el) => { const s = getComputedStyle(el); return s.display === "none" || s.visibility === "hidden" || s.opacity === "0" || !el.getClientRects().length; };

// ---------- text: one frame per line ----------

function dxTextStyle(el) {
  const s = getComputedStyle(el), face = dxFace(s.fontFamily.split(",")[0], Number(s.fontWeight));
  let squeeze = 100;   // a text squeezed sideways in the preview (scaleX(0.81)) is character scaling in Word: its measured box is already narrow
  for (let up = el; up && !up.classList?.contains("inv-page"); up = up.parentElement) {
    const t = getComputedStyle(up).transform;
    if (t !== "none") { squeeze = Math.round(new DOMMatrix(t).a * 100); break; }
  }
  return { font: face.name, squeeze, size: dxNum(s.fontSize), italic: s.fontStyle === "italic", underline: s.textDecorationLine.includes("underline"), color: dxHex(s.color) };
}

function dxRunXml(text, st) {
  const half = Math.max(2, Math.round(st.size * 1.5));   // Word counts font size in half-points: 1 px = 0.75 pt = 1.5 half-points
  const fonts = `<w:rFonts w:ascii="${st.font}" w:hAnsi="${st.font}" w:eastAsia="${st.font}" w:cs="${st.font}"/>`;
  return `<w:r><w:rPr>${fonts}${st.italic ? "<w:i/><w:iCs/>" : ""}<w:color w:val="${st.color}"/>${st.squeeze !== 100 ? `<w:w w:val="${st.squeeze}"/>` : ""}<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>${st.underline ? '<w:u w:val="single"/>' : ""}</w:rPr><w:t xml:space="preserve">${escapeHtml(text)}</w:t></w:r>`;
}

// The pieces of one word with the rectangle each sits in: usually one piece; a word the browser broke over two lines gives two.
function dxWordPieces(node, start, end) {
  const range = document.createRange();
  range.setStart(node, start); range.setEnd(node, end);
  const rects = [...range.getClientRects()].filter((r) => r.width > 0);
  const text = node.textContent.slice(start, end);
  if (rects.length <= 1) return rects.length ? [{ text, rect: rects[0] }] : [];
  const pieces = [];   // broken word: place each character by itself
  for (let i = start; i < end; i++) {
    range.setStart(node, i); range.setEnd(node, i + 1);
    const r = [...range.getClientRects()].find((q) => q.width > 0), last = pieces[pieces.length - 1];
    if (r && last && Math.abs(last.rect.top - r.top) < last.rect.height / 2) { last.text += node.textContent[i]; last.rect = { left: Math.min(last.rect.left, r.left), right: Math.max(last.rect.right, r.right), top: Math.min(last.rect.top, r.top), bottom: Math.max(last.rect.bottom, r.bottom), height: Math.max(last.rect.bottom, r.bottom) - Math.min(last.rect.top, r.top) }; }
    else if (r) pieces.push({ text: node.textContent[i], rect: r });
    else if (last) last.text += node.textContent[i];
  }
  return pieces;
}

// Every visible word of the page, grouped into lines (words of one block sharing a vertical position).
function dxLines(page, ctx) {
  const blocks = new Map(), walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || /^(SCRIPT|STYLE|TEXTAREA)$/.test(parent.tagName) || dxHidden(parent)) continue;
    const st = dxTextStyle(parent);
    if (!st.color) continue;
    let block = parent;
    while (block.parentElement && getComputedStyle(block).display === "inline") block = block.parentElement;
    const lines = blocks.get(block) ?? [];
    blocks.set(block, lines);
    for (const m of node.textContent.matchAll(/[^ \t\n\r]+/g)) {   // a no-break space stays inside its word (the "₹ 1,000" pair)
      dxWordPieces(node, m.index, m.index + m[0].length).forEach(({ text, rect }) => {
        const mid = (rect.top + rect.bottom) / 2, line = lines.find((l) => Math.abs(l.mid - mid) < 0.4 * Math.min(l.height, rect.height));
        const word = { text, st, left: rect.left - ctx.ox, right: rect.right - ctx.ox, top: rect.top - ctx.oy, bottom: rect.bottom - ctx.oy };
        if (line) { line.words.push(word); line.top = Math.min(line.top, word.top); line.bottom = Math.max(line.bottom, word.bottom); line.mid = (line.top + line.bottom) / 2; line.height = line.bottom - line.top; }
        else lines.push({ words: [word], top: word.top, bottom: word.bottom, mid: (word.top + word.bottom) / 2, height: word.bottom - word.top, align: getComputedStyle(block).textAlign });
      });
    }
  }
  return [...blocks.values()].flat();
}

// A line becomes one Word paragraph in its own frame. The frame is wider than the text (Word's font may be wider) and grows on the
// side the text is aligned from, so the alignment point stays exactly where the browser had it.
function dxLineXml(line) {
  const words = line.words.sort((a, b) => a.left - b.left), left = words[0].left, right = Math.max(...words.map((w) => w.right)), width = right - left;
  const runs = [];
  words.forEach((w, i) => {
    const last = runs[runs.length - 1];
    if (last && JSON.stringify(last.st) === JSON.stringify(w.st)) last.text += (i ? " " : "") + w.text;
    else { if (last) last.text += " "; runs.push({ st: w.st, text: w.text }); }
  });
  const extra = Math.max(40, width * 0.5), align = ["center", "right", "end"].includes(line.align) ? (line.align === "center" ? "center" : "right") : "left";
  let x, w;
  if (align === "left") { x = left; w = Math.min(width + extra, DX.pageW - left); }
  else if (align === "right") { x = Math.max(0, right - width - extra); w = right - x; }
  else { const cx = (left + right) / 2, half = Math.min(width / 2 + extra / 2, cx, DX.pageW - cx); x = cx - half; w = 2 * half; }
  const h = dxTw(line.height);
  return `<w:p><w:pPr><w:framePr w:w="${dxTw(w)}" w:h="${h}" w:hRule="atLeast" w:hSpace="0" w:vSpace="0" w:wrap="around" w:vAnchor="page" w:hAnchor="page" w:x="${dxTw(x)}" w:y="${dxTw(line.top)}"/><w:spacing w:before="0" w:after="0" w:line="${h}" w:lineRule="atLeast"/><w:jc w:val="${align}"/></w:pPr>${runs.map((r) => dxRunXml(r.text, r.st)).join("")}</w:p>`;
}

// ---------- boxes: borders, fills, rounded boxes ----------

const dxShape = (tag, box, attrs, z) => `<w:r><w:pict><v:${tag} style="position:absolute;margin-left:${dxPt(box.left)};margin-top:${dxPt(box.top)};width:${dxPt(box.width)};height:${dxPt(box.height)};z-index:${z};mso-position-horizontal-relative:page;mso-position-vertical-relative:page" ${attrs}/></w:pict></w:r>`;
const dxFilled = (box, color, z) => dxShape("rect", box, `fillcolor="#${color}" stroked="f"`, z);

// A border line is drawn as a thin filled rectangle; the same line asked for by two neighbouring cells is joined into one.
function dxMergeSegments(segments) {
  const key = (s) => [s.vertical, Math.round(s.at * 2), s.w, s.color].join("|"), groups = new Map();
  segments.forEach((s) => { const k = key(s); groups.set(k, [...(groups.get(k) ?? []), s]); });
  const merged = [];
  groups.forEach((list) => {
    list.sort((a, b) => a.from - b.from);
    list.forEach((s) => { const last = merged[merged.length - 1]; if (last && key(last) === key(s) && s.from <= last.to + 0.75) last.to = Math.max(last.to, s.to); else merged.push({ ...s }); });
  });
  return merged;
}

// A hard shadow ("4px 4px 0 #000", no blur) is a copy of the box behind it; soft or see-through shadows are not drawn.
function dxShadow(s) {
  const m = s.boxShadow.match(/^(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px(?:\s+(-?[\d.]+)px)?$/);
  return m && Number(m[4]) === 0 && !/rgba/.test(m[1]) ? { color: dxHex(m[1]), x: Number(m[2]), y: Number(m[3]), spread: Number(m[5] ?? 0) } : null;
}

// The box of a ::before / ::after: it has no rectangle of its own, so it is worked out from its position inside its (positioned) parent.
function dxPseudoRect(el, parent, s, r) {
  if (s.content === "none" || s.content === "normal" || s.position !== "absolute" || parent.position === "static") return null;
  const border = (n) => dxNum(s[`border${n}Width`]), pad = (n) => dxNum(s[`padding${n}`]), content = s.boxSizing === "content-box";
  const width = dxNum(s.width) + (content ? pad("Left") + pad("Right") + border("Left") + border("Right") : 0), height = dxNum(s.height) + (content ? pad("Top") + pad("Bottom") + border("Top") + border("Bottom") : 0);
  const left = r.left + dxNum(parent.borderLeftWidth) + dxNum(s.left), top = r.top + dxNum(parent.borderTopWidth) + dxNum(s.top);
  return { left, top, right: left + width, bottom: top + height, width, height: Math.max(height, border("Top") + border("Bottom")) };
}

// Strips drawn with solid-colour gradients (the thin inner frame line of the ornate pages): the strips' places are in the computed
// background-position / -size, which may say "calc(100% - 17px)" (a percentage of the room left over, for a position).
const dxSplitTop = (text, separator) => {   // split at the separator, but not inside brackets
  const parts = [];
  let depth = 0, from = 0;
  [...text].forEach((c, i) => {
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (depth === 0 && c === separator) { parts.push(text.slice(from, i).trim()); from = i + 1; }
  });
  return [...parts, text.slice(from).trim()].filter(Boolean);
};
function dxLength(token, whole, imageSize, isSize) {   // "12px", "40%" or "calc(100% - 12px)"
  const base = isSize ? whole : whole - imageSize, calc = token.match(/^calc\(100%\s*-\s*([\d.]+)px\)$/);
  return calc ? base - Number(calc[1]) : token.endsWith("%") ? (base * parseFloat(token)) / 100 : parseFloat(token);
}
function dxGradientStrips(s, r) {
  if (!s.backgroundImage.includes("linear-gradient")) return [];
  const layers = dxSplitTop(s.backgroundImage, ","), positions = dxSplitTop(s.backgroundPosition, ","), sizes = dxSplitTop(s.backgroundSize, ",");
  return layers.flatMap((layer, i) => {
    const color = dxHex(layer.match(/rgba?\([^)]*\)/)?.[0] ?? "");
    if (!color) return [];
    const [w, h] = dxSplitTop(sizes[i % sizes.length], " ").map((t, k) => dxLength(t, k ? r.height : r.width, 0, true));
    const [x, y] = dxSplitTop(positions[i % positions.length], " ").map((t, k) => dxLength(t, k ? r.height : r.width, k ? h : w, false));
    return [{ left: Math.round(r.left + x), top: Math.round(r.top + y), width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)), color }];
  });
}

// Every element (and ::before / ::after) with a border, a background or a hard shadow. Borders are snapped to whole pixels the way the
// browser draws them (a 1.4 px border is 1 px, a 5.8 px one is 5 px), otherwise a thin line would smear over two pixels.
function dxBoxes(page, ctx) {
  const fills = [], segments = [], rounded = [], pageArea = DX.pageW * DX.pageH;
  const addBox = (s, r, collapsed = false) => {
    const sides = ["Top", "Right", "Bottom", "Left"].map((n) => { const w = dxNum(s[`border${n}Width`]); return { w: Math.max(1, Math.floor(w)), on: !["none", "hidden"].includes(s[`border${n}Style`]) && w > 0, color: dxHex(s[`border${n}Color`]) ?? "000000" }; });
    const radius = dxNum(s.borderTopLeftRadius), fill = dxHex(s.backgroundColor), shadow = dxShadow(s), bordered = sides.some((b) => b.on);
    const uniform = sides.every((b) => b.on && b.w === sides[0].w && b.color === sides[0].color);
    fills.push(...dxGradientStrips(s, r));
    if (shadow && shadow.color) {
      const box = { left: r.left + shadow.x - shadow.spread, top: r.top + shadow.y - shadow.spread, width: r.width + 2 * shadow.spread, height: r.height + 2 * shadow.spread };
      if (radius > 0) rounded.push({ box, radius, w: 0, color: shadow.color, fill: shadow.color }); else fills.push({ ...box, color: shadow.color });
    }
    if (radius > 0 && (uniform || (fill && !bordered))) {
      const inset = uniform ? sides[0].w / 2 : 0;
      rounded.push({ box: { left: r.left + inset, top: r.top + inset, width: r.width - 2 * inset, height: r.height - 2 * inset }, radius, w: uniform ? sides[0].w : 0, color: uniform ? sides[0].color : "000000", fill });
      return;
    }
    if (fill && r.width * r.height < pageArea * 0.9) fills.push({ left: r.left, top: r.top, width: r.width, height: r.height, color: fill });
    // A plain box: its border lies inside its edge. A cell of a collapsed table shares each line with its neighbour: the browser puts
    // that line on the cell boundary, snapped DOWN to the pixel (boundary 199.56 -> row 199), so both neighbours ask for the same line.
    const L = collapsed ? Math.floor(r.left) : Math.round(r.left), T = collapsed ? Math.floor(r.top) : Math.round(r.top);
    const R = collapsed ? Math.floor(r.right) : Math.round(r.right), Bm = collapsed ? Math.floor(r.bottom) : Math.round(r.bottom);
    const edge = (at, w, inside) => (collapsed ? at - Math.floor((w - 1) / 2) : inside ? at - w : at);   // where a line of width w starts
    if (sides[0].on) segments.push({ vertical: false, at: edge(T, sides[0].w, false), from: L, to: R, w: sides[0].w, color: sides[0].color });
    if (sides[2].on) segments.push({ vertical: false, at: edge(Bm, sides[2].w, true), from: L, to: R, w: sides[2].w, color: sides[2].color });
    if (sides[3].on) segments.push({ vertical: true, at: edge(L, sides[3].w, false), from: T, to: Bm, w: sides[3].w, color: sides[3].color });
    if (sides[1].on) segments.push({ vertical: true, at: edge(R, sides[1].w, true), from: T, to: Bm, w: sides[1].w, color: sides[1].color });
  };
  [page, ...page.querySelectorAll("*")].forEach((el) => {
    if (["IMG", "SCRIPT", "STYLE", "svg"].includes(el.tagName) || dxHidden(el)) return;
    const s = getComputedStyle(el), r = dxRect(el, ctx);
    const collapsed = s.display === "table-cell" && getComputedStyle(el.closest("table")).borderCollapse === "collapse";
    if (r.width > 0 && r.height > 0) addBox(s, r, collapsed);
    ["::before", "::after"].forEach((which) => {
      const ps = getComputedStyle(el, which), pr = dxPseudoRect(el, s, ps, r);
      if (pr && pr.width > 0 && pr.height > 0) addBox(ps, pr);
    });
  });
  let z = -251658240;   // all behind the text; a larger number is drawn later
  const out = fills.map((f) => dxFilled(f, f.color, z++));
  rounded.forEach((b) => out.push(dxShape("roundrect", b.box, `arcsize="${Math.round(Math.min(0.5, b.radius / Math.min(b.box.width, b.box.height)) * 65536)}f" fillcolor="${b.fill ? "#" + b.fill : "white"}" filled="${b.fill ? "t" : "f"}" stroked="${b.w ? "t" : "f"}" strokecolor="#${b.color}" strokeweight="${dxPt(b.w)}"`, z++)));
  dxMergeSegments(segments).forEach((s) => out.push(dxFilled(s.vertical ? { left: s.at, top: s.from, width: s.w, height: s.to - s.from } : { left: s.from, top: s.at, width: s.to - s.from, height: s.w }, s.color, z++)));
  return out;
}

// ---------- one page = one section ----------

const dxSectPr = `<w:sectPr><w:pgSz w:w="${dxTw(DX.pageW)}" w:h="${dxTw(DX.pageH)}"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;

// `number` is the page number to print (padding pages are left out, so numbers are counted again); `last` is the final page;
// env = { pictures (from dxLoadPictures), ids (a counter for the drawings' numbers) }.
function invDocxPage(page, number, last, env) {
  const o = page.getBoundingClientRect(), ctx = { ox: o.left, oy: o.top }, badge = page.querySelector(".inv-badge"), previous = badge?.textContent;
  if (badge) badge.textContent = number;
  let lines, boxes;
  try { lines = dxLines(page, ctx); boxes = dxBoxes(page, ctx); }
  finally { if (badge) badge.textContent = previous; }
  const closing = `<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${last ? "" : dxSectPr}<w:rPr><w:sz w:val="2"/></w:rPr></w:pPr>${boxes.join("")}${dxPageImages(page).map((img) => dxPictureXml(img, ctx, env)).join("")}</w:p>`;   // the shapes and pictures hang on this paragraph
  return { xml: lines.map(dxLineXml).join("") + closing, lastSectPr: last ? dxSectPr : "" };
}

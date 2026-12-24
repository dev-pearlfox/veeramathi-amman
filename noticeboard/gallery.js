// The gallery page: a grid of the photos listed in gallery-photos.js; a tap opens one big, with Previous / Next / Close (the arrow keys and Esc work too).
// It needs no database and no sign-in: the photos are plain files of the site.
const g = (id) => document.getElementById(id);
let openIndex = -1;
const captionOf = (p) => (boardLang === "en" ? p.en || p.ta : p.ta || p.en) || "";

function drawGallery() {
  g("nb-title").textContent = t("title"); g("nb-sub").textContent = t("galleryHead");
  g("nb-back").textContent = t("back"); g("nb-gal-title").textContent = t("galleryHead");
  g("nb-lb-prev").textContent = t("prev"); g("nb-lb-next").textContent = t("next"); g("nb-lb-close").textContent = t("close");
  document.querySelectorAll("[data-lang]").forEach((b) => b.classList.toggle("active", b.dataset.lang === boardLang));
  g("nb-gal-empty").hidden = GALLERY_PHOTOS.length > 0; g("nb-gal-empty").textContent = t("noPhotos");
  g("nb-grid").innerHTML = GALLERY_PHOTOS.map((p, i) => `<button type="button" class="nb-thumb" data-i="${i}" aria-label="${esc(captionOf(p) || `${t("galleryHead")} ${i + 1}`)}"><img src="${esc(p.file)}" alt="${esc(captionOf(p))}" loading="lazy" decoding="async" /></button>`).join("");
  if (openIndex >= 0) showPhoto(openIndex);
}

function showPhoto(i) {
  const n = GALLERY_PHOTOS.length;
  openIndex = (i + n) % n;
  const p = GALLERY_PHOTOS[openIndex];
  g("nb-lb-img").src = p.file; g("nb-lb-img").alt = captionOf(p);
  g("nb-lb-cap").textContent = captionOf(p); g("nb-lb-count").textContent = `${openIndex + 1} / ${n}`;
  g("nb-lightbox").hidden = false;
}
const closePhoto = () => { openIndex = -1; g("nb-lightbox").hidden = true; g("nb-lb-img").removeAttribute("src"); };

g("nb-grid").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) showPhoto(Number(b.dataset.i)); });
g("nb-lb-prev").addEventListener("click", () => showPhoto(openIndex - 1));
g("nb-lb-next").addEventListener("click", () => showPhoto(openIndex + 1));
g("nb-lb-close").addEventListener("click", closePhoto);
g("nb-lightbox").addEventListener("click", (e) => { if (e.target.id === "nb-lightbox" || e.target.classList.contains("nb-lb-stage")) closePhoto(); });
document.addEventListener("keydown", (e) => { if (openIndex < 0) return; if (e.key === "Escape") closePhoto(); if (e.key === "ArrowLeft") showPhoto(openIndex - 1); if (e.key === "ArrowRight") showPhoto(openIndex + 1); });
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => { setBoardLang(b.dataset.lang); drawGallery(); }));

setBoardLang(boardLang); drawGallery();

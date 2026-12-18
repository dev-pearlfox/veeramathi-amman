// Gives every button the SAME hover zoom, in pixels. A percentage zoom made a 300px wide button grow far more than a 90px one (the receipt's
// "which number" buttons jumped out of their popup). So the growth is a fixed number of pixels, and the scale is worked out from the
// button's own size: scale = 1 + ZOOM_GROW_PX / its longer side, never more than ZOOM_MAX (a small icon button).
//   90 px wide -> about 1.09 (the old per-area values), 300 px wide -> about 1.03, a 44 px icon button -> 1.18.
// button-zoom.css reads the result from --button-zoom and does the scaling. ONE copy for the Accounts page, Members and the Dashboard;
// it listens on the document, so buttons added later (popups, new rows) are covered without any code of their own.
const ZOOM_GROW_PX = 8;
const ZOOM_MAX = 1.18;
const ZOOM_TARGET = "button:not(.table-jump-btn), .header-link-btn, .banner-btn";   // the same set as button-zoom.css

function setButtonZoom(event) {
  const button = event.target.closest?.(ZOOM_TARGET);
  if (!button) return;
  const size = Math.max(button.offsetWidth, button.offsetHeight);   // layout size: a zoom or a parent's scale does not change it
  if (!size) return;
  const zoom = Math.min(ZOOM_MAX, 1 + ZOOM_GROW_PX / size).toFixed(3);
  if (button.style.getPropertyValue("--button-zoom") !== zoom) button.style.setProperty("--button-zoom", zoom);
}
// pointerover: a mouse arriving (and a touch, so the press size is right on a phone). focusin: a keyboard user tabbing onto a button.
document.addEventListener("pointerover", setButtonZoom, { passive: true });
document.addEventListener("focusin", setButtonZoom);

// The screen: the canvas the player sees, the low-resolution pixelfx frame everything is drawn into
// (W x view.H pixels, the canvas's own size, stretched to the screen by CSS), and the two ways of drawing into it: fill() for opaque
// rectangles, which is what nearly all the pixel art is made of, and painter() for pixelfx's shapes and text.
import { createFrame, painterFor } from "../../third_party/pixelfx/src/core/index.js";
import { $ } from "./dom.js";
import { clamp } from "./util.js";

export const view = {
  H: 420,
  // counts the resizes: a resize clears the canvas, so the loop draws again even while the picture stands still
  sizeNo: 0,
  frame: null,
  image: null,
  paintMap: null,
  emitting: false,
  emissive: new Uint32Array(1),
  floodlit: false,
  // while render/outline.js collects a sprite's silhouette: one byte per frame pixel, 1 where it drew opaque
  mask: null,
  maskBox: null,
};

export const cv = $("cv"),
  ctx = cv.getContext("2d"),
  cab = $("cab");
export const off = document.createElement("canvas"),
  octx = off.getContext("2d");
export const W = 240;

// sizing
export function resize() {
  const vw = innerWidth,
    vh = innerHeight;
  let cw = vw,
    ch = vh,
    boxed = false;
  if (vw / vh > 0.66) {
    boxed = true;
    ch = vh - 24;
    cw = Math.round(ch * 0.5625);
  }
  view.H = Math.round(clamp((W * ch) / cw, 400, 520));
  const fitH = Math.round((cw * view.H) / W);
  if (fitH > ch) cw = Math.round((ch * W) / view.H);
  else ch = fitH;
  cab.style.width = cw + "px";
  cab.style.height = ch + "px";
  cab.classList.toggle("boxed", boxed);
  // one frame column in CSS pixels, for HTML controls that sit on the game picture (the pause button)
  cab.style.setProperty("--u", cw / W + "px");
  // the canvas is the frame itself, W x view.H; CSS stretches it to the cabinet with image-rendering: pixelated
  // (it used to be the full device resolution, ~1200 x 2100 on a phone, filled and scaled up every frame)
  cv.width = W;
  cv.height = view.H;
  view.sizeNo++;
  off.width = W;
  off.height = view.H;
  view.frame = createFrame(W, view.H);
  view.image = new ImageData(W, view.H);
  ctx.imageSmoothingEnabled = false;
}
export function fill(x, y, w, hh, c) {
  if (view.paintMap) c = view.paintMap.get(c) ?? c;
  x = Math.round(x);
  y = Math.round(y);
  const FW = view.frame.w,
    x0 = Math.max(0, x),
    x1 = Math.min(FW, x + Math.round(w)),
    y0 = Math.max(0, y),
    y1 = Math.min(view.frame.h, y + Math.round(hh));
  if (x1 <= x0) return;
  const B = view.frame.color;
  for (let yy = y0; yy < y1; yy++) B.fill(c, yy * FW + x0, yy * FW + x1);
  if (view.emitting) for (let yy = y0; yy < y1; yy++) view.emissive.fill(c, yy * FW + x0, yy * FW + x1);
  if (view.mask) markMask(x0, y0, x1, y1);
}
// note a rectangle of the frame (x1, y1 exclusive) as part of the silhouette being collected
export function markMask(x0, y0, x1, y1) {
  const M = view.mask,
    b = view.maskBox,
    FW = view.frame.w;
  for (let yy = y0; yy < y1; yy++) M.fill(1, yy * FW + x0, yy * FW + x1);
  if (x0 < b.x0) b.x0 = x0;
  if (y0 < b.y0) b.y0 = y0;
  if (x1 > b.x1) b.x1 = x1;
  if (y1 > b.y1) b.y1 = y1;
}
export function emissive(f) {
  view.emitting = true;
  f();
  view.emitting = false;
}
export const painter = () => painterFor(view.frame).place(0, 0);

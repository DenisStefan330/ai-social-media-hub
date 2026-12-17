import { ratios, type Visual } from "./model";
export function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = "nexus-" + name;
  a.click();
}
export function exportText(text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  download(url, "campaign.txt");
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export async function renderJpeg(src: string, options?: Visual) {
  const i = new Image();
  i.src = src;
  await i.decode();
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(i.width, i.height));
  const [w, h] = options
    ? ratios[options.ratio]
    : [Math.round(i.width * scale), Math.round(i.height * scale)];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const k = Math.max(w / i.width, h / i.height);
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, w, h);
  if (options) {
    const filter = {
      Warm: "sepia(.14)",
      Cool: "hue-rotate(184deg) saturate(.62)",
      Dramatic: "contrast(1.38)",
      Serene: "brightness(1.15)",
      Playful: "saturate(1.6)",
    }[options.mood];
    ctx.filter =
      filter +
      " " +
      {
        Photorealistic: "contrast(1)",
        Editorial: "contrast(1.15)",
        Illustration: "saturate(1.6) contrast(1.4)",
        Minimalist: "grayscale(1)",
        "3D render": "saturate(1.15) brightness(1.08)",
      }[options.style];
  }
  ctx.drawImage(
    i,
    (w - i.width * k) / 2,
    (h - i.height * k) / 2,
    i.width * k,
    i.height * k,
  );
  return canvas.toDataURL("image/jpeg", 0.92);
}

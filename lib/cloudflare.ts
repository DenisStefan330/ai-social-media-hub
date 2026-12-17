import sharp from "sharp";
import { Issue, flux, cooldown } from "./ai";
import { cfModels, isCF, neurons, type CFModel } from "./vision";
import { reserveVision, pauseVision } from "./vision-budget";
export const connected = () =>
  !!process.env.CLOUDFLARE_API_TOKEN &&
  /^[a-f0-9]{32}$/i.test(process.env.CLOUDFLARE_ACCOUNT_ID || "");
export const hfEnabled = () =>
  !!process.env.HUGGINGFACE_API_KEY && process.env.ENABLE_FLUX === "true";
export function cfBody(
  model: CFModel,
  prompt: string,
  dims: readonly number[],
) {
  const [width, height] = dims;
  if (model === cfModels[0]) return JSON.stringify({ prompt, steps: 4 });
  if (model === cfModels[1] || model === cfModels[2]) {
    const form = new FormData();
    form.set("prompt", prompt);
    form.set("width", String(width));
    form.set("height", String(height));
    if (model === cfModels[2]) form.set("steps", "25");
    return form;
  }
  return JSON.stringify({ prompt, width, height, num_steps: 25 });
}
export async function generateImage(
  id: string,
  prompt: string,
  dims: readonly number[],
  ip: string,
) {
  if (!isCF(id)) {
    if (!hfEnabled()) throw new Issue("disabled", 503);
    await reserveVision(ip, 1);
    return flux(prompt, process.env.HUGGINGFACE_API_KEY!, dims, id);
  }
  if (!connected()) throw new Issue("disabled", 503);
  await reserveVision(ip, neurons(id, dims));
  const body = cfBody(id, prompt, dims);
  const response = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" +
      process.env.CLOUDFLARE_ACCOUNT_ID +
      "/ai/run/" +
      id,
    {
      method: "POST",
      body,
      headers: {
        Authorization: "Bearer " + process.env.CLOUDFLARE_API_TOKEN,
        ...(typeof body === "string"
          ? { "Content-Type": "application/json" }
          : {}),
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(35000),
    },
  );
  if (response.status === 429) {
    const delay = cooldown(response);
    await pauseVision(delay);
    throw new Issue("rate", 429, delay);
  }
  if (!response.ok)
    throw new Issue(
      response.status === 403 || response.status === 401
        ? "visionAccess"
        : "photo",
      502,
    );
  const type = response.headers.get("content-type") || "";
  let bytes: Buffer;
  if (type.startsWith("image/"))
    bytes = Buffer.from(await response.arrayBuffer());
  else {
    const json = await response.json();
    const image = json.result?.image;
    if (!json.success || typeof image !== "string" || image.length > 18000000)
      throw new Issue("photo");
    bytes = Buffer.from(
      image.replace(/^data:image\/\w+;base64,/, ""),
      "base64",
    );
  }
  if (!bytes.length || bytes.length > 13500000) throw new Issue("photo");
  const jpg = await sharp(bytes, { limitInputPixels: 16000000 })
    .resize(dims[0], dims[1], { fit: "cover" })
    .jpeg({ quality: 90 })
    .toBuffer();
  if (jpg.length > 2900000) throw new Issue("photo");
  return "data:image/jpeg;base64," + jpg.toString("base64");
}

export const cfModels = [
  "@cf/black-forest-labs/flux-1-schnell",
  "@cf/black-forest-labs/flux-2-klein-4b",
  "@cf/black-forest-labs/flux-2-dev",
  "@cf/leonardo/lucid-origin",
  "@cf/leonardo/phoenix-1.0",
] as const;
export type CFModel = (typeof cfModels)[number];
export const displayNames = {
  [cfModels[0]]: "FLUX.1 Schnell",
  [cfModels[1]]: "FLUX.2 Klein 4B",
  [cfModels[2]]: "FLUX.2 Dev",
  [cfModels[3]]: "Leonardo Lucid Origin",
  [cfModels[4]]: "Leonardo Phoenix 1.0",
};
export const isCF = (id: string): id is CFModel =>
  cfModels.some((m) => m === id);
export function neurons(id: CFModel, dims: readonly number[]) {
  const [w, h] = dims;
  // Charge whole tiles on each axis. Schnell always returns a square.
  const tiles = Math.ceil(w / 512) * Math.ceil(h / 512);
  if (id === cfModels[0]) return Math.ceil(4.8 * 4 + 9.6 * 4);
  if (id === cfModels[1]) return Math.ceil(26.05 * tiles);
  if (id === cfModels[2]) return Math.ceil(37.5 * tiles * 25);
  if (id === cfModels[3]) return 636 * tiles + 12 * 25;
  if (id === cfModels[4]) return 530 * tiles + 10 * 25;
  throw Error("Unknown model");
}

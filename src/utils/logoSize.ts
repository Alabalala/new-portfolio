import sharp from "sharp";

// Build-time only (static output): reads intrinsic size of /public/logos/<name>.webp
// and scales it to the rendered CSS height so the <img> gets width/height attrs.
export async function logoSize(name: string, height: number) {
  const { width = height, height: h = height } = await sharp(`public/logos/${name}.webp`).metadata();
  return { width: Math.round((width / h) * height), height };
}

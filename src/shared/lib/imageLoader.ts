// next/image loader that keeps every picture off Vercel's image optimiser
// (/_next/image), whose Hobby quota is 1,000 source images.
// Sanity pictures are resized by cdn.sanity.io; files from /public are served as they are.
type LoaderArgs = { src: string; width: number; quality?: number };

export default function imageLoader({ src, width, quality }: LoaderArgs): string {
  if (src.startsWith("https://cdn.sanity.io/")) {
    const url = new URL(src);
    const params = url.searchParams;
    const presetWidth = Number(params.get("w"));
    const presetHeight = Number(params.get("h"));
    if (presetWidth && presetHeight) {
      params.set("h", String(Math.round((presetHeight * width) / presetWidth)));
    }
    params.set("w", String(width));
    params.set("q", String(quality ?? 75));
    if (!params.has("auto")) params.set("auto", "format");
    if (!params.has("fit")) params.set("fit", "max");
    return url.toString();
  }
  // Static files ignore the query; the width keeps each srcset entry distinct.
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}

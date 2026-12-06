import type { ImageMetadata } from "astro";
import goatHead from "../assets/roster-photos/goat-head.png";

const images = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/roster-photos/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}",
  { eager: true },
);

const photoBySlug = new Map<string, ImageMetadata>();

for (const [path, image] of Object.entries(images)) {
  const relative = path.replace("/src/assets/roster-photos/", "").toLowerCase();
  const key = relative.replace(/\.[^.]+$/, "");
  photoBySlug.set(key, image.default);
}

export interface RosterPhoto {
  src: ImageMetadata;
  isFallback: boolean;
}

export function getRosterPhoto(team: string, slug: string): RosterPhoto {
  const src = photoBySlug.get(`${team}/${slug}`.toLowerCase());

  return src ? { src, isFallback: false } : { src: goatHead, isFallback: true };
}

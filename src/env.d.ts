/// <reference types="astro/client" />

// Astro's default asset declarations only cover lowercase extensions.
// The existing image library still has uppercase extensions, so declare the
// variants we import until those files are normalized.
declare module "*.JPG" {
  const image: import("astro").ImageMetadata;
  export default image;
}

declare module "*.JPEG" {
  const image: import("astro").ImageMetadata;
  export default image;
}

declare module "*.PNG" {
  const image: import("astro").ImageMetadata;
  export default image;
}

declare module "*.WEBP" {
  const image: import("astro").ImageMetadata;
  export default image;
}

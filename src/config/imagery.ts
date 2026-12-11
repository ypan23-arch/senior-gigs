export type ImageAsset = {
  src: string;
  alt: string;
  position?: string;
};

// Photo credit and license are recorded in docs/IMAGE-CREDITS.md.
// Keep imagery on the homepage; individual jobs use compact category icons.
export const homepageImage: ImageAsset = {
  src: "/images/home-friends.webp",
  alt: "两位老人在公园里一起看手机",
  position: "58% 44%",
};
export const defaultUserImage: ImageAsset = {
  src: "/images/auntie-su.jpg",
  alt: "我的照片",
  position: "38% 38%",
};

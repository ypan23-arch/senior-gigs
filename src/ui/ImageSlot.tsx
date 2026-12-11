import Image from "next/image";
import type { ImageAsset } from "../config/imagery";
import { useI18n } from "./I18n";

export function ImageSlot({
  asset,
  className = "",
  wide = false,
}: {
  asset?: ImageAsset;
  className?: string;
  wide?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div
      className={`imageSlot ${className}`}
      aria-hidden={asset ? undefined : true}
    >
      {asset ? (
        <Image
          unoptimized
          fill
          src={asset.src}
          alt={t(asset.alt)}
          priority={wide}
          sizes={wide ? "(max-width: 760px) 100vw, 720px" : "80px"}
          style={{
            objectFit: "cover",
            objectPosition: `var(--image-position, ${asset.position ?? "center"})`,
          }}
        />
      ) : (
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8" cy="8" r="1.5" />
          <path d="m3 17 5-5 4 4 4-6 5 7" />
        </svg>
      )}
    </div>
  );
}

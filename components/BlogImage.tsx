import Image from "next/image";
import { uploadedImageSize } from "@/lib/uploads";

type Props = {
  src: string;
  alt: string;
  sizes?: string;
  preload?: boolean;
  className?: string;
};

/**
 * Optimized image for uploaded photos: resized per screen, served as AVIF/WebP
 * and lazy-loaded. Falls back to a plain <img> for external or legacy images.
 */
export default function BlogImage({ src, alt, sizes = "(max-width: 760px) 100vw, 720px", preload, className }: Props) {
  const size = uploadedImageSize(src);
  if (!size) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={className} loading={preload ? "eager" : "lazy"} />;
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={size.width}
      height={size.height}
      sizes={sizes}
      preload={preload}
      className={className}
      unoptimized={src.endsWith(".gif")}
    />
  );
}

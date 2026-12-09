import Image from "next/image";

/**
 * Personal logo. Defaults to the bundled `/icon.svg` (the same mark v1 used).
 * To serve it from Supabase Storage instead, set NEXT_PUBLIC_LOGO_URL in
 * .env.local to the object's public URL, e.g.
 * https://<project>.supabase.co/storage/v1/object/public/media/icons/logo.png
 */
export const LOGO_URL = process.env.NEXT_PUBLIC_LOGO_URL || "/icon.svg";

type LogoProps = {
  alt?: string;
  className?: string;
  size: number;
};

/** Always loaded eagerly: it is tiny and sits above the fold (navbar, hero). */
export default function Logo({ alt = "Logo", className = "", size }: LogoProps) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden bg-white ${className}`}
      style={{ width: size, height: size }}
    >
      <Image src={LOGO_URL} alt={alt} fill sizes={`${size}px`} loading="eager" fetchPriority="high" className="object-cover" />
    </span>
  );
}

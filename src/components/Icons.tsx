import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

/** CareSync brand mark — a medical heart with an ECG trace. */
export function LogoMark({ size = 44, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="caresync-logo" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563ff" />
          <stop offset="1" stopColor="#0a3fd6" />
        </linearGradient>
      </defs>
      <path
        d="M24 43S4 31.5 4 17.8C4 11.8 8.6 7 14.3 7c3.9 0 7.2 2 9.7 5.2C26.5 9 29.8 7 33.7 7 39.4 7 44 11.8 44 17.8 44 31.5 24 43 24 43Z"
        fill="url(#caresync-logo)"
      />
      <path
        d="M8.5 23.5h7l3-6 4.5 12 3.5-8 2.5 2h8"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Modern X (formerly Twitter) brand glyph. */
export function XLogo({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.3l-4.9-6.4L6.1 22H3l7.3-8.4L1.9 2h6.5l4.4 5.8zm-1.1 18h1.7L7.3 3.8H5.5z" />
    </svg>
  );
}

export function FacebookLogo({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M14 8.5V6.8c0-.9.6-1.1 1-1.1h2.2V2.6L14.2 2.5C11.1 2.4 9.4 4.3 9.4 7.5v1H7v3.8h2.4V22H14v-9.7h2.6l.4-3.8z" />
    </svg>
  );
}

export function YoutubeLogo({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M22 8.2s-.2-2.8-1.1-4a2 2 0 0 0-1.4-1.4C17.8 2.5 12 2.5 12 2.5s-5.8 0-7.5.3A2 2 0 0 0 3.1 4.2C2.2 5.4 2 8.2 2 8.2s-.2 3 .2 5.7c.1 1.4 1 2.8 2.4 3 .9.2 7.5.4 7.5.4s5.9 0 7.6-.3a2 2 0 0 0 1.4-1.4c.9-1.2 1.1-4 1.1-4s.2-3-.1-5.4zM10 15V9l5.2 3z" />
    </svg>
  );
}

export function LinkedinLogo({ size = 18, ...props }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M5.2 8.5H2V22h3.2zM3.6 2a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8M22 13.6c0-3.2-1.7-4.7-4-4.7a3.5 3.5 0 0 0-3.2 1.7V8.5H11.6c.1 1.5 0 13.5 0 13.5h3.2V14c0-1.3.7-2.1 1.8-2.1s1.7.8 1.7 2.1v8h3.7z" />
    </svg>
  );
}

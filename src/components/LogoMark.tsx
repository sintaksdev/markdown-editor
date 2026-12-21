/**
 * The sintaks.dev brand mark, taken from https://www.sintaks.dev/sintaks-logo.svg
 * so the editor, the site, and the install icons stay identical. The asset is
 * copied to public/sintaks-logo.svg for reference.
 */
export default function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      class="logo-mark"
    >
      <g transform="translate(4 4) scale(0.875)">
        <rect width="64" height="64" rx="12" fill="var(--logo-mark)" />
        <g
          fill="none"
          stroke="var(--logo-ink)"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M27 22 17 32 27 42" />
          <path d="M31 42 35 22" />
          <path d="M37 22 47 32 37 42" />
        </g>
      </g>
    </svg>
  );
}

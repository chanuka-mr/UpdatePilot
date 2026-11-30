/**
 * UpdatePilot brand components.
 * Uses the official light/dark PNG lockups from the brand identity spec.
 *
 * logo-light.png — for white / light surfaces
 * logo-dark.png  — for #111827 / dark surfaces
 *
 * Theme switching is handled via Tailwind dark: variants (next-themes sets
 * the "dark" class on <html>), so no client-side JS is required.
 */

/**
 * Full horizontal lockup image — switches between the light and dark PNG
 * automatically based on the active colour scheme.
 *
 * height defaults to 36px; width is set to `auto` so the aspect ratio is
 * always preserved regardless of the size you pass.
 */
export function BrandLogo({
  height = 36,
  className,
}: {
  height?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center ${className ?? ''}`} style={{ height }}>
      {/* Light mode logo */}
      <img
        src="/logo-light.png"
        alt="UpdatePilot"
        height={height}
        style={{ height, width: 'auto' }}
        className="block dark:hidden"
        draggable={false}
      />
      {/* Dark mode logo */}
      <img
        src="/logo-dark.png"
        alt="UpdatePilot"
        height={height}
        style={{ height, width: 'auto' }}
        className="hidden dark:block"
        draggable={false}
      />
    </span>
  );
}

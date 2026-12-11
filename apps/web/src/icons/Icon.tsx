import type { CSSProperties } from 'react';
import { ICONS, type IconName } from './icons';

/** Ícono propio (React). `fill` recolorea la parte de color; el trazo usa el color del texto. */
export function Icon({
  name,
  size = 28,
  fill,
  className,
  title,
}: {
  name: IconName;
  size?: number;
  fill?: string;
  className?: string;
  title?: string;
}) {
  const style = fill ? ({ '--i-fill': fill } as CSSProperties) : undefined;
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}

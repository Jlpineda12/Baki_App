import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { hrefFor, type Route } from '../lib/router';

export interface MapStop {
  id: string;
  route: Route | null;
  icon: IconName;
  color: string;
  label: string;
  sub: string;
  done?: boolean;
  locked?: boolean;
}

/** Posiciones de las islas sobre un mar de 400×640 (camino serpenteante). */
const SPOTS = [
  { x: 200, y: 560 },
  { x: 298, y: 448 },
  { x: 118, y: 345 },
  { x: 282, y: 238 },
  { x: 150, y: 128 },
];

/** Mapa de islas: cada parada es un enlace grande y táctil; el camino punteado se anima. */
export function IslandMap({ stops }: { stops: MapStop[] }) {
  const pts = SPOTS.slice(0, stops.length);
  const path = pts
    .map((p, i) => {
      if (i === 0) return `M${p.x} ${p.y}`;
      const prev = pts[i - 1]!;
      const midY = (prev.y + p.y) / 2;
      return `C${prev.x} ${midY} ${p.x} ${midY} ${p.x} ${p.y}`;
    })
    .join(' ');
  const firstOpen = stops.findIndex((s) => !s.done && !s.locked);

  return (
    <div className="map">
      <svg className="map__sea" viewBox="0 0 400 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="seaGlow" cx="50%" cy="40%" r="75%">
            <stop offset="0" stopColor="#8EDCFF" />
            <stop offset="1" stopColor="#2FA9E8" />
          </radialGradient>
        </defs>
        <rect width="400" height="640" fill="url(#seaGlow)" />
        {[90, 250, 420, 600].map((y, i) => (
          <path key={y} className="map__wave" style={{ animationDelay: `${i * -1.3}s` }} d={`M-40 ${y} q25 -10 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0`} />
        ))}
        <path d={path} className="map__route-shadow" />
        <path d={path} className="map__route" />
        {pts.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <ellipse rx="64" ry="26" cy="18" fill="#1C6FC4" opacity=".35" />
            <ellipse rx="58" ry="24" cy="8" fill="#F3BF7F" />
            <ellipse rx="52" ry="20" cy="2" fill="#FFE9C9" />
            <ellipse rx="40" ry="14" cy="-2" fill="#7FDCA4" />
          </g>
        ))}
      </svg>
      <ol className="map__stops">
        {stops.map((s, i) => {
          const p = pts[i]!;
          const style = { left: `${(p.x / 400) * 100}%`, top: `${(p.y / 640) * 100}%`, '--stop': s.color } as React.CSSProperties;
          const body = (
            <>
              <span className="stop__disc">
                <Icon name={s.locked ? 'lock' : s.done ? 'check' : s.icon} size={34} fill={s.locked ? '#A9B3C7' : undefined} />
              </span>
              <span className="stop__label">
                <strong>{s.label}</strong>
                <small>{s.sub}</small>
              </span>
            </>
          );
          const cls = `stop ${s.done ? 'is-done' : ''} ${s.locked ? 'is-locked' : ''} ${i === firstOpen ? 'is-next' : ''}`;
          return (
            <li key={s.id} style={style}>
              {s.route && !s.locked ? (
                <a className={cls} href={hrefFor(s.route)}>
                  {body}
                </a>
              ) : (
                <span className={cls} aria-disabled="true">
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

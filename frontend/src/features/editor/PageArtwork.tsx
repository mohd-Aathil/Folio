import type { CSSProperties } from 'react';

type AnyObject = Record<string, unknown>;

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function pathToD(path: unknown): string {
  if (!Array.isArray(path)) return '';
  return path
    .map((command) => {
      if (!Array.isArray(command)) return '';
      return command
        .map((part) => (typeof part === 'number' ? Number(part.toFixed(2)) : String(part)))
        .join(' ');
    })
    .join(' ');
}

function shapeBody(object: AnyObject, stroke: string, strokeWidth: number) {
  // Fabric serialises class names ('Path', 'FabricImage', 'Rect'), so normalise.
  const type = String(object.type ?? '').toLowerCase();
  const fill = object.fill === 'transparent' || !object.fill ? 'none' : String(object.fill);

  if (type === 'path') {
    return (
      <path
        d={pathToD(object.path)}
        fill={fill}
        stroke={object.stroke ? String(object.stroke) : stroke}
        strokeWidth={num(object.strokeWidth, strokeWidth)}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={object.stroke ? 1 : 0.85}
      />
    );
  }
  if (type === 'image') {
    return (
      <image
        href={String(object.src ?? '')}
        width={num(object.width, 200)}
        height={num(object.height, 200)}
        preserveAspectRatio="none"
      />
    );
  }
  if (type === 'rect') {
    return (
      <rect
        width={num(object.width, 100)}
        height={num(object.height, 100)}
        rx={num(object.rx, 0)}
        ry={num(object.ry, 0)}
        fill={fill}
        stroke={object.stroke ? String(object.stroke) : 'none'}
        strokeWidth={num(object.strokeWidth, strokeWidth)}
      />
    );
  }
  if (type === 'ellipse' || type === 'circle') {
    const rx = num(object.rx, num(object.width, 100) / 2);
    const ry = num(object.ry, num(object.height, 100) / 2);
    return (
      <ellipse
        cx={rx}
        cy={ry}
        rx={rx}
        ry={ry}
        fill={fill}
        stroke={object.stroke ? String(object.stroke) : 'none'}
        strokeWidth={num(object.strokeWidth, strokeWidth)}
      />
    );
  }
  if (type === 'triangle') {
    const width = num(object.width, 120);
    const height = num(object.height, 120);
    return (
      <polygon
        points={`${width / 2},0 ${width},${height} 0,${height}`}
        fill={fill}
        stroke={object.stroke ? String(object.stroke) : 'none'}
        strokeWidth={num(object.strokeWidth, strokeWidth)}
      />
    );
  }
  if (type === 'line') {
    return (
      <line
        x1={0}
        y1={0}
        x2={num(object.width, 100)}
        y2={0}
        stroke={object.stroke ? String(object.stroke) : stroke}
        strokeWidth={num(object.strokeWidth, strokeWidth)}
        strokeLinecap="round"
      />
    );
  }
  if (type === 'text' || type === 'i-text' || type === 'textbox') {
    return (
      <text
        x={0}
        y={num(object.fontSize, 32)}
        fontSize={num(object.fontSize, 32)}
        fontFamily={String(object.fontFamily ?? 'Caveat, cursive')}
        fill={object.fill ? String(object.fill) : stroke}
      >
        {String(object.text ?? '')}
      </text>
    );
  }
  return null;
}

/**
 * Draws the shared canvas objects as SVG. Reading mode, the page flip and PDF
 * export use this instead of starting one Fabric canvas per page.
 */
export function PageArtwork({
  objects,
  pageWidth,
  pageHeight,
  className,
}: {
  objects: AnyObject[];
  pageWidth: number;
  pageHeight: number;
  className?: string;
  style?: CSSProperties;
}) {
  if (objects.length === 0) return null;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${pageWidth} ${pageHeight}`}
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}
      aria-hidden
    >
      {objects.map((object, index) => {
        const left = num(object.left);
        const top = num(object.top);
        const scaleX = num(object.scaleX, 1);
        const scaleY = num(object.scaleY, 1);
        const angle = num(object.angle);
        const opacity = num(object.opacity, 1);
        return (
          <g
            key={String(object.folioId ?? index)}
            transform={`translate(${left} ${top}) rotate(${angle}) scale(${scaleX} ${scaleY})`}
            opacity={opacity}
          >
            {shapeBody(object, '#40372F', 2)}
          </g>
        );
      })}
    </svg>
  );
}

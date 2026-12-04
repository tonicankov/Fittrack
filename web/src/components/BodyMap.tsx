import type { Muscle } from '../lib/exercises'

// A simple front and back figure with one shape per muscle group.
// Each figure is 110 units wide; shapes on the left side are mirrored to the right.

type Shape =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'path'; d: string }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r: number }

interface Region {
  muscle: Muscle | null
  /** Centre line of the figure the shape belongs to. */
  center: number
  shape: Shape
  /** Draw a mirrored copy on the other side. */
  paired?: boolean
}

const FRONT = 55
const BACK = 165

const regions: Region[] = [
  // Front: frame first, then muscles on top
  { muscle: null, center: FRONT, shape: { kind: 'ellipse', cx: 55, cy: 15, rx: 9, ry: 11 } },
  { muscle: null, center: FRONT, shape: { kind: 'ellipse', cx: 24, cy: 97, rx: 4, ry: 6 }, paired: true },
  { muscle: null, center: FRONT, shape: { kind: 'ellipse', cx: 45, cy: 190, rx: 6, ry: 4 }, paired: true },
  { muscle: 'neck', center: FRONT, shape: { kind: 'rect', x: 50, y: 25, w: 10, h: 8, r: 3 } },
  { muscle: 'traps', center: FRONT, shape: { kind: 'path', d: 'M50 29 L50 36 L40 36 Z' }, paired: true },
  { muscle: 'shoulders', center: FRONT, shape: { kind: 'ellipse', cx: 35, cy: 43, rx: 7.5, ry: 8 }, paired: true },
  { muscle: 'chest', center: FRONT, shape: { kind: 'path', d: 'M54 37 H42 Q38 46 42 52 Q48 56 54 53 Z' }, paired: true },
  { muscle: 'biceps', center: FRONT, shape: { kind: 'ellipse', cx: 29.5, cy: 60, rx: 5, ry: 10 }, paired: true },
  { muscle: 'forearms', center: FRONT, shape: { kind: 'ellipse', cx: 25.5, cy: 80, rx: 4.5, ry: 10.5 }, paired: true },
  { muscle: 'abdominals', center: FRONT, shape: { kind: 'rect', x: 46.5, y: 56, w: 17, h: 30, r: 5 } },
  { muscle: 'abductors', center: FRONT, shape: { kind: 'ellipse', cx: 40, cy: 93, rx: 4.5, ry: 7 }, paired: true },
  { muscle: 'quadriceps', center: FRONT, shape: { kind: 'ellipse', cx: 45, cy: 120, rx: 7.5, ry: 20 }, paired: true },
  { muscle: 'adductors', center: FRONT, shape: { kind: 'ellipse', cx: 52, cy: 104, rx: 3, ry: 11 }, paired: true },
  { muscle: 'calves', center: FRONT, shape: { kind: 'ellipse', cx: 45, cy: 160, rx: 5, ry: 15 }, paired: true },

  // Back
  { muscle: null, center: BACK, shape: { kind: 'ellipse', cx: 165, cy: 15, rx: 9, ry: 11 } },
  { muscle: null, center: BACK, shape: { kind: 'ellipse', cx: 134, cy: 97, rx: 4, ry: 6 }, paired: true },
  { muscle: null, center: BACK, shape: { kind: 'ellipse', cx: 155, cy: 190, rx: 6, ry: 4 }, paired: true },
  { muscle: 'neck', center: BACK, shape: { kind: 'rect', x: 160, y: 25, w: 10, h: 6, r: 3 } },
  { muscle: 'traps', center: BACK, shape: { kind: 'path', d: 'M165 29 L180 38 L165 50 L150 38 Z' } },
  { muscle: 'shoulders', center: BACK, shape: { kind: 'ellipse', cx: 145, cy: 43, rx: 7.5, ry: 8 }, paired: true },
  { muscle: 'triceps', center: BACK, shape: { kind: 'ellipse', cx: 139.5, cy: 60, rx: 5, ry: 10 }, paired: true },
  { muscle: 'forearms', center: BACK, shape: { kind: 'ellipse', cx: 135.5, cy: 80, rx: 4.5, ry: 10.5 }, paired: true },
  { muscle: 'lats', center: BACK, shape: { kind: 'path', d: 'M152 44 Q147 60 155 76 L162 72 L162 52 Z' }, paired: true },
  { muscle: 'middle back', center: BACK, shape: { kind: 'rect', x: 162.5, y: 51, w: 5, h: 20, r: 2 } },
  { muscle: 'lower back', center: BACK, shape: { kind: 'rect', x: 157, y: 74, w: 16, h: 11, r: 3 } },
  { muscle: 'glutes', center: BACK, shape: { kind: 'ellipse', cx: 157.5, cy: 95, rx: 8, ry: 8.5 }, paired: true },
  { muscle: 'hamstrings', center: BACK, shape: { kind: 'ellipse', cx: 155, cy: 124, rx: 7.5, ry: 17 }, paired: true },
  { muscle: 'calves', center: BACK, shape: { kind: 'ellipse', cx: 155, cy: 160, rx: 6, ry: 14 }, paired: true },
]

function renderShape(shape: Shape, key: string, fill: string, transform?: string) {
  const common = { fill, transform, stroke: 'var(--surface)', strokeWidth: 1.2 }
  switch (shape.kind) {
    case 'ellipse':
      return <ellipse key={key} {...common} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} />
    case 'rect':
      return <rect key={key} {...common} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} />
    case 'path':
      return <path key={key} {...common} d={shape.d} />
  }
}

interface Props {
  primary: Muscle[]
  secondary: Muscle[]
}

/** Front and back view with the trained muscles coloured in. */
export default function BodyMap({ primary, secondary }: Props) {
  const fillFor = (muscle: Muscle | null) =>
    muscle === null
      ? 'var(--muscle-frame)'
      : primary.includes(muscle)
        ? 'var(--muscle-primary)'
        : secondary.includes(muscle)
          ? 'var(--muscle-secondary)'
          : 'var(--muscle-idle)'

  const label = [
    primary.length ? `Works ${primary.join(', ')}` : null,
    secondary.length ? `also ${secondary.join(', ')}` : null,
  ]
    .filter(Boolean)
    .join('; ')

  return (
    <svg className="body-map" viewBox="0 0 220 210" role="img" aria-label={label || 'Muscles worked'}>
      {regions.flatMap((region, i) => {
        const fill = fillFor(region.muscle)
        const shapes = [renderShape(region.shape, `${i}`, fill)]
        if (region.paired) {
          shapes.push(renderShape(region.shape, `${i}m`, fill, `matrix(-1 0 0 1 ${2 * region.center} 0)`))
        }
        return shapes
      })}
      <text x={FRONT} y={208} textAnchor="middle" className="body-map-label">
        Front
      </text>
      <text x={BACK} y={208} textAnchor="middle" className="body-map-label">
        Back
      </text>
    </svg>
  )
}

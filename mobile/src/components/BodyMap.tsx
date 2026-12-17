import Svg, { Ellipse, Path, Rect, Text as SvgText } from 'react-native-svg'
import type { Muscle } from '../lib/shared'
import { useTheme } from '../lib/theme'

// The same figure as the web app: front and back, one shape per muscle group,
// left-side shapes mirrored to the right.

type Shape =
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'path'; d: string }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r: number }

interface Region {
  muscle: Muscle | null
  center: number
  shape: Shape
  paired?: boolean
}

const FRONT = 55
const BACK = 165

const regions: Region[] = [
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

export default function BodyMap({ primary, secondary, width = 220 }: { primary: Muscle[]; secondary: Muscle[]; width?: number }) {
  const c = useTheme()
  const fillFor = (m: Muscle | null) =>
    m === null ? c.muscleFrame : primary.includes(m) ? c.kcal : secondary.includes(m) ? c.muscleSecondary : c.muscleIdle

  const draw = (shape: Shape, key: string, fill: string, transform?: string) => {
    const common = { fill, stroke: c.surface, strokeWidth: 1.2, transform }
    switch (shape.kind) {
      case 'ellipse':
        return <Ellipse key={key} {...common} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} />
      case 'rect':
        return <Rect key={key} {...common} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} />
      case 'path':
        return <Path key={key} {...common} d={shape.d} />
    }
  }

  return (
    <Svg width={width} height={(width * 210) / 220} viewBox="0 0 220 210" accessibilityLabel={`Works ${primary.join(', ')}`}>
      {regions.flatMap((r, i) => {
        const fill = fillFor(r.muscle)
        const shapes = [draw(r.shape, `${i}`, fill)]
        if (r.paired) shapes.push(draw(r.shape, `${i}m`, fill, `matrix(-1 0 0 1 ${2 * r.center} 0)`))
        return shapes
      })}
      <SvgText x={FRONT} y={208} textAnchor="middle" fontSize={9} fill={c.inkSoft}>
        Front
      </SvgText>
      <SvgText x={BACK} y={208} textAnchor="middle" fontSize={9} fill={c.inkSoft}>
        Back
      </SvgText>
    </Svg>
  )
}

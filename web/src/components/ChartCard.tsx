import type { ReactNode } from 'react'

interface Props {
  title: string
  /** One sentence for screen readers about what the chart shows. */
  summary: string
  controls?: ReactNode
  children: ReactNode
}

/** A chart with its title and controls. */
export default function ChartCard({ title, summary, controls, children }: Props) {
  return (
    <section className="chart-card section">
      <div className="chart-head">
        <h2>{title}</h2>
        {controls}
      </div>
      <div className="chart" role="img" aria-label={summary}>
        {children}
      </div>
    </section>
  )
}

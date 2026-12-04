import { Outlet, useLocation } from 'react-router-dom'
import { SubNav } from '../../components/Layout'

export default function LogPage() {
  // The workout editor takes the whole page
  const editing = /^\/log\/workouts\/(new|[^/]+\/edit)/.test(useLocation().pathname)
  return (
    <main className="page">
      {!editing && (
        <>
          <h1>Log</h1>
          <SubNav
            links={[
              { to: '/log/workouts', label: 'Workouts' },
              { to: '/log/meals', label: 'Food' },
              { to: '/log/body', label: 'Body' },
            ]}
          />
        </>
      )}
      <Outlet />
    </main>
  )
}

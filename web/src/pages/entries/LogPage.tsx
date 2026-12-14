import { Outlet, useLocation } from 'react-router-dom'
import { BarbellIcon, ScaleIcon, UtensilsIcon } from '../../components/Icons'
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
              { to: '/log/workouts', label: 'Workouts', icon: <BarbellIcon size={18} /> },
              { to: '/log/meals', label: 'Food', icon: <UtensilsIcon size={18} /> },
              { to: '/log/body', label: 'Body', icon: <ScaleIcon size={18} /> },
            ]}
          />
        </>
      )}
      <Outlet />
    </main>
  )
}

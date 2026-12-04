import { useState } from 'react'
import BodyLog from '../../components/entries/BodyLog'
import FoodDay from '../../components/entries/FoodDay'
import WorkoutList from '../../components/entries/WorkoutList'
import { Screen, Segmented, T } from '../../components/ui'

type Section = 'workouts' | 'food' | 'body'

export default function LogScreen() {
  const [section, setSection] = useState<Section>('workouts')
  return (
    <Screen>
      <T v="title">Log</T>
      <Segmented
        value={section}
        onChange={setSection}
        options={[
          { value: 'workouts', label: 'Workouts' },
          { value: 'food', label: 'Food' },
          { value: 'body', label: 'Body' },
        ]}
      />
      {section === 'workouts' ? <WorkoutList /> : section === 'food' ? <FoodDay /> : <BodyLog />}
    </Screen>
  )
}

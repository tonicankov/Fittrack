import { useState } from 'react'
import BodyLog from '../../components/entries/BodyLog'
import FoodDay from '../../components/entries/FoodDay'
import WorkoutList from '../../components/entries/WorkoutList'
import { PageTitle, Screen, Segmented, T } from '../../components/ui'

type Section = 'workouts' | 'food' | 'body'

export default function LogScreen() {
  const [section, setSection] = useState<Section>('workouts')
  return (
    <Screen>
      <PageTitle>Log</PageTitle>
      <Segmented
        value={section}
        onChange={setSection}
        options={[
          { value: 'workouts', label: 'Workouts', icon: 'barbell-outline' },
          { value: 'food', label: 'Food', icon: 'restaurant-outline' },
          { value: 'body', label: 'Body', icon: 'scale-outline' },
        ]}
      />
      {section === 'workouts' ? <WorkoutList /> : section === 'food' ? <FoodDay /> : <BodyLog />}
    </Screen>
  )
}

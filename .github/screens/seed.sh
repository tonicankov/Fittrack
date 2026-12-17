#!/usr/bin/env bash
# Demo data for the README screenshots: one member with a month of history and one friend.
set -euo pipefail
API=http://localhost:8080/api
TOKEN=$1
FRIEND=$2
H=(-H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json')
F=(-H "Authorization: Bearer $FRIEND" -H 'Content-Type: application/json')
d() { date -u -d "$1 days ago" +%Y-%m-%d; }

curl -fs -X PUT "$API/me" "${H[@]}" -d '{"displayName":"Alex","sex":"Male","birthYear":1999,"heightCm":182,"activityLevel":"Light","dietStyle":"HighProtein"}' >/dev/null
curl -fs -X PUT "$API/me" "${F[@]}" -d '{"displayName":"Sam","sex":"Female","birthYear":2000,"heightCm":168,"activityLevel":"Active"}' >/dev/null
curl -fs -X PUT "$API/me/avatar" -H "Authorization: Bearer $FRIEND" -H 'Content-Type: image/jpeg' --data-binary @.github/screens/avatar.jpg >/dev/null

for i in $(seq 40 -1 0); do
  w=$(python3 -c "print(round(84.6 - $((40-i))*0.06 + (($i*7)%5)*0.12, 1))")
  curl -fs -X PUT "$API/measurements/$(d $i)" "${H[@]}" -d "{\"weightKg\":$w}" >/dev/null
  if [ $((i % 2)) -eq 0 ]; then curl -fs -X PUT "$API/steps/$(d $i)" "${H[@]}" -d "{\"steps\":$((6500 + (i*733)%6000))}" >/dev/null; fi
done
curl -fs -X POST "$API/goals" "${H[@]}" -d "{\"metric\":\"BodyWeight\",\"targetValue\":79,\"targetDate\":\"$(date -u -d '110 days' +%Y-%m-%d)\"}" >/dev/null

push='[{"name":"Barbell Bench Press - Medium Grip","exerciseId":"Barbell_Bench_Press_-_Medium_Grip","kind":"Strength","sets":[{"reps":8,"weightKg":80},{"reps":8,"weightKg":80},{"reps":6,"weightKg":85}]},{"name":"Dumbbell Shoulder Press","exerciseId":"Dumbbell_Shoulder_Press","kind":"Strength","sets":[{"reps":10,"weightKg":24},{"reps":10,"weightKg":24}]},{"name":"Pushups","exerciseId":"Pushups","kind":"Strength","sets":[{"reps":20,"weightKg":0},{"reps":15,"weightKg":0}]}]'
legs='[{"name":"Barbell Squat","exerciseId":"Barbell_Squat","kind":"Strength","sets":[{"reps":5,"weightKg":100},{"reps":5,"weightKg":105},{"reps":5,"weightKg":110}]},{"name":"Romanian Deadlift","exerciseId":"Romanian_Deadlift","kind":"Strength","sets":[{"reps":8,"weightKg":90},{"reps":8,"weightKg":90}]},{"name":"Running","exerciseId":"fittrack-running","kind":"Cardio","durationSeconds":1260,"distanceKm":4.2}]'
n=1
for i in 33 31 28 26 24 21 19 17 14 12 10 7 5 3 1; do
  ex=$([ $((n % 2)) -eq 0 ] && echo "$legs" || echo "$push")
  name=$([ $((n % 2)) -eq 0 ] && echo "Legs" || echo "Push day")
  curl -fs -X POST "$API/workouts" "${H[@]}" -d "{\"name\":\"$name\",\"performedAt\":\"$(d $i)T17:30:00Z\",\"durationSeconds\":$((3100 + n*83)),\"exercises\":$ex}" >/dev/null
  n=$((n+1))
done
curl -fs -X POST "$API/templates" "${H[@]}" -d "{\"name\":\"Push day\",\"exercises\":$push}" >/dev/null
curl -fs -X POST "$API/templates" "${H[@]}" -d "{\"name\":\"Legs\",\"exercises\":$legs}" >/dev/null

for food in '{"name":"Oats with banana","calories":520,"proteinG":18,"carbsG":88,"fatG":10}' '{"name":"Skyr with berries","calories":210,"proteinG":24,"carbsG":22,"fatG":1}' '{"name":"Chicken rice bowl","calories":780,"proteinG":52,"carbsG":95,"fatG":18}' '{"name":"Protein shake","calories":160,"proteinG":30,"carbsG":5,"fatG":2}'; do
  curl -fs -X POST "$API/foods" "${H[@]}" -d "$food" >/dev/null
done
for i in $(seq 27 -1 0); do
  day=$(d $i); kcal=$((2050 + (i*271)%650)); prot=$((115 + (i*37)%55))
  curl -fs -X POST "$API/meals" "${H[@]}" -d "{\"name\":\"Oats with banana\",\"type\":\"Breakfast\",\"eatenAt\":\"${day}T08:00:00Z\",\"calories\":520,\"proteinG\":18,\"carbsG\":88,\"fatG\":10}" >/dev/null
  curl -fs -X POST "$API/meals" "${H[@]}" -d "{\"name\":\"Chicken rice bowl\",\"type\":\"Lunch\",\"eatenAt\":\"${day}T12:30:00Z\",\"calories\":$((kcal-1350)),\"proteinG\":$((prot-48)),\"carbsG\":90,\"fatG\":18}" >/dev/null
  if [ "$i" -ne 0 ]; then curl -fs -X POST "$API/meals" "${H[@]}" -d "{\"name\":\"Salmon and potatoes\",\"type\":\"Dinner\",\"eatenAt\":\"${day}T18:30:00Z\",\"calories\":830,\"proteinG\":30,\"carbsG\":70,\"fatG\":34}" >/dev/null; fi
done

# The friend's latest workouts appear in the feed
curl -fs -X POST "$API/workouts" "${F[@]}" -d '{"name":"Upper body","durationSeconds":3420,"exercises":[{"name":"Pullups","exerciseId":"Pullups","kind":"Strength","sets":[{"reps":6,"weightKg":0},{"reps":5,"weightKg":0}]},{"name":"Dumbbell Bench Press","exerciseId":"Dumbbell_Bench_Press","kind":"Strength","sets":[{"reps":10,"weightKg":14},{"reps":10,"weightKg":14}]}]}' >/dev/null
curl -fs -X POST "$API/workouts" "${H[@]}" -d "{\"name\":\"Legs\",\"durationSeconds\":3780,\"exercises\":$legs}" >/dev/null
curl -fs -X POST "$API/workouts" "${F[@]}" -d '{"name":"Rowing","durationSeconds":1800,"exercises":[{"name":"Rowing, Stationary","exerciseId":"Rowing_Stationary","kind":"Cardio","durationSeconds":1800,"distanceKm":6.1}]}' >/dev/null
echo seeded

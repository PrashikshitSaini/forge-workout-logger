import assert from "node:assert/strict";
import test from "node:test";
import { buildWorkoutExport } from "../lib/workout-export.ts";

const bench = { id: "bench", name: "Bench press", muscle_group: "chest", equipment: "barbell", type: "strength" };

test("workout export preserves all sets and derives completed-set trends only", () => {
  const result = buildWorkoutExport([
    {
      id: "workout-1", performed_on: "2026-08-01", notes: null, finished_at: "2026-08-01T12:00:00Z", created_at: "2026-08-01T10:00:00Z",
      regime: { id: "regime-1", name: "Strength", started_on: "2026-07-01", ended_on: null }, routine: null,
      session_exercises: [{ id: "session-exercise-1", position: 0, notes: null, created_at: "2026-08-01T10:00:00Z", exercise: bench, sets: [
        { id: "set-2", set_number: 2, weight: 100, reps: 5, rpe: 8, duration_seconds: null, level: null, done: true, created_at: "2026-08-01T10:01:00Z" },
        { id: "set-1", set_number: 1, weight: 95, reps: 5, rpe: null, duration_seconds: null, level: null, done: false, created_at: "2026-08-01T10:00:00Z" },
      ] }],
    },
  ], { from: null, to: null }, "2026-08-05T00:00:00.000Z");

  assert.equal(result.summary.workouts, 1);
  assert.equal(result.summary.sets, 2);
  assert.equal(result.summary.completed_sets, 1);
  assert.equal(result.summary.strength_volume, 500);
  assert.deepEqual(result.workouts[0].session_exercises[0].sets.map((entry) => entry.set_number), [1, 2]);
  assert.equal(result.exercise_trends[0].entries[0].best_weight, 100);
  assert.equal(result.exercise_trends[0].entries[0].estimated_one_rep_max, 117);
});

test("workout export records the order exercises were actually performed", () => {
  const squat = { id: "squat", name: "Squat", muscle_group: "quads", equipment: "barbell", type: "strength" };
  const row = { id: "row", name: "Row", muscle_group: "back", equipment: "cable", type: "strength" };
  const curl = { id: "curl", name: "Curl", muscle_group: "biceps", equipment: "dumbbell", type: "strength" };
  const set = (id, done, completed_at) => ({
    id, set_number: 1, weight: 100, reps: 8, rpe: null, duration_seconds: null, level: null, done, created_at: "2026-11-02T10:00:00Z", completed_at,
  });
  const result = buildWorkoutExport([
    {
      id: "workout-1", performed_on: "2026-11-02", notes: null, finished_at: null, created_at: "2026-11-02T10:00:00Z",
      regime: null, routine: null,
      session_exercises: [
        { id: "se-squat", position: 0, notes: null, created_at: "2026-11-02T10:00:00Z", exercise: squat, sets: [set("a", true, "2026-11-02T10:20:00Z")] },
        { id: "se-row", position: 1, notes: null, created_at: "2026-11-02T10:00:00Z", exercise: row, sets: [set("b", true, "2026-11-02T10:05:00Z")] },
        { id: "se-curl", position: 2, notes: null, created_at: "2026-11-02T10:00:00Z", exercise: curl, sets: [set("c", false, null)] },
      ],
    },
  ], { from: null, to: null }, "2026-11-03T00:00:00.000Z");

  const byName = Object.fromEntries(result.workouts[0].session_exercises.map((entry) => [entry.exercise.name, entry]));
  assert.equal(byName.Row.performed_position, 0);
  assert.equal(byName.Squat.performed_position, 1);
  assert.equal(byName.Curl.performed_position, 2);
  assert.equal(byName.Row.performed_at, "2026-11-02T10:05:00Z");
  assert.equal(byName.Curl.performed_at, null);
});

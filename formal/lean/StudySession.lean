import Lean

namespace BSMEAssurance.StudySession

inductive Status where
  | active
  | paused
  | ended
  deriving DecidableEq, Repr

inductive EndReason where
  | none
  | completed
  | finishedEarly
  | testTimeout
  deriving DecidableEq, Repr

structure State where
  status : Status
  cursor : Nat
  queueLength : Nat
  presented : Bool
  outcomes : List Nat
  deadlineReached : Bool
  timedOutCurrent : Bool
  endReason : EndReason
  deriving Repr, DecidableEq

def markPresented (s : State) : State :=
  if s.status = .active ∧ s.cursor < s.queueLength then
    { s with presented := true }
  else
    s

def complete (s : State) (activityIndex : Nat) : State :=
  if activityIndex ∈ s.outcomes then
    s
  else if s.status = .active ∧
      s.cursor < s.queueLength ∧
      activityIndex = s.cursor ∧
      s.presented = true then
    let nextCursor := s.cursor + 1
    let finished := nextCursor = s.queueLength
    { s with
      cursor := nextCursor
      presented := false
      outcomes := s.outcomes ++ [activityIndex]
      status := if finished then .ended else .active
      endReason := if finished then .completed else .none
    }
  else
    s

def finishTimeout (s : State) : State :=
  if s.status ≠ .ended ∧ s.deadlineReached = true then
    { s with
      status := .ended
      endReason := .testTimeout
      timedOutCurrent := s.presented && decide (s.cursor < s.queueLength)
    }
  else
    s

def finishEarly (s : State) : State :=
  if s.status ≠ .ended then
    { s with status := .ended, endReason := .finishedEarly }
  else
    s

def restore (s : State) : State :=
  match s.status with
  | .ended => s
  | .active => { s with status := .paused }
  | .paused => s

-- Function-level properties of this reference contract model.
-- These theorems do not, by themselves, prove the separately authored
-- TypeScript implementation. The CI conformance harness compares both on
-- explicit executable vectors.
theorem mark_presented_preserves_cursor (s : State) :
    (markPresented s).cursor = s.cursor := by
  unfold markPresented
  split <;> rfl

theorem mark_presented_is_idempotent (s : State) :
    markPresented (markPresented s) = markPresented s := by
  by_cases h : s.status = .active ∧ s.cursor < s.queueLength
  · simp [markPresented, h]
  · simp [markPresented, h]

theorem duplicate_completion_is_noop (s : State) (activityIndex : Nat)
    (h : activityIndex ∈ s.outcomes) :
    complete s activityIndex = s := by
  simp [complete, h]

theorem completion_advances_exactly_once (s : State) (activityIndex : Nat)
    (hStatus : s.status = .active)
    (hCurrent : s.cursor < s.queueLength)
    (hCurrentActivity : activityIndex = s.cursor)
    (hPresented : s.presented = true)
    (hNotCompleted : activityIndex ∉ s.outcomes) :
    (complete s activityIndex).cursor = s.cursor + 1 := by
  have hNotCompletedCurrent : s.cursor ∉ s.outcomes := by
    simpa [hCurrentActivity] using hNotCompleted
  simp [complete, hNotCompletedCurrent, hStatus, hCurrent, hCurrentActivity, hPresented]

theorem completion_appends_one_outcome (s : State) (activityIndex : Nat)
    (hStatus : s.status = .active)
    (hCurrent : s.cursor < s.queueLength)
    (hCurrentActivity : activityIndex = s.cursor)
    (hPresented : s.presented = true)
    (hNotCompleted : activityIndex ∉ s.outcomes) :
    (complete s activityIndex).outcomes = s.outcomes ++ [activityIndex] := by
  have hNotCompletedCurrent : s.cursor ∉ s.outcomes := by
    simpa [hCurrentActivity] using hNotCompleted
  simp [complete, hNotCompletedCurrent, hStatus, hCurrent, hCurrentActivity, hPresented]

theorem timeout_before_deadline_is_noop (s : State)
    (h : s.deadlineReached = false) :
    finishTimeout s = s := by
  simp [finishTimeout, h]

theorem timeout_preserves_cursor (s : State) :
    (finishTimeout s).cursor = s.cursor := by
  unfold finishTimeout
  split <;> rfl

theorem timeout_preserves_outcomes (s : State) :
    (finishTimeout s).outcomes = s.outcomes := by
  unfold finishTimeout
  split <;> rfl

theorem early_finish_preserves_outcomes (s : State) :
    (finishEarly s).outcomes = s.outcomes := by
  unfold finishEarly
  split <;> rfl

theorem restore_preserves_cursor (s : State) :
    (restore s).cursor = s.cursor := by
  unfold restore
  split <;> rfl

theorem restore_preserves_outcomes (s : State) :
    (restore s).outcomes = s.outcomes := by
  unfold restore
  split <;> rfl

theorem restore_is_idempotent (s : State) :
    restore (restore s) = restore s := by
  cases s with
  | mk status cursor queueLength presented outcomes deadlineReached timedOutCurrent endReason =>
    cases status <;> rfl

def initial : State := {
  status := .active
  cursor := 0
  queueLength := 2
  presented := false
  outcomes := []
  deadlineReached := false
  timedOutCurrent := false
  endReason := .none
}

def presented := markPresented initial
def presentedAgain := markPresented presented
def completedOne := complete presented 0
def duplicateCompletedOne := complete completedOne 0
def presentedSecond := markPresented completedOne
def completedAll := complete presentedSecond 1
def timeoutBeforeDeadline := finishTimeout initial
def timeoutPresented := finishTimeout { presented with deadlineReached := true }
def restoredActive := restore initial
def restoredPresented := restore presented
def earlyEndedAfterOne := finishEarly completedOne
def restoredEnded := restore completedAll

def statusText : Status → String
  | .active => "active"
  | .paused => "paused"
  | .ended => "ended"

def reasonText : EndReason → String
  | .none => "none"
  | .completed => "completed"
  | .finishedEarly => "finished-early"
  | .testTimeout => "test-timeout"

def listText (values : List Nat) : String :=
  values.foldl (fun acc value =>
    if acc.isEmpty then toString value else acc ++ "," ++ toString value
  ) ""

def render (name : String) (s : State) : String :=
  s!"{name}\t{statusText s.status}\t{s.cursor}\t{s.presented}\t{if s.outcomes.isEmpty then "-" else listText s.outcomes}\t{reasonText s.endReason}\t{s.timedOutCurrent}"

def vectors : List (String × State) := [
  ("initial", initial),
  ("presented", presented),
  ("presented-again", presentedAgain),
  ("completed-one", completedOne),
  ("duplicate-completion", duplicateCompletedOne),
  ("completed-all", completedAll),
  ("timeout-before-deadline", timeoutBeforeDeadline),
  ("timeout-presented", timeoutPresented),
  ("restore-active", restoredActive),
  ("restore-presented", restoredPresented),
  ("finish-early-partial", earlyEndedAfterOne),
  ("restore-ended", restoredEnded)
]

def runVectors : IO Unit := do
  for (name, state) in vectors do
    IO.println (render name state)

end BSMEAssurance.StudySession

def main : IO Unit := BSMEAssurance.StudySession.runVectors

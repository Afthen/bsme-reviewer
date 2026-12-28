--------------------------- MODULE StudySessionLifecycle ---------------------------
EXTENDS Naturals, Integers, Sequences, FiniteSets, TLC

VARIABLES status, cursor, presented, everPresented, outcomes,
          deadlineReached, timedOutActivity, endReason,
          clock, createdAt, updatedAt, pausedAt, endedAt, outcomeTimes

Queue == << "activity-1", "activity-2" >>
QueueLength == Len(Queue)
Activities == {"activity-1", "activity-2"}
Current == IF cursor <= QueueLength THEN Queue[cursor] ELSE "none"

Time == 0..6
NoTime == -1
TimeOrNone == Time \cup {NoTime}
Nondecreasing(seq) ==
  \A index \in 1..(Len(seq) - 1): seq[index] <= seq[index + 1]

vars == << status, cursor, presented, everPresented, outcomes,
           deadlineReached, timedOutActivity, endReason,
           clock, createdAt, updatedAt, pausedAt, endedAt, outcomeTimes >>

Init ==
  /\ status = "active"
  /\ cursor = 1
  /\ presented = FALSE
  /\ everPresented = {}
  /\ outcomes = {}
  /\ deadlineReached = FALSE
  /\ timedOutActivity = "none"
  /\ endReason = "none"
  /\ clock = 0
  /\ createdAt = 0
  /\ updatedAt = 0
  /\ pausedAt = NoTime
  /\ endedAt = NoTime
  /\ outcomeTimes = <<>>

MarkPresented ==
  /\ status = "active"
  /\ cursor <= QueueLength
  /\ presented = FALSE
  /\ clock < 6
  /\ presented' = TRUE
  /\ everPresented' = everPresented \cup {Current}
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ UNCHANGED << status, cursor, outcomes, deadlineReached,
                  timedOutActivity, endReason, createdAt, pausedAt,
                  endedAt, outcomeTimes >>

MarkPresentedAgain ==
  /\ status = "active"
  /\ presented = TRUE
  /\ UNCHANGED vars

Complete ==
  /\ status = "active"
  /\ cursor <= QueueLength
  /\ presented = TRUE
  /\ Current \notin outcomes
  /\ clock < 6
  /\ outcomes' = outcomes \cup {Current}
  /\ outcomeTimes' = Append(outcomeTimes, clock + 1)
  /\ cursor' = cursor + 1
  /\ presented' = FALSE
  /\ status' = IF cursor = QueueLength THEN "ended" ELSE status
  /\ endReason' = IF cursor = QueueLength THEN "completed" ELSE endReason
  /\ timedOutActivity' = "none"
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ endedAt' = IF cursor = QueueLength THEN clock + 1 ELSE NoTime
  /\ UNCHANGED << everPresented, deadlineReached, createdAt, pausedAt >>

DuplicateComplete ==
  /\ outcomes # {}
  /\ UNCHANGED vars

Pause ==
  /\ status = "active"
  /\ clock < 6
  /\ status' = "paused"
  /\ pausedAt' = clock + 1
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached, timedOutActivity, endReason,
                  createdAt, endedAt, outcomeTimes >>

Resume ==
  /\ status = "paused"
  /\ clock < 6
  /\ status' = "active"
  /\ pausedAt' = NoTime
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached, timedOutActivity, endReason,
                  createdAt, endedAt, outcomeTimes >>

ReachDeadline ==
  /\ status # "ended"
  /\ deadlineReached = FALSE
  /\ clock < 6
  /\ deadlineReached' = TRUE
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ UNCHANGED << status, cursor, presented, everPresented, outcomes,
                  timedOutActivity, endReason, createdAt, pausedAt,
                  endedAt, outcomeTimes >>

FinishEarly ==
  /\ status \in {"active", "paused"}
  /\ clock < 6
  /\ status' = "ended"
  /\ endReason' = "finished-early"
  /\ timedOutActivity' = "none"
  /\ endedAt' = clock + 1
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached, createdAt, pausedAt, outcomeTimes >>

Timeout ==
  /\ status \in {"active", "paused"}
  /\ deadlineReached = TRUE
  /\ clock < 6
  /\ status' = "ended"
  /\ endReason' = "test-timeout"
  /\ timedOutActivity' = IF presented THEN Current ELSE "none"
  /\ endedAt' = clock + 1
  /\ clock' = clock + 1
  /\ updatedAt' = clock + 1
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached, createdAt, pausedAt, outcomeTimes >>

Restore ==
  IF status = "ended"
  THEN UNCHANGED vars
  ELSE
    /\ clock < 6
    /\ status' = "paused"
    /\ pausedAt' = IF pausedAt = NoTime THEN clock + 1 ELSE pausedAt
    /\ clock' = clock + 1
    /\ updatedAt' = clock + 1
    /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                    deadlineReached, timedOutActivity, endReason,
                    createdAt, endedAt, outcomeTimes >>

TimeHorizonStutter ==
  /\ clock = 6
  /\ UNCHANGED vars

Next ==
  MarkPresented
  \/ MarkPresentedAgain
  \/ Complete
  \/ DuplicateComplete
  \/ Pause
  \/ Resume
  \/ ReachDeadline
  \/ FinishEarly
  \/ Timeout
  \/ Restore
  \/ TimeHorizonStutter

Spec == Init /\ [][Next]_vars

TypeOK ==
  /\ status \in {"active", "paused", "ended"}
  /\ cursor \in 1..(QueueLength + 1)
  /\ presented \in BOOLEAN
  /\ everPresented \subseteq Activities
  /\ outcomes \subseteq Activities
  /\ deadlineReached \in BOOLEAN
  /\ timedOutActivity \in Activities \cup {"none"}
  /\ endReason \in {"none", "completed", "finished-early", "test-timeout"}
  /\ clock \in Time
  /\ createdAt \in Time
  /\ updatedAt \in Time
  /\ pausedAt \in TimeOrNone
  /\ endedAt \in TimeOrNone
  /\ outcomeTimes \in Seq(Time)

OutcomePrefix ==
  outcomes = {Queue[index] : index \in 1..(cursor - 1)}

OutcomeWasPresented ==
  outcomes \subseteq everPresented

TerminalReasonCoherent ==
  (status = "ended") <=> (endReason # "none")

CompletedAtQueueEnd ==
  endReason = "completed" => cursor = QueueLength + 1

TimeoutAtDeadline ==
  endReason = "test-timeout" => deadlineReached = TRUE

TimeoutLeavesCurrentUncompleted ==
  endReason = "test-timeout" => Current \notin outcomes

TimeoutTargetMatchesExposure ==
  endReason = "test-timeout" =>
    timedOutActivity = (IF presented THEN Current ELSE "none")

EarlyEndHasNoTimeoutTarget ==
  endReason = "finished-early" => timedOutActivity = "none"

OutcomeCountMatchesCursor ==
  Cardinality(outcomes) = cursor - 1

TimestampBounds ==
  /\ createdAt <= updatedAt
  /\ updatedAt <= clock
  /\ (pausedAt # NoTime => pausedAt <= updatedAt)
  /\ (endedAt # NoTime => endedAt = updatedAt)

PausedTimestampCoherent ==
  /\ (status = "active" => pausedAt = NoTime)
  /\ (status = "paused" /\ pausedAt # NoTime => pausedAt <= updatedAt)
  /\ (status = "ended" /\ pausedAt # NoTime => pausedAt <= endedAt)

EndedTimestampCoherent ==
  /\ (status = "ended" => endedAt \in Time)
  /\ (status # "ended" => endedAt = NoTime)

OutcomeTimestampShape ==
  /\ Len(outcomeTimes) = Cardinality(outcomes)
  /\ Nondecreasing(outcomeTimes)
  /\ \A index \in 1..Len(outcomeTimes): outcomeTimes[index] <= updatedAt
  /\ (endedAt # NoTime =>
        \A index \in 1..Len(outcomeTimes): outcomeTimes[index] <= endedAt)

=============================================================================

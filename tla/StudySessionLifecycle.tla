--------------------------- MODULE StudySessionLifecycle ---------------------------
EXTENDS Naturals, Sequences, FiniteSets, TLC

Queue == << "activity-1", "activity-2" >>
QueueLength == Len(Queue)
Activities == {"activity-1", "activity-2"}
Current == IF cursor <= QueueLength THEN Queue[cursor] ELSE "none"

VARIABLES status, cursor, presented, everPresented, outcomes,
          deadlineReached, timedOutActivity, endReason

vars == << status, cursor, presented, everPresented, outcomes,
           deadlineReached, timedOutActivity, endReason >>

Init ==
  /\ status = "active"
  /\ cursor = 1
  /\ presented = FALSE
  /\ everPresented = {}
  /\ outcomes = {}
  /\ deadlineReached = FALSE
  /\ timedOutActivity = "none"
  /\ endReason = "none"

MarkPresented ==
  /\ status = "active"
  /\ cursor <= QueueLength
  /\ presented = FALSE
  /\ presented' = TRUE
  /\ everPresented' = everPresented \cup {Current}
  /\ UNCHANGED << status, cursor, outcomes, deadlineReached,
                  timedOutActivity, endReason >>

MarkPresentedAgain ==
  /\ status = "active"
  /\ presented = TRUE
  /\ UNCHANGED vars

Complete ==
  /\ status = "active"
  /\ cursor <= QueueLength
  /\ presented = TRUE
  /\ outcomes' = outcomes \cup {Current}
  /\ cursor' = cursor + 1
  /\ presented' = FALSE
  /\ status' = IF cursor + 1 > QueueLength THEN "ended" ELSE status
  /\ endReason' = IF cursor + 1 > QueueLength THEN "completed" ELSE endReason
  /\ UNCHANGED << everPresented, deadlineReached, timedOutActivity >>

DuplicateComplete ==
  /\ outcomes # {}
  /\ UNCHANGED vars

Pause ==
  /\ status = "active"
  /\ status' = "paused"
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached, timedOutActivity, endReason >>

Resume ==
  /\ status = "paused"
  /\ status' = "active"
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached, timedOutActivity, endReason >>

ReachDeadline ==
  /\ deadlineReached = FALSE
  /\ deadlineReached' = TRUE
  /\ UNCHANGED << status, cursor, presented, everPresented, outcomes,
                  timedOutActivity, endReason >>

FinishEarly ==
  /\ status \in {"active", "paused"}
  /\ status' = "ended"
  /\ endReason' = "finished-early"
  /\ timedOutActivity' = "none"
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached >>

Timeout ==
  /\ status \in {"active", "paused"}
  /\ deadlineReached = TRUE
  /\ status' = "ended"
  /\ endReason' = "test-timeout"
  /\ timedOutActivity' = IF presented THEN Current ELSE "none"
  /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                  deadlineReached >>

Restore ==
  IF status = "ended"
  THEN UNCHANGED vars
  ELSE
    /\ status' = "paused"
    /\ UNCHANGED << cursor, presented, everPresented, outcomes,
                    deadlineReached, timedOutActivity, endReason >>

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

OutcomePrefix ==
  outcomes = {Queue[i] : i \in 1..(cursor - 1)}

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

=============================================================================

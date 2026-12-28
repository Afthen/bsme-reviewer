import Lean

open Lean

namespace BsmeReviewer.AgentEventAudit

def isAsciiLower (character : Char) : Bool :=
  decide ('a'.toNat ≤ character.toNat ∧ character.toNat ≤ 'z'.toNat)

def isAsciiDigit (character : Char) : Bool :=
  decide ('0'.toNat ≤ character.toNat ∧ character.toNat ≤ '9'.toNat)

def isValidMarkerKind (kind : String) : Bool :=
  let characters := kind.toList
  !characters.isEmpty && characters.all (fun character =>
    isAsciiLower character || isAsciiDigit character || character == '-')

def isTypedAssistantMarkerLine (line : String) : Bool :=
  let markerPrefix := "<!-- authored-by:assistant | "
  let suffix := " -->"
  let characters := line.toList
  let prefixCharacters := markerPrefix.toList
  let suffixCharacters := suffix.toList
  let prefixLength := prefixCharacters.length
  let suffixLength := suffixCharacters.length
  if characters.take prefixLength == prefixCharacters &&
      characters.drop (characters.length - suffixLength) == suffixCharacters &&
      decide (prefixLength + suffixLength ≤ characters.length) then
    let kindCharacters := (characters.drop prefixLength).take
      (characters.length - prefixLength - suffixLength)
    isValidMarkerKind (String.ofList kindCharacters)
  else
    false

def isAssistantAuthoredMarkerLine (line : String) : Bool :=
  line == "<!-- authored-by:assistant -->" || isTypedAssistantMarkerLine line

def stripTrailingCarriageReturn (line : String) : String :=
  let characters := line.toList
  if line.endsWith "\r" then
    String.ofList (characters.take (characters.length - 1))
  else
    line

def isAssistantAuthoredBody (body : String) : Bool :=
  let firstLine := (body.splitOn "\n").headD ""
  isAssistantAuthoredMarkerLine (stripTrailingCarriageReturn firstLine)

theorem generic_marker_is_detected :
    isAssistantAuthoredBody "<!-- authored-by:assistant -->\nrecord" = true := by native_decide

theorem task_record_marker_is_detected :
    isAssistantAuthoredBody "<!-- authored-by:assistant | task-record -->\nrecord" = true := by native_decide

theorem canonical_status_marker_is_detected :
    isAssistantAuthoredBody "<!-- authored-by:assistant | canonical-status -->\nrecord" = true := by native_decide

theorem valid_custom_kind_is_detected :
    isAssistantAuthoredBody "<!-- authored-by:assistant | custom-2 -->\nrecord" = true := by native_decide

theorem malformed_kind_is_rejected :
    isAssistantAuthoredBody "<!-- authored-by:assistant | task_record -->\nrecord" = false := by native_decide

theorem non_leading_marker_is_rejected :
    isAssistantAuthoredBody "context\n<!-- authored-by:assistant | task-record -->\nrecord" = false := by native_decide

theorem crlf_marker_is_detected :
    isAssistantAuthoredBody "<!-- authored-by:assistant | task-record -->\r\nrecord" = true := by native_decide

def conformanceBodies : List String := [
  "<!-- authored-by:assistant -->\nrecord",
  "<!-- authored-by:assistant | task-record -->\nrecord",
  "<!-- authored-by:assistant | pr-description -->\nrecord",
  "<!-- authored-by:assistant | canonical-status -->\nrecord",
  "<!-- authored-by:assistant | correspondence -->\nrecord",
  "<!-- authored-by:assistant | canonical-reply -->\nrecord",
  "<!-- authored-by:assistant | custom-2 -->\nrecord",
  "<!-- authored-by:assistant | -->\nrecord",
  "<!-- authored-by:assistant | Uppercase -->\nrecord",
  "<!-- authored-by:assistant | task_record -->\nrecord",
  "<!-- authored-by:user -->\nrecord",
  "context\n<!-- authored-by:assistant | task-record -->\nrecord",
  "<!-- authored-by:assistant | task-record -->\r\nrecord",
  ""
]

def conformanceResults : List Bool := conformanceBodies.map isAssistantAuthoredBody

end BsmeReviewer.AgentEventAudit

def main : IO Unit := do
  let results := BsmeReviewer.AgentEventAudit.conformanceResults
  let payload := Json.arr (results.toArray.map Json.bool)
  IO.println s!"AGENT_EVENT_AUDIT_CONFORMANCE_JSON={payload.compress}"

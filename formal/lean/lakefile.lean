import Lake
open Lake DSL

package bsmeAssurance where

@[default_target]
lean_exe studySessionVectors where
  root := `StudySession

@[default_target]
lean_exe agentEventAuditVectors where
  root := `AgentEventAudit

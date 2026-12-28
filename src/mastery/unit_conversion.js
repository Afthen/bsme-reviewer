/**
 * Independent unit-conversion mastery API.
 *
 * Unit conversion is tracked by physical dimension and quantity kind. It does
 * not share formula mastery evidence or MCQ question records.
 */
import { appendUnitConversionMasteryAttempt, flattenUnitConversionReplicas, readUnitConversionReplicaSnapshot, getUnitConversionReplicaStorageIssue, writeUnitConversionMasteryStore } from "./storage.js";
let unitConversionStorageIssue = null;
export function loadUnitConversionMastery() {
    const snapshot = readUnitConversionReplicaSnapshot();
    unitConversionStorageIssue = snapshot.status === "invalid" ? snapshot.reason : null;
    if (snapshot.status === "invalid")
        return {};
    const mastery = flattenUnitConversionReplicas(snapshot.replicas);
    writeUnitConversionMasteryStore(mastery);
    return mastery;
}
export function getUnitConversionMasteryStorageIssue() {
    unitConversionStorageIssue = getUnitConversionReplicaStorageIssue();
    return unitConversionStorageIssue;
}
export function recordUnitConversionAttempt(skillId, success, { eventId } = {}) {
    if (getUnitConversionMasteryStorageIssue())
        return false;
    return appendUnitConversionMasteryAttempt(skillId, Boolean(success), eventId);
}
export function getUnitConversionMastery(skillId) {
    const mastery = loadUnitConversionMastery();
    return mastery[skillId] || {
        attempts: 0,
        successes: 0,
        failures: 0,
        mastery: 0.5,
        lastAttemptAt: 0
    };
}
export function getUnitConversionMasteryStore() {
    return loadUnitConversionMastery();
}
export function getUnitConversionMasteryReplicas() {
    const snapshot = readUnitConversionReplicaSnapshot();
    return snapshot.status === "invalid" ? {} : snapshot.replicas;
}

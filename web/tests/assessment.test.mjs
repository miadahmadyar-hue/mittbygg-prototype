import test from "node:test";
import assert from "node:assert/strict";
import { englishDecision, englishFinding } from "../src/lib/data/assessment.ts";

test("unknown decisions do not imply exemption", () => {
  assert.equal(englishDecision("Ny regel", true), "Professional review needed");
  assert.equal(englishDecision("Ny regel", false), "Further checks needed");
  assert.equal(englishDecision("Søknadspliktig oppdeling", true), "Subdivision requires a permit");
});
test("translated checks retain severity and uncertainty", () => {
  assert.match(englishFinding("Radonnivå må følges opp"), /radon/);
  assert.match(englishFinding("Ikke oppfylt: bygget har én etasje"), /^Not met:/);
  assert.match(
    englishFinding("Uavklart: bygget plasseres ikke over vann- eller avløpsledninger"),
    /^Unconfirmed:/,
  );
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { questionGroups, formatAnswer, activeFields, applyIntakeUpdates, missingFields, validIntakeValue } from "../src/lib/ai/intake.ts";

const number = { key: "area", type: "number", nullable: false, choices: [], min: 0, max: null, exclusiveMin: true, minLength: 1, maxLength: 2000 };
const bool = { ...number, key: "sleeping", type: "boolean" };
test("unanswered required booleans are not silently treated as no", () => {
  assert.equal(missingFields([bool], {}).length, 1);
  assert.equal(missingFields([bool], { sleeping: false }).length, 0);
  assert.equal(missingFields([{ ...bool, nullable: true }], {}).length, 0);
});
test("unknown corrections clear facts without creating a valid required answer", () => {
  const answers = applyIntakeUpdates([number], { area: 20 }, [{ key: "area", value: null, evidence: "I do not know" }]);
  assert.equal(answers.area, null);
  assert.equal(missingFields([number], answers).length, 1);
});
test("AI cannot write manual confirmations, foreign keys or invalid numbers", () => {
  const fields = [number, { ...bool, key: "godkjent_bruk_bekreftet", manual: true }];
  const updates = [{ key: "area", value: -4, evidence: "4" }, { key: "godkjent_bruk_bekreftet", value: true, evidence: "yes" }, { key: "approved", value: true, evidence: "yes" }];
  assert.deepEqual(applyIntakeUpdates(fields, {}, updates), {});
  assert.equal(validIntakeValue(number, Infinity), false);
  assert.equal(validIntakeValue({ ...number, type: "integer" }, 1.5), false);
});
test("conditional fields appear only for the applicable project branch", () => {
  const field = { ...number, when: { key: "type", values: ["terrasse"] } };
  assert.equal(activeFields([field], { type: "farge" }).length, 0);
  assert.equal(missingFields([field], { type: "terrasse" }).length, 1);
});
test("a change of approved use invalidates the drawing confirmation", () => {
  const field = { ...number, key: "room", type: "string", choices: [{ value: "bod" }, { value: "usikker" }] };
  assert.equal(applyIntakeUpdates([field], { room: "bod", godkjent_bruk_bekreftet: true }, [{ key: "room", value: "usikker", evidence: "unknown" }]).godkjent_bruk_bekreftet, false);
});

test("grouping prioritises overnight use and preserves all garage and extension fields", () => {
  const fields = ["type", "areal", "avstand", "overnatting", "kjeller", "plan_ok"].map(key => ({key}));
  const [first, second] = questionGroups("anneks",fields,{});
  assert.equal(first[0].key, "overnatting");
  for (const slug of ["anneks","garasje","tilbygg"]) {
    const groups = questionGroups(slug,fields,{});
    assert.equal(groups.length,2);
    assert.deepEqual(groups.flat().map(f=>f.key).sort(), fields.map(f=>f.key).sort());
  }
  assert.equal(first.length + second.length, fields.length);
});

test("result summaries distinguish no, zero and unconfirmed information", () => {
  const field = {choices:[],unit:"m"};
  assert.equal(formatAnswer(field, false, "en"),"No");
  assert.equal(formatAnswer(field, 0, "en"),"0 m");
  assert.equal(formatAnswer(field, null, "no"),"Ikke oppgitt");
  assert.equal(formatAnswer({choices:[{value:"ja",label:["Ja","Yes"]}]}, "ja", "en"),"Yes");
});

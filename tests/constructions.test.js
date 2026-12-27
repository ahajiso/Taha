import test from "node:test";
import assert from "node:assert/strict";
import { OBJECTS, COLORS, STEPS_PER_OBJECT, dayBoxes, bricksWon, dayBefore } from "../src/constructions.js";
import { emptyProgress, validateProgress } from "../src/progress.js";

test("every object can really be built, layer by layer, with bricks of one to four studs", () => {
  for (const { id, rows, cols, pieces } of Object.values(OBJECTS)) {
    const copy = rows.map(() => Array(cols).fill("."));
    let layer = rows.length - 1;
    for (const p of pieces) {
      assert.ok(p.w >= 1 && p.w <= 4 && COLORS[p.c], id);
      assert.ok(p.y <= layer, `${id} : l'ordre va de bas en haut`);
      layer = p.y;
      if (p.y < rows.length - 1)
        assert.ok(copy[p.y + 1].slice(p.x, p.x + p.w).some((c) => c !== "."), `${id} : la brique ${p.x},${p.y} ne tient sur rien`);
      for (let x = p.x; x < p.x + p.w; x++) copy[p.y][x] = p.c;
    }
    assert.deepEqual(copy.map((r) => r.join("")), rows, id);
    assert.ok(pieces.length >= 2 * STEPS_PER_OBJECT && pieces.length <= 36, `${id} : ${pieces.length} briques`);
  }
});
test("each challenge gives bricks, and twelve challenges fill a box", () => {
  for (const day of ["2026-12-27", "2026-12-28", "2027-01-05"]) {
    const [first, second] = dayBoxes(day, 24);
    assert.notEqual(first.object, second.object);
    for (let step = 0; step < 24; step++) assert.ok(bricksWon(day, step).length >= 2);
    assert.deepEqual(Array.from({ length: 12 }, (_, i) => bricksWon(day, i)).flat(), first.object.pieces);
    assert.deepEqual(Array.from({ length: 12 }, (_, i) => bricksWon(day, i + 12)).flat(), second.object.pieces);
  }
  assert.deepEqual(bricksWon("2026-12-27", 24), []);
  const [box, next] = dayBoxes("2026-12-27", 11);
  assert.ok(!box.ready && box.missing === 1 && next.bricks.length === 0);
  const full = dayBoxes("2026-12-27", 12, [{ day: "2026-12-27", object: box.object.id }]);
  assert.ok(full[0].ready && full[0].built && !full[1].ready);
  assert.equal(dayBefore("2027-01-01"), "2026-12-31");
});
test("finished objects are kept in the carnet and checked", () => {
  const constructions = [{ day: "2026-12-27", object: "fusee" }, { day: "2026-12-27", object: "robot" }];
  assert.deepEqual(validateProgress({ ...emptyProgress(), constructions }).constructions, constructions);
  assert.equal("constructions" in validateProgress(emptyProgress()), false);
  for (const bad of [{}, [null], [{ day: "hier", object: "fusee" }], [{ day: "2026-12-27", object: "toString" }], [constructions[0], constructions[0]]])
    assert.throws(() => validateProgress({ ...emptyProgress(), constructions: bad }), /sauvegarde/);
});

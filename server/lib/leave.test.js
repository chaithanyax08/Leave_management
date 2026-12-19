import test from "node:test";
import assert from "node:assert/strict";
import { countBusinessDays } from "./leave.js";

test("counts weekdays inclusively and excludes weekends", () => {
  assert.equal(countBusinessDays("2025-01-03", "2025-01-06"), 2);
  assert.equal(countBusinessDays("2025-01-04", "2025-01-05"), 0);
  assert.equal(countBusinessDays("2025-01-06", "2025-01-06"), 1);
});

test("can stop counting once a request limit is exceeded", () => {
  assert.equal(countBusinessDays("2025-01-01", "9999-12-31", 91), 91);
});

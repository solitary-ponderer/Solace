const assert = require("node:assert/strict");
const test = require("node:test");
const { getMoodCycleDate, isValidIanaTimezone } = require("../server/utils/mood-cycle");

test("mood cycle changes at 6 AM in the requested local timezone", () => {
    assert.equal(getMoodCycleDate("Asia/Kolkata", new Date("2026-12-18T00:29:00Z")), "2026-12-17");
    assert.equal(getMoodCycleDate("Asia/Kolkata", new Date("2026-12-18T00:30:00Z")), "2026-12-18");
    assert.equal(getMoodCycleDate("America/Los_Angeles", new Date("2026-12-18T13:59:00Z")), "2026-12-17");
    assert.equal(getMoodCycleDate("America/Los_Angeles", new Date("2026-12-18T14:00:00Z")), "2026-12-18");
});

test("mood cycle handles local midnight, calendar rollover, and daylight-saving offsets", () => {
    assert.equal(getMoodCycleDate("Asia/Kolkata", new Date("2025-12-31T18:45:00Z")), "2025-12-31");
    assert.equal(getMoodCycleDate("America/Los_Angeles", new Date("2026-03-08T12:59:00Z")), "2026-03-07");
    assert.equal(getMoodCycleDate("America/Los_Angeles", new Date("2026-03-08T13:00:00Z")), "2026-03-08");
    assert.equal(getMoodCycleDate("America/Los_Angeles", new Date("2026-11-01T14:00:00Z")), "2026-11-01");
});

test("invalid timezone values are rejected", () => {
    assert.equal(isValidIanaTimezone("America/New_York"), true);
    assert.equal(isValidIanaTimezone("Not/A_Zone"), false);
    assert.equal(isValidIanaTimezone(""), false);
    assert.throws(() => getMoodCycleDate("Not/A_Zone"), /IANA timezone/);
});

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

const source = fs.readFileSync(require.resolve("../public/scripts/dashboard-mood.js"), "utf8");

function makeButton(mood) {
    const listeners = {};
    const classes = new Set();
    return {
        dataset: { mood },
        disabled: false,
        classList: { toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); } },
        addEventListener(name, callback) { listeners[name] = callback; },
        setAttribute(name, value) { this[name] = value; },
        click() { return listeners.click?.(); },
        hasClass(name) { return classes.has(name); }
    };
}

function makeHarness({ savedMood = null, failLoad = false, failSave = false } = {}) {
    const moodOptions = ["Really low", "A bit down", "Okay", "Pretty good", "Great"].map(makeButton);
    const listeners = {};
    const elements = {
        "daily-mood-card": { hidden: true },
        "mood-question": { textContent: "" },
        "mood-description": { textContent: "" },
        "mood-feedback": { textContent: "" },
        "skip-mood-checkin": { hidden: false, addEventListener(name, callback) { listeners[`skip:${name}`] = callback; } }
    };
    const requests = [];
    let nextPreviousMood = savedMood;
    const document = {
        addEventListener(name, callback) { listeners[name] = callback; },
        getElementById(id) { return elements[id] || null; },
        querySelectorAll(selector) { return selector === ".mood-option[data-mood]" ? moodOptions : []; }
    };
    const context = vm.createContext({
        document,
        Intl,
        Math: Object.assign(Object.create(Math), { random: () => 0 }),
        console: { error() {} },
        fetch: async (url, options = {}) => {
            requests.push({ url, options });
            if (options.method === "PUT") {
                if (failSave) return { status: 503, ok: false, async json() { return { error: "Mock save failure." }; } };
                const body = JSON.parse(options.body);
                const result = { mood: body.mood, previousMood: nextPreviousMood, moodDate: "2026-12-18", timezone: body.timezone };
                nextPreviousMood = body.mood;
                return { status: 200, ok: true, async json() { return result; } };
            }
            return {
                status: failLoad ? 503 : 200,
                ok: !failLoad,
                async json() {
                    return failLoad
                        ? { error: "Mock load failure." }
                        : { mood: savedMood, moodDate: "2026-12-18", timezone: "Asia/Kolkata" };
                }
            };
        }
    });
    vm.runInContext(source, context, { filename: "dashboard-mood.js" });
    context.initialiseDailyMoodCheckin();

    return {
        context,
        elements,
        moodOptions,
        requests,
        async authenticate() {
            return listeners["solace:auth-changed"]({ detail: { session: { access_token: "mock-token", user: { id: "user-1" } } } });
        },
        skip() { listeners["skip:click"](); }
    };
}

test("daily mood screen loads for an authenticated user and restores a saved cycle selection", async () => {
    const harness = makeHarness({ savedMood: "Okay" });
    await harness.authenticate();

    assert.equal(harness.elements["daily-mood-card"].hidden, false);
    assert.equal(harness.elements["mood-question"].textContent, "Still feeling the same, or different?");
    assert.equal(harness.moodOptions[2]["aria-pressed"], "true");
    const timezone = new URL(harness.requests[0].url, "http://localhost").searchParams.get("timezone");
    assert.equal(timezone, harness.context.getBrowserIanaTimezone());
    assert.equal(harness.requests[0].options.headers.Authorization, "Bearer mock-token");
    assert.doesNotMatch(source, /\.from\(["']daily_moods["']\)/);
});

test("first, unchanged, and changed selections save and show predefined acknowledgements", async () => {
    const harness = makeHarness();
    await harness.authenticate();
    await harness.moodOptions[0].click();
    assert.match(harness.elements["mood-feedback"].textContent, /Thank you for telling me/);
    assert.equal(harness.elements["mood-question"].textContent, "Still feeling the same, or different?");

    await harness.moodOptions[0].click();
    assert.match(harness.elements["mood-feedback"].textContent, /checking in again/);
    await harness.moodOptions[2].click();
    assert.match(harness.elements["mood-feedback"].textContent, /sharing the change/);

    const saves = harness.requests.filter(request => request.options.method === "PUT");
    assert.equal(saves.length, 3);
    assert.equal(JSON.parse(saves[0].options.body).mood, "Really low");
    assert.equal(JSON.parse(saves[0].options.body).timezone, harness.context.getBrowserIanaTimezone());
});

test("skip dismisses this view without submitting a mood", async () => {
    const harness = makeHarness();
    await harness.authenticate();
    harness.skip();
    assert.equal(harness.elements["daily-mood-card"].hidden, true);
    assert.equal(harness.requests.filter(request => request.options.method === "PUT").length, 0);
    await harness.authenticate();
    assert.equal(harness.elements["daily-mood-card"].hidden, true);
});

test("acknowledgement selection is random within predefined mood messages", () => {
    const harness = makeHarness();
    const first = harness.context.selectDailyMoodAcknowledgement("Really low", "first", () => 0);
    const alternate = harness.context.selectDailyMoodAcknowledgement("Really low", "first", () => 0.99);
    assert.notEqual(alternate, first);
});

test("load and save failures remain visible and do not report a saved mood", async () => {
    const loadFailure = makeHarness({ failLoad: true });
    await loadFailure.authenticate();
    assert.equal(loadFailure.elements["daily-mood-card"].hidden, false);
    assert.match(loadFailure.elements["mood-feedback"].textContent, /could not be loaded/);
    assert.equal(loadFailure.moodOptions[0].disabled, true);

    const saveFailure = makeHarness({ failSave: true });
    await saveFailure.authenticate();
    await saveFailure.moodOptions[1].click();
    assert.match(saveFailure.elements["mood-feedback"].textContent, /Mock save failure/);
    assert.equal(saveFailure.moodOptions[1].disabled, false);
    assert.equal(saveFailure.moodOptions[1]["aria-pressed"], "false");
});

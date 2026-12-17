const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../public/scripts/profile.js"), "utf8");

function makeAvatarOption(id) {
    const attributes = {};
    return {
        dataset: { avatarId: id },
        classList: { toggle(name, enabled) { this[name] = enabled; } },
        setAttribute(name, value) { attributes[name] = value; },
        getAttribute(name) { return attributes[name]; },
        addEventListener(name, callback) { this[`on${name}`] = callback; },
        querySelector() { return null; },
        click() { this.onclick?.(); },
        attributes
    };
}

function makeHarness(savedProfile) {
    const options = ["avatar_01", "avatar_02", "avatar_03", "avatar_04", "avatar_05"].map(makeAvatarOption);
    let profile = savedProfile ? { ...savedProfile } : {
        id: "user-1",
        display_name: "Alex",
        date_of_birth: "2000-01-01",
        conversational_style: ["Calm"],
        interests: ["Music"],
        support_preferences: ["Just listen"],
        avoid_preferences: ["Unsolicited advice"],
        avatar_id: "avatar_01"
    };
    let currentUserId = "user-1";
    let lastUpdate = null;
    const document = {
        addEventListener() {},
        getElementById() { return null; },
        querySelectorAll(selector) {
            if (selector === "[data-avatar-id]") return options;
            return [];
        },
        querySelector(selector) {
            if (selector !== "[data-avatar-id][aria-pressed='true']") return null;
            return options.find(option => option.attributes["aria-pressed"] === "true") || null;
        }
    };
    const client = {
        auth: { async getUser() { return { data: { user: { id: currentUserId } }, error: null }; } },
        from() {
            let operation = "select";
            let selectedFields = "*";
            return {
                select(fields) { operation = "select"; selectedFields = fields; return this; },
                update(values) { operation = "update"; lastUpdate = values; profile = { ...profile, ...values }; return this; },
                eq(field, value) { assert.equal(field, "id"); assert.equal(value, currentUserId); return this; },
                async single() {
                    assert.equal(operation, "select");
                    if (selectedFields === "*") return { data: { ...profile }, error: null };
                    return { data: { ...profile }, error: null };
                },
                async maybeSingle() { return { data: { ...profile }, error: null }; }
            };
        }
    };
    const context = {
        document,
        console: { ...console, error() {} },
        Date,
        Set,
        Array,
        Object,
        String,
        RegExp,
        initializeSupabase: async () => client
    };
    vm.createContext(context);
    vm.runInContext(source, context);
    return {
        context,
        options,
        get profile() { return profile; },
        get lastUpdate() { return lastUpdate; },
        set currentUserId(value) { currentUserId = value; }
    };
}

test("loads saved avatar and restores its selection after page reload", async () => {
    const firstPage = makeHarness();
    const profile = await firstPage.context.loadUserProfile();
    assert.equal(profile.avatar_id, "avatar_01");
    firstPage.context.populateProfileForm(profile);
    assert.equal(firstPage.context.getSelectedAvatarId(), "avatar_01");

    firstPage.context.initialiseProfileSelectionControls();
    firstPage.options[3].click();
    assert.equal(firstPage.context.getSelectedAvatarId(), "avatar_04");
    await firstPage.context.updateUserProfile({
        display_name: "Alex", date_of_birth: "2000-01-01", conversational_style: ["Calm"],
        interests: ["Music"], support_preferences: ["Just listen"],
        avoid_preferences: ["Unsolicited advice"], avatar_id: "avatar_04"
    });
    assert.equal(firstPage.lastUpdate.avatar_id, "avatar_04");

    const refreshedPage = makeHarness(firstPage.profile);
    await refreshedPage.context.loadUserProfile();
    refreshedPage.context.populateProfileForm(firstPage.profile);
    assert.equal(refreshedPage.context.getSelectedAvatarId(), "avatar_04");
});

test("rejects avatar IDs outside the fixed five", () => {
    const { context } = makeHarness();
    assert.throws(() => context.validateProfileUpdates({ avatar_id: "avatar_06" }), /approved SOLACE avatar/);
    assert.throws(() => context.validateProfileUpdates({ avatar_id: "https://example.com/avatar.png" }), /approved SOLACE avatar/);
});

test("prevents updates when the authenticated user does not own the loaded profile", async () => {
    const harness = makeHarness();
    await harness.context.loadUserProfile();
    harness.currentUserId = "user-2";
    await assert.rejects(harness.context.updateUserProfile({
        display_name: "Alex", date_of_birth: "2000-01-01", conversational_style: ["Calm"],
        interests: ["Music"], support_preferences: ["Just listen"],
        avoid_preferences: ["Unsolicited advice"], avatar_id: "avatar_02"
    }), /no longer matches/);
});

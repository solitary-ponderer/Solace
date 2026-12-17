const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

function loadChatController() {
    const source = fs.readFileSync(require.resolve("../public/scripts/chat.js"), "utf8");
    const listeners = new Map();
    const notice = { hidden: true };
    const elements = new Map([["conversation-limit-notice", notice]]);
    const document = {
        addEventListener: (name, callback) => listeners.set(name, callback),
        getElementById: id => elements.get(id) || null
    };
    const context = vm.createContext({ document, window: { innerWidth: 1200 } });
    vm.runInContext(source, context, { filename: "chat.js" });
    return { context, notice, listeners };
}

test("frontend shows the floating notice only for the conversation limit API code", () => {
    const { context, notice } = loadChatController();

    assert.equal(context.showConversationLimitNoticeForError({
        chatResponse: { code: "CONVERSATION_LIMIT_EXCEEDED" }
    }), true);
    assert.equal(notice.hidden, false);

    notice.hidden = true;
    assert.equal(context.showConversationLimitNoticeForError({
        chatResponse: { code: "OTHER_ERROR" }
    }), false);
    assert.equal(notice.hidden, true);
});

test("frontend plan display and notification are connected to chat initialization", () => {
    const source = fs.readFileSync(require.resolve("../public/scripts/chat.js"), "utf8");
    assert.match(source, /result\.plan\?\.label/);
    assert.match(source, /initialiseConversationLimitNotice\(\)/);
    assert.match(source, /showConversationLimitNoticeForError\(error\)/);
});

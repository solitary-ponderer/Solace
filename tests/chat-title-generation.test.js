const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const test = require("node:test");

const CONVERSATION_ID = "11111111-1111-4111-8111-111111111111";

function createHarness({
    titleGenerationFails = false,
    deferTitleGeneration = false,
    generatedReactions = [],
    reactionPersistenceFails = false,
    structuredGenerationFails = false,
    profilePlan = "free",
    existingConversationCount = 0
} = {}) {
    const state = {
        conversation: null,
        messages: [],
        supportCalls: 0,
        titleCalls: 0,
        titleUpdates: 0,
        titlePrompt: "",
        titleAtCreation: null,
        revision: 0,
        pendingTitleResolvers: [],
        generationRequests: [],
        reactionPersistenceFails,
        structuredGenerationFails,
        replyFallbackCalls: 0,
        profilePlan,
        conversationCount: existingConversationCount
    };

    class Query {
        constructor(table) {
            this.table = table;
            this.operation = "select";
            this.payload = null;
            this.filters = {};
            this.singleResult = false;
            this.messageLimit = null;
            this.ascending = true;
        }

        select() { return this; }
        insert(payload) { this.operation = "insert"; this.payload = payload; return this; }
        update(payload) { this.operation = "update"; this.payload = payload; return this; }
        delete() { this.operation = "delete"; return this; }
        eq(key, value) { this.filters[key] = value; return this; }
        order(_column, options = {}) { this.ascending = options.ascending !== false; return this; }
        limit(value) { this.messageLimit = value; return this; }
        single() { this.singleResult = true; return this; }
        maybeSingle() { this.singleResult = true; return this; }

        async execute() {
            if (this.table === "profiles") {
                return { data: {
                    id: "user-1",
                    date_of_birth: "1990-01-01",
                    onboarding_completed: true,
                    plan: state.profilePlan
                }, error: null };
            }

            if (this.table === "conversations") {
                if (this.operation === "insert") {
                    if (state.conversationCount >= 2) {
                        return {
                            data: null,
                            error: { code: "P0001", message: "CONVERSATION_LIMIT_EXCEEDED" }
                        };
                    }
                    state.conversationCount++;
                    state.titleAtCreation = this.payload.title;
                    state.conversation = {
                        id: CONVERSATION_ID,
                        user_id: this.payload.user_id,
                        title: this.payload.title,
                        title_manually_edited: this.payload.title_manually_edited,
                        created_at: "2026-01-01T00:00:00.000Z",
                        updated_at: "2026-01-01T00:00:00.000Z"
                    };
                    return { data: state.conversation, error: null };
                }

                if (this.operation === "select") {
                    if (this.filters.user_id && !this.filters.id) {
                        return {
                            data: state.conversation?.user_id === this.filters.user_id
                                ? [state.conversation]
                                : [],
                            error: null
                        };
                    }
                    return {
                        data: state.conversation &&
                            state.conversation.id === this.filters.id &&
                            state.conversation.user_id === this.filters.user_id
                            ? state.conversation
                            : null,
                        error: null
                    };
                }

                if (this.operation === "update") {
                    if (
                        state.conversation &&
                        state.conversation.id === this.filters.id &&
                        state.conversation.user_id === this.filters.user_id &&
                        (!Object.hasOwn(this.filters, "title") || state.conversation.title === this.filters.title) &&
                        (!Object.hasOwn(this.filters, "title_manually_edited") ||
                            state.conversation.title_manually_edited === this.filters.title_manually_edited) &&
                        (!Object.hasOwn(this.filters, "updated_at") ||
                            state.conversation.updated_at === this.filters.updated_at)
                    ) {
                        if (Object.hasOwn(this.payload, "title")) {
                            state.titleUpdates++;
                        }
                        Object.assign(state.conversation, this.payload);
                        if (Object.hasOwn(this.payload, "title")) {
                            state.conversation.updated_at = `trigger-${++state.revision}`;
                        }
                        return { data: state.conversation, error: null };
                    }
                    return { data: null, error: null };
                }

                if (this.operation === "delete") {
                    if (
                        state.conversation &&
                        state.conversation.id === this.filters.id &&
                        state.conversation.user_id === this.filters.user_id
                    ) {
                        state.conversation = null;
                        state.conversationCount = Math.max(0, state.conversationCount - 1);
                        state.messages = [];
                        return { data: { id: this.filters.id }, error: null };
                    }
                    return { data: null, error: null };
                }
            }

            if (this.table === "messages" && this.operation === "select") {
                if (this.filters.id) {
                    return { data: state.messages.find(message =>
                        message.id === this.filters.id &&
                        (!this.filters.conversation_id || message.conversation_id === this.filters.conversation_id)
                    ) || null, error: null };
                }
                const recent = state.messages.slice(-(this.messageLimit || state.messages.length));
                if (!this.ascending) recent.reverse();
                return { data: recent, error: null };
            }

            if (this.table === "messages" && this.operation === "update") {
                if (state.reactionPersistenceFails && Object.hasOwn(this.payload, "reaction")) {
                    return { data: null, error: new Error("mock reaction write failure") };
                }
                const index = state.messages.findIndex(message =>
                    message.id === this.filters.id &&
                    (!this.filters.conversation_id || message.conversation_id === this.filters.conversation_id)
                );
                if (index < 0) return { data: null, error: null };
                Object.assign(state.messages[index], this.payload);
                return { data: state.messages[index], error: null };
            }

            if (this.table === "messages" && this.operation === "insert") {
                const sequence = String(state.messages.length + 1).padStart(12, "0");
                const saved = {
                    id: `00000000-0000-4000-8000-${sequence}`,
                    reaction: null,
                    user_reaction: null,
                    ...this.payload
                };
                state.messages.push(saved);
                return { data: saved, error: null };
            }

            return { data: null, error: null };
        }

        then(resolve, reject) {
            return this.execute().then(result => {
                if (this.singleResult && Array.isArray(result.data)) {
                    result.data = result.data[0] || null;
                }
                return result;
            }).then(resolve, reject);
        }
    }

    const supabase = {
        auth: { getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }) },
        from: table => new Query(table)
    };

    const gemini = {
        models: {
            generateContent: async request => {
                const prompt = request.contents[0]?.parts?.[0]?.text || "";
                if (prompt.startsWith("Create a concise, natural title")) {
                    state.titleCalls++;
                    state.titlePrompt = prompt;
                    if (titleGenerationFails) throw new Error("mock title failure");
                    const text = [
                        "Work Stress and Changing Deadlines",
                        "Finding Better Work Life Boundaries",
                        "Managing Work Stress and Boundaries"
                    ][state.titleCalls - 1] || "Managing Work Stress and Boundaries";
                    if (deferTitleGeneration) {
                        return new Promise(resolve => {
                            state.pendingTitleResolvers.push(() => resolve({ text }));
                        });
                    }
                    return { text };
                }
                state.supportCalls++;
                state.generationRequests.push(request);
                if (structuredGenerationFails && request.config.responseSchema) {
                    throw new Error("mock structured reaction output failure");
                }
                if (structuredGenerationFails && !request.config.responseSchema) {
                    state.replyFallbackCalls++;
                    return { text: "Normal reply without a reaction." };
                }
                const generatedReaction = typeof generatedReactions === "function"
                    ? generatedReactions(state.supportCalls, request, state)
                    : generatedReactions[state.supportCalls - 1] ?? null;
                return { text: JSON.stringify({
                    reply: `Support response ${state.supportCalls}`,
                    user_message_reaction: generatedReaction
                }) };
            }
        }
    };

    const routes = [];
    const router = {
        get: (...args) => routes.push({ method: "get", args }),
        post: (...args) => routes.push({ method: "post", args }),
        patch: (...args) => routes.push({ method: "patch", args }),
        delete: (...args) => routes.push({ method: "delete", args })
    };
    const originalLoad = Module._load;
    Module._load = function (request, parent, isMain) {
        if (request === "express") return { Router: () => router };
        if (request === "../config/supabase") return supabase;
        if (request === "../config/gemini") return gemini;
        return originalLoad.call(this, request, parent, isMain);
    };

    try {
        const routePath = require.resolve("../server/routes/chat");
        delete require.cache[routePath];
        require(routePath);
    } finally {
        Module._load = originalLoad;
    }

    const postHandler = routes.find(route => route.method === "post" && route.args[0] === "/").args.at(-1);
    const listHandler = routes.find(route => route.method === "get" && route.args[0] === "/conversations").args.at(-1);
    const renameHandler = routes.find(route => route.method === "patch").args.at(-1);
    const deleteHandler = routes.find(route => route.method === "delete").args.at(-1);
    const conversationHandler = routes.find(route => route.method === "get" && route.args[0] === "/conversations/:conversationId").args.at(-1);
    const messageReactionRoute = routes.find(route => route.method === "patch" && route.args[0] === "/messages/:messageId/reaction");
    const messageReactionHandler = messageReactionRoute.args.at(-1);

    async function send(message, { newConversation = false, clientPlan } = {}) {
        const response = {
            statusCode: 200,
            status(code) { this.statusCode = code; return this; },
            json(body) { this.body = body; return this; }
        };
        await postHandler({
            body: {
                message,
                ...(!newConversation && state.conversation ? { conversationId: CONVERSATION_ID } : {}),
                ...(clientPlan !== undefined ? { plan: clientPlan } : {})
            },
            user: { id: "user-1" }
        }, response);
        return response;
    }

    async function rename(title, userId = "user-1") {
        const response = {
            statusCode: 200,
            status(code) { this.statusCode = code; return this; },
            json(body) { this.body = body; return this; }
        };
        await renameHandler({
            params: { conversationId: CONVERSATION_ID },
            body: { title },
            user: { id: userId }
        }, response);
        return response;
    }

    async function remove(userId = "user-1") {
        const response = {
            statusCode: 200,
            status(code) { this.statusCode = code; return this; },
            json(body) { this.body = body; return this; }
        };
        await deleteHandler({
            params: { conversationId: CONVERSATION_ID },
            user: { id: userId }
        }, response);
        return response;
    }

    async function reloadConversationList() {
        const response = { json(body) { this.body = body; return this; }, status() { return this; } };
        await listHandler({ user: { id: "user-1" } }, response);
        return response.body.conversations;
    }

    async function getConversationListResponse() {
        const response = { json(body) { this.body = body; return this; }, status() { return this; } };
        await listHandler({ user: { id: "user-1" } }, response);
        return response.body;
    }

    async function loadConversation(userId = "user-1") {
        const response = { statusCode: 200, json(body) { this.body = body; return this; }, status(code) { this.statusCode = code; return this; } };
        await conversationHandler({ params: { conversationId: CONVERSATION_ID }, user: { id: userId } }, response);
        return response;
    }

    async function setManualReaction(messageId, reaction, userId = "user-1") {
        const response = { statusCode: 200, json(body) { this.body = body; return this; }, status(code) { this.statusCode = code; return this; } };
        await messageReactionHandler({
            params: { messageId }, body: { user_reaction: reaction }, user: { id: userId }
        }, response);
        return response;
    }

    async function authenticateReactionRequest(authorization) {
        const middleware = messageReactionRoute.args[1];
        const response = { status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
        let continued = false;
        await middleware({ headers: authorization ? { authorization } : {} }, response, () => { continued = true; });
        return { response, continued };
    }

    return { state, send, rename, remove, reloadConversationList, getConversationListResponse, loadConversation, setManualReaction, authenticateReactionRequest };
}

test("new conversations store the first user message as a temporary title", async () => {
    const { state, send } = createHarness();
    const response = await send("I have been feeling stressed about work lately");
    assert.equal(response.statusCode, 200);
    assert.equal(state.titleAtCreation, "I have been feeling stressed about work lately");
    assert.equal(state.supportCalls, 1);
    assert.equal(state.titleCalls, 1);
    assert.equal(state.conversation.title_manually_edited, false);
});

test("progressive titles update after each of the first three successful exchanges only", async () => {
    const { state, send } = createHarness();
    await send("I have been stressed at work; my birthday is 1990-01-01");
    assert.equal(state.conversation.title, "Work Stress and Changing Deadlines");
    await send("My manager keeps changing the deadlines");
    assert.equal(state.conversation.title, "Finding Better Work Life Boundaries");
    const response = await send("I cannot switch off after work");

    assert.equal(response.statusCode, 200);
    assert.equal(state.titleCalls, 3);
    assert.equal(state.titleUpdates, 3);
    assert.equal(state.conversation.title, "Managing Work Stress and Boundaries");
    assert.equal(state.messages.filter(message => message.role === "assistant").length, 3);
    assert.match(state.titlePrompt, /User: I have been stressed at work/);
    assert.doesNotMatch(state.titlePrompt, /1990-01-01/);
    assert.match(state.titlePrompt, /SOLACE: Support response 1/);

    await send("Can you suggest a small next step?");
    assert.equal(state.titleCalls, 3);
    assert.equal(state.titleUpdates, 3);
});

test("a stale concurrent title result cannot overwrite a newer contextual title", async () => {
    const { state, send } = createHarness({ deferTitleGeneration: true });
    const firstExchange = send("I have been feeling stressed about work lately");

    for (let attempt = 0; state.titleCalls < 1 && attempt < 50; attempt++) {
        await new Promise(resolve => setImmediate(resolve));
    }
    assert.equal(state.titleCalls, 1);

    const secondExchange = send("My manager keeps changing the deadlines");
    for (let attempt = 0; state.titleCalls < 2 && attempt < 50; attempt++) {
        await new Promise(resolve => setImmediate(resolve));
    }
    assert.equal(state.titleCalls, 2);

    state.pendingTitleResolvers[1]();
    await secondExchange;
    state.pendingTitleResolvers[0]();
    await firstExchange;

    assert.equal(state.conversation.title, "Finding Better Work Life Boundaries");
    assert.equal(state.titleUpdates, 1);
});

test("title generation failure leaves the support response successful and preserves the temporary title", async () => {
    const originalError = console.error;
    console.error = () => {};
    try {
        const { state, send } = createHarness({ titleGenerationFails: true });
        await send("I have been feeling stressed about work lately");
        await send("My manager keeps changing the deadlines");
        const response = await send("I cannot switch off after work");

        assert.equal(response.statusCode, 200);
        assert.equal(response.body.reply, "Support response 3");
        assert.equal(state.titleCalls, 3);
        assert.equal(state.titleUpdates, 0);
        assert.equal(state.conversation.title, "I have been feeling stressed about work lately");
        assert.equal(state.messages.at(-1).role, "assistant");
    } finally {
        console.error = originalError;
    }
});

test("meaningful messages persist an allowed automatic reaction and restore it with manual reaction", async () => {
    const { state, send, setManualReaction, loadConversation } = createHarness({ generatedReactions: ["❤️"] });
    const response = await send("I finally graduated after a very difficult year.");

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.reply, "Support response 1");
    assert.equal(response.body.userMessage.reaction, "❤️");
    assert.equal(state.messages[0].reaction, "❤️");
    assert.equal(state.generationRequests[0].config.responseMimeType, "application/json");
    assert.deepEqual(state.generationRequests[0].config.responseSchema.required, ["reply", "user_message_reaction"]);
    assert.match(state.generationRequests[0].config.systemInstruction, /Reactions should be rare/);

    const userMessageId = state.messages[0].id;
    const assistantMessageId = state.messages[1].id;
    assert.equal((await setManualReaction(userMessageId, "👍")).statusCode, 200);
    assert.equal((await setManualReaction(userMessageId, "🤍")).body.message.user_reaction, "🤍");
    assert.equal(state.messages[0].reaction, "❤️");
    assert.equal(state.messages[0].user_reaction, "🤍");
    assert.equal((await setManualReaction(assistantMessageId, "🫂")).body.message.user_reaction, "🫂");
    assert.equal((await setManualReaction(userMessageId, null)).body.message.user_reaction, null);
    assert.equal(state.messages[0].reaction, "❤️");

    const restored = await loadConversation();
    assert.equal(restored.statusCode, 200);
    assert.equal(restored.body.messages[0].reaction, "❤️");
    assert.equal(restored.body.messages[0].user_reaction, null);
    assert.equal(restored.body.messages[1].user_reaction, "🫂");
});

test("ordinary messages receive no reaction and unsupported model reactions are ignored", async () => {
    const ordinary = createHarness({ generatedReactions: [null] });
    const ordinaryResponse = await ordinary.send("okay");
    assert.equal(ordinaryResponse.body.reply, "Support response 1");
    assert.equal(ordinary.state.messages[0].reaction, null);

    const unsupported = createHarness({ generatedReactions: ["<img src=x onerror=alert(1)>"] });
    const unsupportedResponse = await unsupported.send("That was unexpected.");
    assert.equal(unsupportedResponse.statusCode, 200);
    assert.equal(unsupportedResponse.body.reply, "Support response 1");
    assert.equal(unsupported.state.messages[0].reaction, null);
});

test("identical reactions are suppressed on consecutive user messages", async () => {
    const { state, send } = createHarness({ generatedReactions: ["🔥", "🔥"] });
    await send("I got the promotion!");
    const second = await send("And I get to start next week!");

    assert.equal(second.statusCode, 200);
    assert.equal(state.messages[0].reaction, "🔥");
    assert.equal(state.messages[2].reaction, null);
    assert.match(state.generationRequests[1].config.systemInstruction, /preceding user message already received 🔥/);
});

test("automatic reaction write failure does not fail the assistant response", async () => {
    const originalError = console.error;
    console.error = () => {};
    try {
        const { state, send } = createHarness({
            generatedReactions: ["🔥"],
            reactionPersistenceFails: true
        });
        const response = await send("I have wonderful news!");
        assert.equal(response.statusCode, 200);
        assert.equal(response.body.reply, "Support response 1");
        assert.equal(response.body.assistantMessageSaved, undefined);
        assert.equal(state.messages[1].content, "Support response 1");
        assert.equal(state.messages[0].reaction, null);
    } finally {
        console.error = originalError;
    }
});

test("structured reaction generation failure falls back to a normal reply", async () => {
    const originalError = console.error;
    console.error = () => {};
    try {
        const { state, send } = createHarness({ structuredGenerationFails: true });
        const response = await send("I have some news.");
        assert.equal(response.statusCode, 200);
        assert.equal(response.body.reply, "Normal reply without a reaction.");
        assert.equal(response.body.userMessage.reaction, null);
        assert.equal(state.replyFallbackCalls, 1);
        assert.equal(state.messages[1].content, "Normal reply without a reaction.");
    } finally {
        console.error = originalError;
    }
});

test("manual reactions enforce allowlist, authentication, and conversation ownership", async () => {
    const harness = createHarness({ generatedReactions: ["👍"] });
    await harness.send("A meaningful update happened.");
    const userMessageId = harness.state.messages[0].id;

    assert.equal((await harness.setManualReaction(userMessageId, "not-an-emoji")).statusCode, 400);
    assert.equal((await harness.setManualReaction(userMessageId, "❤️", "user-2")).statusCode, 404);
    assert.equal((await harness.authenticateReactionRequest()).response.statusCode, 401);
    assert.equal((await harness.authenticateReactionRequest("Bearer good-token")).continued, true);
});

test("a malformed reaction value does not discard a usable assistant response", async () => {
    const { state, send } = createHarness({ generatedReactions: ["null"] });
    const response = await send("I appreciate you listening.");
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.reply, "Support response 1");
    assert.equal(state.messages[0].reaction, null);
});

test("manual rename persists, updates the sidebar data, and disables automatic titles", async () => {
    const { state, send, rename, reloadConversationList } = createHarness();
    await send("I have been feeling stressed about work lately");
    const renamed = await rename("  My Work Stress  ");
    assert.equal(renamed.statusCode, 200);
    assert.equal(renamed.body.conversation.title, "My Work Stress");
    assert.equal(state.conversation.title_manually_edited, true);

    await send("My manager keeps changing the deadlines");
    await send("I cannot switch off after work");
    const conversations = await reloadConversationList();
    assert.equal(conversations[0].title, "My Work Stress");
    assert.equal(state.titleCalls, 1);
});

test("owned conversation deletion cascades messages and removes the sidebar entry", async () => {
    const { state, send, remove, reloadConversationList } = createHarness();
    await send("A conversation to remove");
    assert.equal(state.messages.length, 2);

    const response = await remove();
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.deleted, true);
    assert.equal(state.conversation, null);
    assert.equal(state.messages.length, 0);
    assert.deepEqual(await reloadConversationList(), []);
});

test("a different user cannot delete an owned conversation", async () => {
    const { state, send, remove } = createHarness();
    await send("A protected conversation");

    const response = await remove("user-2");
    assert.equal(response.statusCode, 404);
    assert.equal(state.conversation.user_id, "user-1");
    assert.equal(state.messages.length, 2);
});

test("a different user cannot rename an owned conversation", async () => {
    const { state, send, rename } = createHarness();
    await send("A protected conversation");

    const response = await rename("Not your title", "user-2");
    assert.equal(response.statusCode, 404);
    assert.notEqual(state.conversation.title, "Not your title");
    assert.equal(state.conversation.title_manually_edited, false);
});

test("chat and profile sidebars share title and management row rendering", async () => {
    const { send, rename, reloadConversationList } = createHarness();
    await send("A conversation about school");
    await rename("School pressure");
    assert.equal((await reloadConversationList())[0].title, "School pressure");

    const chatSource = fs.readFileSync(require.resolve("../public/scripts/chat.js"), "utf8");
    const profileSource = fs.readFileSync(require.resolve("../public/scripts/profile.js"), "utf8");
    const sharedRows = fs.readFileSync(require.resolve("../public/scripts/conversation-menu.js"), "utf8");
    assert.match(chatSource, /createConversationEntry/);
    assert.match(profileSource, /createConversationEntry/);
    assert.match(chatSource, /chatConversations = chatConversations\.filter\(item => item\.id !== conversation\.id\)/);
    assert.match(profileSource, /profileConversations = profileConversations\.filter\(item => item\.id !== conversation\.id\)/);
    assert.match(sharedRows, /conversation\.title \|\| "Conversation"/);
    assert.match(sharedRows, /makeAction\("Rename"/);
    assert.match(sharedRows, /makeAction\("Delete"/);
});

test("conversation list returns the plan loaded from the authenticated profile", async () => {
    const { getConversationListResponse } = createHarness({ profilePlan: "free" });
    const response = await getConversationListResponse();

    assert.deepEqual(response.plan, { id: "free", label: "Free Plan" });
});

test("new conversation creation uses the database limit and returns its stable error code", async () => {
    const { state, send } = createHarness({ existingConversationCount: 1 });
    const second = await send("Second conversation", { newConversation: true, clientPlan: "free" });
    assert.equal(second.statusCode, 200);
    assert.equal(state.conversationCount, 2);

    const originalError = console.error;
    console.error = () => {};
    try {
        const third = await send("Third conversation", { newConversation: true, clientPlan: "paid" });
        assert.equal(third.statusCode, 409);
        assert.equal(third.body.code, "CONVERSATION_LIMIT_EXCEEDED");
        assert.match(third.body.error, /maximum of 2 conversations/);
        assert.equal(state.conversationCount, 2);
    } finally {
        console.error = originalError;
    }
});

test("deleting a conversation releases its slot and client plan input cannot bypass the limit", async () => {
    const { state, send, remove } = createHarness({ existingConversationCount: 1 });
    assert.equal((await send("Second conversation", { newConversation: true })).statusCode, 200);
    assert.equal((await remove()).statusCode, 200);
    assert.equal(state.conversationCount, 1);
    assert.equal((await send("Replacement conversation", { newConversation: true })).statusCode, 200);
    assert.equal(state.conversationCount, 2);
});

const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const test = require("node:test");

const CONVERSATION_ID = "11111111-1111-4111-8111-111111111111";

function createHarness({ titleGenerationFails = false } = {}) {
    const state = {
        conversation: null,
        messages: [],
        supportCalls: 0,
        titleCalls: 0,
        titleUpdates: 0,
        titlePrompt: ""
    };

    class Query {
        constructor(table) {
            this.table = table;
            this.operation = "select";
            this.payload = null;
            this.filters = {};
            this.singleResult = false;
            this.messageLimit = null;
        }

        select() { return this; }
        insert(payload) { this.operation = "insert"; this.payload = payload; return this; }
        update(payload) { this.operation = "update"; this.payload = payload; return this; }
        delete() { this.operation = "delete"; return this; }
        eq(key, value) { this.filters[key] = value; return this; }
        order() { return this; }
        limit(value) { this.messageLimit = value; return this; }
        single() { this.singleResult = true; return this; }
        maybeSingle() { this.singleResult = true; return this; }

        async execute() {
            if (this.table === "profiles") {
                return { data: {
                    id: "user-1",
                    date_of_birth: "1990-01-01",
                    onboarding_completed: true
                }, error: null };
            }

            if (this.table === "conversations") {
                if (this.operation === "insert") {
                    state.conversation = {
                        id: CONVERSATION_ID,
                        user_id: this.payload.user_id,
                        title: this.payload.title,
                        created_at: "2026-01-01T00:00:00.000Z",
                        updated_at: "2026-01-01T00:00:00.000Z"
                    };
                    return { data: state.conversation, error: null };
                }

                if (this.operation === "select") {
                    if (this.filters.user_id && !this.filters.id) {
                        return { data: state.conversation ? [state.conversation] : [], error: null };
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
                        (!this.filters.title || state.conversation.title === this.filters.title)
                    ) {
                        if (Object.hasOwn(this.payload, "title")) {
                            state.titleUpdates++;
                        }
                        Object.assign(state.conversation, this.payload);
                        return { data: state.conversation, error: null };
                    }
                    return { data: null, error: null };
                }
            }

            if (this.table === "messages" && this.operation === "select") {
                const recent = state.messages.slice(-this.messageLimit).reverse();
                return { data: recent, error: null };
            }

            if (this.table === "messages" && this.operation === "insert") {
                const saved = { id: `message-${state.messages.length + 1}`, ...this.payload };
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
                    return { text: "Finding Calm After Work Stress" };
                }
                state.supportCalls++;
                return { text: `Support response ${state.supportCalls}` };
            }
        }
    };

    const routes = [];
    const router = {
        get: (...args) => routes.push({ method: "get", args }),
        post: (...args) => routes.push({ method: "post", args })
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

    async function send(message) {
        const response = {
            statusCode: 200,
            status(code) { this.statusCode = code; return this; },
            json(body) { this.body = body; return this; }
        };
        await postHandler({
            body: {
                message,
                ...(state.conversation ? { conversationId: CONVERSATION_ID } : {})
            },
            user: { id: "user-1" }
        }, response);
        return response;
    }

    async function reloadConversationList() {
        const response = { json(body) { this.body = body; return this; }, status() { return this; } };
        await listHandler({ user: { id: "user-1" } }, response);
        return response.body.conversations;
    }

    return { state, send, reloadConversationList };
}

test("new conversations use the first user message as a temporary title without an extra Gemini request", async () => {
    const { state, send } = createHarness();
    const response = await send("I have been feeling stressed about work lately");
    assert.equal(response.statusCode, 200);
    assert.equal(state.conversation.title, "I have been feeling stressed about work lately");
    assert.equal(state.supportCalls, 1);
    assert.equal(state.titleCalls, 0);
});

test("a title is generated after three user messages using user and assistant context, then stored once", async () => {
    const { state, send } = createHarness();
    await send("I have been feeling stressed about work lately");
    await send("My manager keeps changing the deadlines");
    const response = await send("I cannot switch off after work");

    assert.equal(response.statusCode, 200);
    assert.equal(state.titleCalls, 1);
    assert.equal(state.titleUpdates, 1);
    assert.equal(state.conversation.title, "Finding Calm After Work Stress");
    assert.equal(state.messages.filter(message => message.role === "assistant").length, 3);
    assert.match(state.titlePrompt, /User: I have been feeling stressed about work lately/);
    assert.match(state.titlePrompt, /SOLACE: Support response 1/);

    await send("Can you suggest a small next step?");
    assert.equal(state.titleCalls, 1);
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
        assert.equal(state.titleCalls, 1);
        assert.equal(state.titleUpdates, 0);
        assert.equal(state.conversation.title, "I have been feeling stressed about work lately");
        assert.equal(state.messages.at(-1).role, "assistant");
    } finally {
        console.error = originalError;
    }
});

test("the generated title is returned and displayed by both recent-chat sidebars after reload", async () => {
    const { send, reloadConversationList } = createHarness();
    await send("I have been feeling stressed about work lately");
    await send("My manager keeps changing the deadlines");
    await send("I cannot switch off after work");

    const conversations = await reloadConversationList();
    assert.equal(conversations[0].title, "Finding Calm After Work Stress");

    const chatSource = fs.readFileSync(require.resolve("../public/scripts/chat.js"), "utf8");
    const profileSource = fs.readFileSync(require.resolve("../public/scripts/profile.js"), "utf8");
    assert.match(chatSource, /button\.textContent = conversation\.title \|\| "Conversation"/);
    assert.match(profileSource, /link\.textContent = conversation\.title \|\| "Conversation"/);
});

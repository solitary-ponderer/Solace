
/*
 * =========================================
 * SOLACE - CHAT CONTROLLER
 * =========================================
 *
 * Handles:
 * 1. Supabase authentication
 * 2. User profile
 * 3. Gemini chat requests
 * 4. Message rendering
 * 5. Starter prompts
 * 6. Theme switching
 * 7. Mobile sidebar
 * 8. Automatic message scrolling
 *
 */


// =========================================
// 01. CONFIGURATION
// =========================================

const CHAT_API_URL = "/api/chat";
const CHAT_CONVERSATIONS_URL = "/api/chat/conversations";

const MAX_MESSAGE_LENGTH = 4000;
const CHAT_REACTIONS = Object.freeze(["❤️", "😂", "😮", "😢", "👍", "🔥", "🤍", "🫂"]);
const CHAT_REACTION_SET = new Set(CHAT_REACTIONS);
const CONVERSATION_LIMIT_ERROR_CODE = "CONVERSATION_LIMIT_EXCEEDED";

let chatSupabase = null;
let chatSession = null;
let chatProfile = null;

let activeConversationId = null;
let chatConversations = [];
let isSendingMessage = false;
let isLoadingConversation = false;


// =========================================
// 02. INITIALISATION
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    try {

        chatSupabase = await initializeSupabase();

        await verifyChatSession();

        await loadChatProfile();

        initialiseChatTheme();
        initialiseChatControls();

        updateChatIdentity();
        updateThemeIcon();
        updateComposerState();

        const hasInitialPrompt = hasPendingInitialPrompt();
        const chatUrl = new URL(window.location.href);
        const requestedConversationId = chatUrl.searchParams.get("conversationId");
        const startNewRequested = chatUrl.searchParams.get("new") === "1";

        try {
            await loadConversationList({
                restoreActiveConversation:
                    !hasInitialPrompt &&
                    !requestedConversationId &&
                    !startNewRequested
            });

            if (requestedConversationId) {
                const isOwnedConversation = chatConversations.some(
                    conversation => conversation.id === requestedConversationId
                );

                if (isOwnedConversation) {
                    await openSavedConversation(requestedConversationId);
                } else {
                    showChatError("That conversation could not be found.");
                }
            } else if (startNewRequested) {
                startNewConversation();
            }
        } catch (error) {
            console.error("SOLACE CONVERSATION LIST ERROR:", error);
            showChatError("Your recent conversations couldn't be loaded.");
        }

        handleInitialPrompt();

        console.log("SOLACE chat initialised successfully.");

    } catch (error) {

        console.error("SOLACE CHAT INITIALISATION ERROR:", error);

        if (
            error.message === "AUTHENTICATION_REQUIRED" ||
            error.message === "ONBOARDING_REQUIRED"
        ) {
            return;
        }

        showChatError(
            "SOLACE couldn't initialise properly. Please refresh the page."
        );

    }

});


// =========================================
// 03. AUTHENTICATION
// =========================================

async function verifyChatSession() {

    const {
        data,
        error
    } = await chatSupabase.auth.getSession();

    if (error) {
        throw error;
    }

    chatSession = data.session;

    if (!chatSession) {

        const pendingPrompt = new URLSearchParams(
            window.location.search
        ).get("prompt");

        if (pendingPrompt) {
            sessionStorage.setItem(
                "solace-pending-chat-prompt",
                pendingPrompt
            );
        }

        alert("Please log in to use SOLACE chat.");

        window.location.replace("/");

        throw new Error("AUTHENTICATION_REQUIRED");

    }

    chatSupabase.auth.onAuthStateChange((event, session) => {

        chatSession = session;

        if (event === "SIGNED_OUT" || !session) {
            window.location.replace("/");
        }

    });

}


// =========================================
// 04. USER PROFILE
// =========================================

async function loadChatProfile() {

    const {
        data,
        error
    } = await chatSupabase
        .from("profiles")
        .select("display_name, onboarding_completed, avatar_id")
        .eq("id", chatSession.user.id)
        .single();

    if (error) {
        throw error;
    }

    if (!data || data.onboarding_completed !== true) {

        alert("Please complete your SOLACE profile before starting a chat.");

        window.location.replace("/");

        throw new Error("ONBOARDING_REQUIRED");

    }

    chatProfile = data;

}


function getActiveConversationStorageKey() {
    return `solace-active-conversation:${chatSession?.user?.id || "unknown"}`;
}


function storeActiveConversationId(conversationId) {

    try {
        if (conversationId) {
            localStorage.setItem(
                getActiveConversationStorageKey(),
                conversationId
            );
        }
    } catch (error) {
        console.warn("Unable to remember the active conversation:", error);
    }

}


function clearStoredActiveConversationId() {

    try {
        localStorage.removeItem(getActiveConversationStorageKey());
    } catch (error) {
        console.warn("Unable to clear the remembered conversation:", error);
    }

}


function hasPendingInitialPrompt() {

    try {
        return Boolean(
            new URL(window.location.href).searchParams.get("prompt") ||
            sessionStorage.getItem("solace-pending-chat-prompt")
        );
    } catch (error) {
        return new URL(window.location.href).searchParams.has("prompt");
    }

}


async function requestChatApi(url, options = {}) {

    if (!chatSession?.access_token) {
        window.location.replace("/");
        throw new Error("Your session has expired. Please log in again.");
    }

    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${chatSession.access_token}`,
            ...(options.headers || {})
        }
    });

    const responseText = await response.text();
    let result;

    try {
        result = responseText ? JSON.parse(responseText) : {};
    } catch {
        throw new Error("The server returned an invalid response. Please try again.");
    }

    if (response.status === 401) {
        alert("Your session has expired. Please log in again.");
        window.location.replace("/");
        throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
        const error = new Error(
            result.error || "The request could not be completed. Please try again."
        );
        error.chatResponse = result;
        throw error;
    }

    return result;

}


async function loadConversationList({ restoreActiveConversation = false } = {}) {

    const result = await requestChatApi(CHAT_CONVERSATIONS_URL);

    const planElement = document.getElementById("chat-user-plan");
    if (planElement) {
        planElement.textContent = typeof result.plan?.label === "string"
            ? result.plan.label
            : "Plan unavailable";
    }

    chatConversations = Array.isArray(result.conversations)
        ? result.conversations
        : [];

    renderConversationList(chatConversations);

    if (!restoreActiveConversation) {
        return;
    }

    let storedConversationId = null;

    try {
        storedConversationId = localStorage.getItem(
            getActiveConversationStorageKey()
        );
    } catch (error) {
        console.warn("Unable to read the remembered conversation:", error);
    }

    const isOwnedConversation = chatConversations.some(
        conversation => conversation.id === storedConversationId
    );

    if (storedConversationId && isOwnedConversation) {
        await openSavedConversation(storedConversationId);
    } else if (storedConversationId) {
        clearStoredActiveConversationId();
    }

}


async function refreshConversationListSafely() {

    try {
        await loadConversationList();
    } catch (error) {
        console.error("SOLACE CONVERSATION LIST ERROR:", error);
        showChatError("Your message was saved, but the recent conversation list couldn't refresh.");
    }

}


function renderConversationList(conversations) {

    const list = document.getElementById("conversation-list");

    if (!list) {
        return;
    }

    list.replaceChildren();

    if (!conversations.length) {
        const emptyState = document.createElement("p");
        emptyState.className = "empty-conversations";
        emptyState.textContent = "Your conversations will appear here.";
        list.appendChild(emptyState);
        return;
    }

    conversations.forEach(conversation => {
        list.appendChild(window.SolaceConversationMenu.createConversationEntry({
            conversation,
            active: conversation.id === activeConversationId,
            onOpen: openSavedConversation,
            onRename: renameConversation,
            onDelete: deleteConversation
        }));
    });

}


async function renameConversation(conversation) {

    if (isSendingMessage || isLoadingConversation) {
        return;
    }

    const enteredTitle = window.prompt("Rename conversation", conversation.title || "");

    if (enteredTitle === null) {
        return;
    }

    const title = enteredTitle.replace(/\s+/g, " ").trim();

    if (!title) {
        showChatError("Conversation title cannot be empty.");
        return;
    }

    if (title.length > 72) {
        showChatError("Conversation titles must be 72 characters or fewer.");
        return;
    }

    try {
        const result = await requestChatApi(
            `${CHAT_CONVERSATIONS_URL}/${encodeURIComponent(conversation.id)}`,
            {
                method: "PATCH",
                body: JSON.stringify({ title })
            }
        );

        chatConversations = chatConversations.map(item =>
            item.id === conversation.id ? result.conversation : item
        );
        renderConversationList(chatConversations);
        clearChatErrors();
    } catch (error) {
        showChatError(error.message || "Unable to rename this conversation.");
    }

}


async function deleteConversation(conversation) {

    if (isSendingMessage || isLoadingConversation) {
        return;
    }

    if (!window.confirm(`Delete “${conversation.title || "Conversation"}”? This cannot be undone.`)) {
        return;
    }

    try {
        await requestChatApi(
            `${CHAT_CONVERSATIONS_URL}/${encodeURIComponent(conversation.id)}`,
            { method: "DELETE" }
        );

        chatConversations = chatConversations.filter(item => item.id !== conversation.id);

        if (activeConversationId === conversation.id) {
            startNewConversation();
            const url = new URL(window.location.href);
            url.searchParams.delete("conversationId");
            window.history.replaceState({}, "", url.pathname + url.search);
        } else {
            renderConversationList(chatConversations);
        }

        clearChatErrors();
    } catch (error) {
        showChatError(error.message || "Unable to delete this conversation.");
    }

}


async function openSavedConversation(conversationId) {

    if (
        !conversationId ||
        isSendingMessage ||
        isLoadingConversation
    ) {
        return;
    }

    isLoadingConversation = true;
    updateComposerState();

    try {

        const result = await requestChatApi(
            `${CHAT_CONVERSATIONS_URL}/${encodeURIComponent(conversationId)}`
        );

        if (
            !result.conversation ||
            result.conversation.id !== conversationId ||
            !Array.isArray(result.messages)
        ) {
            throw new Error("The server returned an invalid conversation.");
        }

        activeConversationId = result.conversation.id;
        storeActiveConversationId(activeConversationId);

        const messageList = document.getElementById("message-list");
        const welcomeScreen = document.getElementById("welcome-screen");

        messageList?.replaceChildren();
        clearChatErrors();

        if (welcomeScreen) {
            welcomeScreen.hidden = result.messages.length > 0;
        }

        result.messages.forEach(message => {
            if (!["user", "model", "assistant"].includes(message.role)) {
                return;
            }

            appendMessage(
                message.role === "user" ? "user" : "model",
                message.content,
                message
            );
        });

        renderConversationList(chatConversations);
        closeMobileSidebar();

    } catch (error) {

        console.error("SOLACE CONVERSATION LOAD ERROR:", error);
        showChatError(error.message || "Unable to open this conversation.");

    } finally {

        isLoadingConversation = false;
        updateComposerState();

    }

}


function updateChatIdentity() {

    const name = chatProfile?.display_name?.trim() || "User";

    const initial = name.charAt(0).toUpperCase() || "U";

    const initialElement = document.getElementById("chat-user-initial");
    const nameElement = document.getElementById("chat-user-name");
    const heading = document.getElementById("welcome-heading");

    if (initialElement) {
        const avatarId = ["avatar_01", "avatar_02", "avatar_03", "avatar_04", "avatar_05"].includes(chatProfile?.avatar_id)
            ? chatProfile.avatar_id
            : "avatar_01";
        const image = initialElement.querySelector("img");
        const fallback = initialElement.querySelector("[data-avatar-fallback]");
        if (fallback) fallback.textContent = initial;
        if (image && fallback) {
            image.onerror = () => { image.hidden = true; fallback.hidden = false; };
            image.onload = () => { image.hidden = false; fallback.hidden = true; };
            image.src = `/assets/avatars/${avatarId}.png`;
        }
    }

    if (nameElement) {
        nameElement.textContent = name;
    }

    if (heading) {
        heading.textContent = `What's on your mind, ${name}?`;
    }

}


// =========================================
// 05. INTERFACE CONTROLS
// =========================================

function initialiseChatControls() {

    const input = document.getElementById("chat-input");
    const sendButton = document.getElementById("send-message-button");

    const newChatButton = document.getElementById("new-chat-button");
    const themeButton = document.getElementById("theme-toggle");
    const profileButton = document.getElementById("chat-profile-button");

    const menuButton = document.getElementById("mobile-menu-button");
    const sidebar = document.getElementById("chat-sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    const groundingButton = document.getElementById(
        "grounding-exercise-link"
    );

    const supportButton = document.getElementById(
        "support-chat-link"
    );

    initialiseConversationLimitNotice();


    // Composer input

    if (input) {

        input.addEventListener("input", () => {
            autoResizeInput();
            updateComposerState();
        });

        input.addEventListener("keydown", event => {

            if (event.key === "Enter" && !event.shiftKey) {

                event.preventDefault();

                sendChatMessage();

            }

        });

    }


    // Send button

    if (sendButton) {
        sendButton.addEventListener("click", () => sendChatMessage());
    }


    // Starter prompts

    document.querySelectorAll(".starter-prompt").forEach(button => {

        button.addEventListener("click", () => {

            const prompt = button.dataset.prompt;

            if (prompt) {
                sendChatMessage(prompt);
            }

        });

    });


    // New conversation

    if (newChatButton) {
        newChatButton.addEventListener("click", startNewConversation);
    }

    // Grounding exercise navigation

    if (groundingButton) {

        groundingButton.addEventListener("click", () => {

            sendChatMessage(
                "Can you guide me through a gentle grounding exercise? Please guide me one step at a time."
            );

            closeMobileSidebar();

        });

    }


    // Support chat navigation

    if (supportButton) {

        supportButton.addEventListener("click", () => {
            closeMobileSidebar();
        });

    }


    // Theme

    if (themeButton) {

        themeButton.addEventListener("click", toggleChatTheme);

    }


    // Profile

    if (profileButton) {

        profileButton.addEventListener("click", () => {
            window.location.href = "/pages/profile.html";
        });

    }


    // Mobile sidebar

    if (menuButton && sidebar && overlay) {

        menuButton.addEventListener("click", () => {

            sidebar.classList.add("open");
            overlay.classList.add("active");

        });

        overlay.addEventListener("click", closeMobileSidebar);

    }

}


// =========================================
// 06. COMPOSER
// =========================================

function updateComposerState() {

    const input = document.getElementById("chat-input");
    const sendButton = document.getElementById("send-message-button");

    if (!input || !sendButton) {
        return;
    }

    const message = input.value.trim();

    sendButton.disabled =
        !message ||
        isSendingMessage ||
        isLoadingConversation ||
        message.length > MAX_MESSAGE_LENGTH;

}


function autoResizeInput() {

    const input = document.getElementById("chat-input");

    if (!input) {
        return;
    }

    input.style.height = "auto";

    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;

}


// =========================================
// 07. AUTOMATIC SCROLLING
// =========================================

function scrollChatToBottom() {

    const messageList = document.getElementById("message-list");

    if (!messageList) {
        return;
    }

    requestAnimationFrame(() => {

        messageList.scrollTo({
            top: messageList.scrollHeight,
            behavior: "smooth"
        });

    });

}


// =========================================
// 08. SEND MESSAGE
// =========================================

async function sendChatMessage(prompt = null) {

    if (isSendingMessage || isLoadingConversation) {
        return;
    }

    const input = document.getElementById("chat-input");

    const message = (
        typeof prompt === "string"
            ? prompt
            : input?.value || ""
    ).trim();

    if (!message || message.length > MAX_MESSAGE_LENGTH) {
        return;
    }

    if (!chatSession?.access_token) {

        alert("Your session has expired. Please log in again.");

        window.location.replace("/");

        return;

    }

    isSendingMessage = true;

    updateComposerState();


    // Hide welcome screen

    const welcomeScreen = document.getElementById("welcome-screen");

    if (welcomeScreen) {
        welcomeScreen.hidden = true;
    }


    // Clear input

    if (!prompt && input) {

        input.value = "";
        input.style.height = "auto";

    }


    // Render optimistically, then remove and restore the input if persistence fails.
    const pendingUserMessage = appendMessage("user", message);


    // Display typing indicator

    const typingIndicator = showTypingIndicator();


    try {

        const result = await requestChatApi(CHAT_API_URL, {
            method: "POST",
            body: JSON.stringify({
                message,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                ...(activeConversationId
                    ? { conversationId: activeConversationId }
                    : {})
            })
        });

        if (
            !result.conversationId ||
            !result.reply ||
            typeof result.reply !== "string"
        ) {

            throw new Error("SOLACE returned an incomplete conversation response.");

        }

        activeConversationId = result.conversationId;
        storeActiveConversationId(activeConversationId);
        attachMessageReactions(pendingUserMessage, result.userMessage);


        removeTypingIndicator(typingIndicator);


        // Render assistant response

        appendMessage("model", result.reply, result.assistantMessage);


        await refreshConversationListSafely();


    } catch (error) {

        console.error("SOLACE MESSAGE ERROR:", error);

        removeTypingIndicator(typingIndicator);

        const failure = error.chatResponse || {};

        if (failure.userMessageSaved === true) {

            if (failure.conversationId) {
                activeConversationId = failure.conversationId;
                storeActiveConversationId(activeConversationId);
            }

            if (failure.userMessage?.id) {
                attachMessageReactions(pendingUserMessage, failure.userMessage);
            }

            if (
                failure.assistantMessageSaved === true &&
                typeof failure.reply === "string" &&
                failure.reply.trim()
            ) {
                appendMessage("model", failure.reply, failure.assistantMessage);
            }

            await refreshConversationListSafely();

        } else {

            pendingUserMessage?.remove();

            const messageList = document.getElementById("message-list");
            const welcomeScreen = document.getElementById("welcome-screen");

            if (
                !activeConversationId &&
                messageList &&
                !messageList.querySelector(".chat-message") &&
                welcomeScreen
            ) {
                welcomeScreen.hidden = false;
            }

            if (input) {
                input.value = message;
                autoResizeInput();
            }

        }

        if (!showConversationLimitNoticeForError(error)) {
            showChatError(
                error.message || "Something went wrong. Please try again."
            );
        }

    } finally {

        isSendingMessage = false;

        updateComposerState();

        if (input) {
            input.focus();
        }

    }

}


function showConversationLimitNoticeForError(error) {
    if (error?.chatResponse?.code !== CONVERSATION_LIMIT_ERROR_CODE) return false;
    const notice = document.getElementById("conversation-limit-notice");
    if (!notice) return false;
    notice.hidden = false;
    return true;
}


function initialiseConversationLimitNotice() {
    document.getElementById("dismiss-conversation-limit")?.addEventListener("click", () => {
        const notice = document.getElementById("conversation-limit-notice");
        if (notice) notice.hidden = true;
    });

    document.getElementById("manage-chats-button")?.addEventListener("click", () => {
        const sidebar = document.getElementById("chat-sidebar");
        const overlay = document.getElementById("sidebar-overlay");
        const menuButton = document.getElementById("mobile-menu-button");
        const conversationList = document.getElementById("conversation-list");

        if (window.innerWidth <= 850) {
            sidebar?.classList.add("open");
            overlay?.classList.add("active");
            menuButton?.setAttribute("aria-expanded", "true");
        }

        conversationList?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        conversationList?.focus({ preventScroll: true });
    });
}


// =========================================
// 09. RENDER MESSAGE
// =========================================

function appendMessage(role, content, messageRecord = null) {

    const messageList = document.getElementById("message-list");

    if (!messageList) {
        return;
    }

    const isUser = role === "user";

    const message = document.createElement("div");

    message.className = isUser
        ? "chat-message user"
        : "chat-message assistant";


    // Assistant avatar

    if (!isUser) {

        const avatar = document.createElement("div");

        avatar.className = "message-avatar";
        avatar.textContent = "S";

        message.appendChild(avatar);

    }


    const body = document.createElement("div");
    body.className = "message-body";


    const sender = document.createElement("p");

    sender.className = "message-sender";

    sender.textContent = isUser
        ? chatProfile?.display_name || "You"
        : "SOLACE";


    const bubble = document.createElement("div");

    bubble.className = "message-bubble";
    bubble.textContent = content;


    body.appendChild(sender);
    body.appendChild(bubble);

    if (messageRecord?.id) {
        message.dataset.messageId = messageRecord.id;
        message.dataset.automaticReaction = CHAT_REACTION_SET.has(messageRecord.reaction)
            ? messageRecord.reaction
            : "";
        message.dataset.manualReaction = CHAT_REACTION_SET.has(messageRecord.user_reaction)
            ? messageRecord.user_reaction
            : "";
        body.appendChild(createMessageReactionDecorations(messageRecord));
    }

    message.appendChild(body);

    messageList.appendChild(message);

    scrollChatToBottom();

    return message;

}


function attachMessageReactions(messageElement, messageRecord) {
    if (!messageElement || !messageRecord || typeof messageRecord.id !== "string") return;
    messageElement.dataset.messageId = messageRecord.id;
    messageElement.dataset.automaticReaction = CHAT_REACTION_SET.has(messageRecord.reaction)
        ? messageRecord.reaction
        : "";
    messageElement.dataset.manualReaction = CHAT_REACTION_SET.has(messageRecord.user_reaction)
        ? messageRecord.user_reaction
        : "";

    const body = messageElement.querySelector(".message-body");
    if (!body) return;
    body.querySelector(".message-reactions")?.remove();
    body.appendChild(createMessageReactionDecorations(messageRecord));
}


function createMessageReactionDecorations(messageRecord) {
    if (!messageRecord || typeof messageRecord.id !== "string") return null;
    const root = document.createElement("div");
    root.className = "message-reactions";
    root.dataset.messageId = messageRecord.id;

    if (CHAT_REACTION_SET.has(messageRecord.reaction)) {
        const automaticPill = document.createElement("span");
        automaticPill.className = "reaction-pill automatic-reaction";
        automaticPill.textContent = messageRecord.reaction;
        automaticPill.setAttribute("role", "img");
        automaticPill.setAttribute("aria-label", `SOLACE reacted ${messageRecord.reaction}`);
        root.appendChild(automaticPill);
    }

    if (CHAT_REACTION_SET.has(messageRecord.user_reaction)) {
        const manualPill = document.createElement("span");
        manualPill.className = "reaction-pill manual-reaction";
        manualPill.textContent = messageRecord.user_reaction;
        manualPill.setAttribute("role", "img");
        manualPill.setAttribute("aria-label", `Your reaction ${messageRecord.user_reaction}`);
        root.appendChild(manualPill);
    }

    const controls = document.createElement("div");
    controls.className = "reaction-controls";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "reaction-picker-toggle";
    toggle.textContent = messageRecord.user_reaction ? "Change reaction" : "React";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", messageRecord.user_reaction ? "Change or remove your reaction" : "React to this message");

    const picker = document.createElement("div");
    picker.className = "reaction-picker";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "Choose your reaction");
    picker.hidden = true;

    CHAT_REACTIONS.forEach(reaction => {
        const choice = document.createElement("button");
        choice.type = "button";
        choice.className = "reaction-choice";
        choice.textContent = reaction;
        choice.setAttribute("aria-label", `React with ${reaction}`);
        choice.addEventListener("click", () => saveManualReaction(messageRecord.id, reaction, root));
        picker.appendChild(choice);
    });

    if (messageRecord.user_reaction) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "reaction-remove";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => saveManualReaction(messageRecord.id, null, root));
        picker.appendChild(remove);
    }

    toggle.addEventListener("click", () => {
        picker.hidden = !picker.hidden;
        toggle.setAttribute("aria-expanded", String(!picker.hidden));
        if (!picker.hidden) picker.querySelector(".reaction-choice")?.focus();
    });

    controls.append(toggle, picker);
    root.appendChild(controls);
    return root;
}


async function saveManualReaction(messageId, reaction, decorationRoot) {
    if (reaction !== null && !CHAT_REACTION_SET.has(reaction)) return;
    const message = decorationRoot.closest(".chat-message");
    const controls = decorationRoot.querySelectorAll("button");
    controls.forEach(control => { control.disabled = true; });
    try {
        const result = await requestChatApi(`/api/chat/messages/${encodeURIComponent(messageId)}/reaction`, {
            method: "PATCH",
            body: JSON.stringify({ user_reaction: reaction })
        });
        if (result.message?.id !== messageId) throw new Error("The saved reaction could not be confirmed.");
        const record = {
            id: messageId,
            reaction: CHAT_REACTION_SET.has(message.dataset.automaticReaction)
                ? message.dataset.automaticReaction
                : null,
            user_reaction: result.message.user_reaction
        };
        decorationRoot.replaceWith(createMessageReactionDecorations(record));
        message.dataset.manualReaction = result.message.user_reaction || "";
    } catch (error) {
        controls.forEach(control => { control.disabled = false; });
        showChatError(error.message || "Unable to save your reaction.");
    }
}


// =========================================
// 10. TYPING INDICATOR
// =========================================

function showTypingIndicator() {

    const messageList = document.getElementById("message-list");

    if (!messageList) {
        return null;
    }

    const message = document.createElement("div");

    message.className = "chat-message assistant";


    const avatar = document.createElement("div");

    avatar.className = "message-avatar";
    avatar.textContent = "S";


    const body = document.createElement("div");

    body.className = "message-body";


    const sender = document.createElement("p");

    sender.className = "message-sender";
    sender.textContent = "SOLACE";


    const indicator = document.createElement("div");

    indicator.className = "message-bubble typing-indicator";

    indicator.innerHTML = `
        <span></span>
        <span></span>
        <span></span>
    `;


    body.appendChild(sender);
    body.appendChild(indicator);

    message.appendChild(avatar);
    message.appendChild(body);

    messageList.appendChild(message);

    scrollChatToBottom();

    return message;

}


function removeTypingIndicator(element) {

    if (element) {
        element.remove();
    }

}


// =========================================
// 11. ERROR MESSAGE
// =========================================

function showChatError(message) {

    const messageList = document.getElementById("message-list");

    if (!messageList) {
        console.error(message);
        return;
    }

    const error = document.createElement("p");

    error.className = "message-error";
    error.textContent = message;

    messageList.appendChild(error);

    scrollChatToBottom();

}


function clearChatErrors() {

    document.querySelectorAll(".message-error").forEach(error => {
        error.remove();
    });

}


// =========================================
// 12. RESET CONVERSATION
// =========================================

function startNewConversation() {

    if (isSendingMessage || isLoadingConversation) {
        return;
    }

    activeConversationId = null;
    clearStoredActiveConversationId();
    renderConversationList(chatConversations);

    const messageList = document.getElementById("message-list");
    const welcomeScreen = document.getElementById("welcome-screen");
    const input = document.getElementById("chat-input");

    if (messageList) {
        messageList.replaceChildren();
    }

    if (welcomeScreen) {
        welcomeScreen.hidden = false;
    }

    if (input) {

        input.value = "";
        input.style.height = "auto";

    }

    clearChatErrors();

    updateComposerState();

    closeMobileSidebar();

}


// =========================================
// 13. INITIAL PROMPT
// =========================================

function handleInitialPrompt() {

    const url = new URL(window.location.href);

    const urlPrompt = url.searchParams.get("prompt");

    const storedPrompt = sessionStorage.getItem(
        "solace-pending-chat-prompt"
    );

    const prompt = storedPrompt || urlPrompt;

    if (!prompt) {
        return;
    }

    sessionStorage.removeItem("solace-pending-chat-prompt");


    if (url.searchParams.has("prompt")) {

        url.searchParams.delete("prompt");

        window.history.replaceState(
            {},
            "",
            url.pathname + url.search
        );

    }

    sendChatMessage(prompt);

}


// =========================================
// 14. THEME
// =========================================

function initialiseChatTheme() {

    let savedTheme = "dark";

    try {
        savedTheme = localStorage.getItem("solace-theme") || "dark";
    } catch (error) {
        console.warn("Unable to read saved theme:", error);
    }

    const theme = savedTheme === "light" ? "light" : "dark";

    document.documentElement.setAttribute("data-theme", theme);

}


function toggleChatTheme() {

    const currentTheme =
        document.documentElement.getAttribute("data-theme");

    const nextTheme = currentTheme === "dark"
        ? "light"
        : "dark";

    document.documentElement.setAttribute(
        "data-theme",
        nextTheme
    );

    try {
        localStorage.setItem("solace-theme", nextTheme);
    } catch (error) {
        console.warn("Unable to save theme:", error);
    }

    updateThemeIcon();

}


function updateThemeIcon() {

    const button = document.getElementById("theme-toggle");

    if (!button) {
        return;
    }

    const icon = button.querySelector(".theme-icon");

    if (!icon) {
        return;
    }

    const theme =
        document.documentElement.getAttribute("data-theme");

    icon.textContent = theme === "dark" ? "☼" : "☾";

    button.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
    );

}


// =========================================
// 15. MOBILE SIDEBAR
// =========================================

function closeMobileSidebar() {

    const sidebar = document.getElementById("chat-sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    sidebar?.classList.remove("open");
    overlay?.classList.remove("active");

}

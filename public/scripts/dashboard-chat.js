
/*
 * =========================================
 * SOLACE - DASHBOARD CHAT INTEGRATION
 * =========================================
 *
 * Responsibilities:
 * 1. Connect dashboard composer to chat page.
 * 2. Handle Enter and Send button.
 * 3. Connect suggested starter buttons.
 * 4. Check authentication before navigation.
 * 5. Preserve messages while authentication is pending.
 * 6. Wait for onboarding completion when required.
 * 7. Resume navigation after successful login and onboarding.
 *
 */


// =========================================
// 01. CONFIGURATION
// =========================================

const SOLACE_CHAT_PAGE = "/pages/chat.html";

const PENDING_CHAT_PROMPT =
    "solace-pending-chat-prompt";

const MAX_DASHBOARD_MESSAGE_LENGTH = 4000;


// Prevent duplicate navigation attempts.
let dashboardChatNavigationInProgress = false;


// Prevent simultaneous profile checks.
let dashboardChatProfileCheckInProgress = false;


// =========================================
// 02. STARTER PROMPTS
// =========================================

const DASHBOARD_CHAT_PROMPTS = {

    talk: "I'd like to talk through my day.",

    grounding:
        "Can you guide me through a gentle grounding exercise? Please guide me one step at a time."

};


// =========================================
// 03. INITIALISE DASHBOARD CHAT
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    initialiseDashboardChat();

});


function initialiseDashboardChat() {

    const composer = document.querySelector(".chat-composer");

    if (!composer) {
        return;
    }

    const input = composer.querySelector("input");

    const sendButton = composer.querySelector(".send-button");

    const suggestionButtons = document.querySelectorAll(
        ".suggestion-button"
    );


    if (!input || !sendButton) {

        console.warn(
            "SOLACE dashboard chat: Composer elements not found."
        );

        return;

    }


    // -------------------------------------
    // MESSAGE INPUT
    // -------------------------------------

    input.addEventListener("input", updateDashboardSendButton);

    input.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            event.preventDefault();

            openDashboardChat(input.value);

        }

    });


    // -------------------------------------
    // SEND BUTTON
    // -------------------------------------

    sendButton.addEventListener("click", () => {

        openDashboardChat(input.value);

    });


    // -------------------------------------
    // SUGGESTION BUTTONS
    // -------------------------------------

    suggestionButtons.forEach(button => {

        button.addEventListener("click", () => {

            const buttonText = button.textContent
                .trim()
                .toLowerCase();

            if (buttonText.includes("grounding")) {

                openDashboardChat(
                    DASHBOARD_CHAT_PROMPTS.grounding
                );

            } else {

                openDashboardChat(
                    DASHBOARD_CHAT_PROMPTS.talk
                );

            }

        });

    });


    // -------------------------------------
    // AUTHENTICATION EVENT
    // -------------------------------------

    document.addEventListener(
        "solace:auth-changed",
        handleDashboardAuthChange
    );


    // -------------------------------------
    // ONBOARDING COMPLETION EVENT
    // -------------------------------------

    document.addEventListener(
        "solace:onboarding-completed",
        handleDashboardOnboardingCompleted
    );


    // -------------------------------------
    // INITIAL SEND BUTTON STATE
    // -------------------------------------

    updateDashboardSendButton();

    console.log(
        "SOLACE dashboard chat integration initialised."
    );

}


// =========================================
// 04. SEND BUTTON STATE
// =========================================

function updateDashboardSendButton() {

    const input = document.querySelector(
        ".chat-composer input"
    );

    const sendButton = document.querySelector(
        ".chat-composer .send-button"
    );

    if (!input || !sendButton) {
        return;
    }

    sendButton.disabled = !input.value.trim();

}


// =========================================
// 05. OPEN CHAT PAGE
// =========================================

async function openDashboardChat(prompt) {

    const message = typeof prompt === "string"
        ? prompt.trim()
        : "";

    if (!message) {
        return;
    }

    if (message.length > MAX_DASHBOARD_MESSAGE_LENGTH) {

        alert(
            `Please keep your message under ${MAX_DASHBOARD_MESSAGE_LENGTH} characters.`
        );

        return;

    }


    try {

        const client = await initializeSupabase();

        const {
            data,
            error
        } = await client.auth.getSession();

        if (error) {
            throw error;
        }


        // Preserve the prompt before navigating.
        // The chat page removes it after successfully loading it.
        sessionStorage.setItem(
            PENDING_CHAT_PROMPT,
            message
        );


        // ---------------------------------
        // AUTHENTICATED USER
        // ---------------------------------

        if (data.session) {

            await resumePendingDashboardChat();

            return;

        }


        // ---------------------------------
        // GUEST USER
        // ---------------------------------

        await openDashboardLoginModal();

    } catch (error) {

        console.error(
            "SOLACE DASHBOARD CHAT ERROR:",
            error
        );

        alert(
            "Unable to open SOLACE chat right now. Please try again."
        );

    }

}


// =========================================
// 06. OPEN LOGIN MODAL
// =========================================

async function openDashboardLoginModal() {

    // auth.js loads its modal asynchronously.
    // Wait briefly for its public function to become usable.

    for (let attempt = 0; attempt < 40; attempt++) {

        if (typeof openAuthModal === "function") {

            openAuthModal("login");

            return;

        }

        await new Promise(resolve => {
            setTimeout(resolve, 100);
        });

    }


    throw new Error(
        "The login modal could not be loaded. Please refresh the page."
    );

}


// =========================================
// 07. HANDLE AUTHENTICATION CHANGE
// =========================================

async function handleDashboardAuthChange(event) {

    const session = event.detail?.session;

    if (!session) {

        dashboardChatNavigationInProgress = false;

        return;

    }


    // Only resume navigation if a prompt is waiting.
    const pendingPrompt = sessionStorage.getItem(
        PENDING_CHAT_PROMPT
    );

    if (!pendingPrompt) {
        return;
    }


    await resumePendingDashboardChat();

}


// =========================================
// 08. HANDLE ONBOARDING COMPLETION
// =========================================

async function handleDashboardOnboardingCompleted(event) {

    const profile = event.detail?.profile;

    if (
        profile &&
        profile.onboarding_completed !== true
    ) {
        return;
    }


    // Only continue if a prompt is waiting.
    const pendingPrompt = sessionStorage.getItem(
        PENDING_CHAT_PROMPT
    );

    if (!pendingPrompt) {
        return;
    }


    await resumePendingDashboardChat();

}


// =========================================
// 09. CHECK AUTHENTICATION AND ONBOARDING
// =========================================

async function resumePendingDashboardChat() {

    // Prevent simultaneous checks.
    if (dashboardChatProfileCheckInProgress) {
        return;
    }

    if (dashboardChatNavigationInProgress) {
        return;
    }


    const pendingPrompt = sessionStorage.getItem(
        PENDING_CHAT_PROMPT
    );

    if (!pendingPrompt) {
        return;
    }


    dashboardChatProfileCheckInProgress = true;


    try {

        const client = await initializeSupabase();

        // Check the current authentication session.
        const {
            data: sessionData,
            error: sessionError
        } = await client.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        const session = sessionData.session;

        if (!session) {
            return;
        }


        // Retrieve onboarding status.
        const {
            data: profile,
            error: profileError
        } = await client
            .from("profiles")
            .select("onboarding_completed")
            .eq("id", session.user.id)
            .single();

        if (profileError) {
            throw profileError;
        }


        // If onboarding is incomplete, remain on the dashboard.
        // onboarding.js will display the mandatory onboarding modal.
        // Navigation resumes when its completion event is dispatched.
        if (
            !profile ||
            profile.onboarding_completed !== true
        ) {

            console.log(
                "SOLACE: Waiting for onboarding completion before opening chat."
            );

            return;

        }


        // Ensure the prompt has not changed while checking.
        const latestPrompt = sessionStorage.getItem(
            PENDING_CHAT_PROMPT
        );

        if (!latestPrompt) {
            return;
        }


        dashboardChatNavigationInProgress = true;

        navigateToChat(latestPrompt);


    } catch (error) {

        console.error(
            "SOLACE CHAT NAVIGATION ERROR:",
            error
        );

        dashboardChatNavigationInProgress = false;

    } finally {

        dashboardChatProfileCheckInProgress = false;

    }

}


// =========================================
// 10. NAVIGATE TO CHAT
// =========================================

function navigateToChat(prompt = "") {

    const message = typeof prompt === "string"
        ? prompt.trim()
        : "";

    const destination = new URL(
        SOLACE_CHAT_PAGE,
        window.location.origin
    );

    if (message) {

        destination.searchParams.set(
            "prompt",
            message
        );

    }

    window.location.assign(
        destination.pathname + destination.search
    );

}

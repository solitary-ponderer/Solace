const DAILY_MOOD_API_URL = "/api/chat/mood/current";
const DAILY_MOOD_OPTIONS = Object.freeze([
    "Really low",
    "A bit down",
    "Okay",
    "Pretty good",
    "Great"
]);

const DAILY_MOOD_ACKNOWLEDGEMENTS = Object.freeze({
    "Really low": Object.freeze({
        first: ["Thank you for telling me. I’m here with you.", "I’m glad you could name it. We can take this one moment at a time."],
        same: ["Thanks for checking in again. I’m here with you.", "I hear that it still feels low. We can go gently."],
        changed: ["Thank you for sharing how things have shifted.", "Thanks for checking in with the change."]
    }),
    "A bit down": Object.freeze({
        first: ["Thanks for checking in. You don’t have to carry it alone.", "I appreciate you sharing where you are today."],
        same: ["Thanks for letting me know it still feels that way.", "I hear you. It’s okay if this feeling is still here."],
        changed: ["Thanks for sharing that your mood has shifted.", "I appreciate you noticing that change."]
    }),
    Okay: Object.freeze({
        first: ["Thanks for checking in with yourself.", "I appreciate you taking a moment to check in."],
        same: ["Thanks for checking in again. Okay is a place to be.", "Got it. Thanks for letting me know it’s much the same."],
        changed: ["Thanks for noticing and sharing the change.", "Thanks for letting me know where things have moved."]
    }),
    "Pretty good": Object.freeze({
        first: ["I’m glad you shared that with me.", "Thanks for checking in. It sounds like there’s a little ease today."],
        same: ["Thanks for checking in again. I’m glad it’s holding steady.", "I hear you. It’s nice that things still feel pretty good."],
        changed: ["Thanks for sharing how your mood has changed.", "Thanks for noticing the shift and sharing it with me."]
    }),
    Great: Object.freeze({
        first: ["That’s lovely to hear. Thanks for sharing it.", "I’m glad there’s a bright spot for you today."],
        same: ["Thanks for checking in again. I’m glad you’re still feeling great.", "Lovely, thanks for letting me know it’s holding steady."],
        changed: ["Thanks for letting me know your mood has shifted.", "Thanks for checking in again and sharing the change."]
    })
});

let dailyMoodSession = null;
let dailyMoodRequestVersion = 0;
let dailyMoodCurrentSelection = null;
let dailyMoodCycleDate = null;
let dismissedMoodCycleKey = null;


document.addEventListener("DOMContentLoaded", initialiseDailyMoodCheckin);


function initialiseDailyMoodCheckin() {
    const card = document.getElementById("daily-mood-card");
    if (!card) return;

    document.addEventListener("solace:auth-changed", event => {
        return handleDailyMoodAuthChange(event.detail?.session || null);
    });

    document.querySelectorAll(".mood-option[data-mood]").forEach(button => {
        button.addEventListener("click", () => saveDailyMood(button.dataset.mood));
    });

    document.getElementById("skip-mood-checkin")?.addEventListener("click", () => {
        if (dailyMoodSession?.user?.id && dailyMoodCycleDate) {
            dismissedMoodCycleKey = `${dailyMoodSession.user.id}:${dailyMoodCycleDate}`;
        }
        card.hidden = true;
    });
}


async function handleDailyMoodAuthChange(session) {
    const card = document.getElementById("daily-mood-card");
    if (!card) return;

    dailyMoodSession = session;
    dailyMoodCurrentSelection = null;
    if (!session?.access_token) {
        dailyMoodCycleDate = null;
        dismissedMoodCycleKey = null;
    }
    const requestVersion = ++dailyMoodRequestVersion;
    card.hidden = true;
    setDailyMoodSelection(null);
    setDailyMoodBusy(false);
    setDailyMoodFeedback("");

    if (!session?.access_token) return;

    try {
        const timezone = getBrowserIanaTimezone();
        const result = await requestDailyMoodApi(
            `${DAILY_MOOD_API_URL}?timezone=${encodeURIComponent(timezone)}`,
            session,
            { method: "GET" }
        );
        if (requestVersion !== dailyMoodRequestVersion) return;

        dailyMoodCycleDate = result.moodDate || null;
        dailyMoodCurrentSelection = DAILY_MOOD_OPTIONS.includes(result.mood)
            ? result.mood
            : null;
        setDailyMoodSelection(dailyMoodCurrentSelection);
        setDailyMoodFollowup(Boolean(dailyMoodCurrentSelection));
        const cycleKey = session.user?.id && dailyMoodCycleDate
            ? `${session.user.id}:${dailyMoodCycleDate}`
            : null;
        card.hidden = !dailyMoodCurrentSelection && cycleKey === dismissedMoodCycleKey;
    } catch (error) {
        if (requestVersion !== dailyMoodRequestVersion) return;
        console.error("SOLACE MOOD LOAD ERROR:", error);
        setDailyMoodFeedback("Today’s check-in could not be loaded. Please refresh and try again.");
        setDailyMoodBusy(true);
        card.hidden = false;
    }
}


async function saveDailyMood(mood) {
    if (!DAILY_MOOD_OPTIONS.includes(mood) || !dailyMoodSession?.access_token) return;

    const requestVersion = dailyMoodRequestVersion;
    setDailyMoodBusy(true);
    setDailyMoodFeedback("Saving your check-in…");

    try {
        const timezone = getBrowserIanaTimezone();
        const result = await requestDailyMoodApi(DAILY_MOOD_API_URL, dailyMoodSession, {
            method: "PUT",
            body: JSON.stringify({ mood, timezone })
        });
        if (requestVersion !== dailyMoodRequestVersion) return;

        const previousMood = DAILY_MOOD_OPTIONS.includes(result.previousMood)
            ? result.previousMood
            : null;
        const acknowledgementType = previousMood === null
            ? "first"
            : previousMood === mood
                ? "same"
                : "changed";

        dailyMoodCurrentSelection = mood;
        setDailyMoodSelection(mood);
        setDailyMoodFollowup(true);
        setDailyMoodFeedback(selectDailyMoodAcknowledgement(mood, acknowledgementType));
    } catch (error) {
        if (requestVersion !== dailyMoodRequestVersion) return;
        console.error("SOLACE MOOD SAVE ERROR:", error);
        setDailyMoodFeedback(error.message || "Unable to save your mood. Please try again.");
    } finally {
        if (requestVersion === dailyMoodRequestVersion) setDailyMoodBusy(false);
    }
}


async function requestDailyMoodApi(url, session, options) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`
        }
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) {
        throw new Error("Your session has expired. Please log in again.");
    }
    if (!response.ok) {
        throw new Error(result.error || "The mood request could not be completed.");
    }
    return result;
}


function getBrowserIanaTimezone() {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!timezone) throw new Error("Your browser timezone could not be determined.");
    return timezone;
}


function selectDailyMoodAcknowledgement(mood, type, random = Math.random) {
    const messages = DAILY_MOOD_ACKNOWLEDGEMENTS[mood]?.[type];
    if (!messages?.length) return "Thanks for checking in with me.";
    return messages[Math.floor(random() * messages.length)];
}


function setDailyMoodFollowup(hasSelection) {
    const heading = document.getElementById("mood-question");
    const description = document.getElementById("mood-description");
    const skip = document.getElementById("skip-mood-checkin");
    if (heading) heading.textContent = hasSelection
        ? "Still feeling the same, or different?"
        : "How are you feeling right now?";
    if (description) description.textContent = "Choose the mood that feels closest to you right now.";
    if (skip) skip.hidden = hasSelection;
}


function setDailyMoodSelection(mood) {
    document.querySelectorAll(".mood-option[data-mood]").forEach(button => {
        const selected = button.dataset.mood === mood;
        button.classList.toggle("is-selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}


function setDailyMoodBusy(isBusy) {
    document.querySelectorAll(".mood-option[data-mood]").forEach(button => {
        button.disabled = isBusy;
    });
}


function setDailyMoodFeedback(message) {
    const feedback = document.getElementById("mood-feedback");
    if (feedback) feedback.textContent = message;
}

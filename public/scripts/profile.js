
/*
 * =========================================
 * SOLACE - USER PROFILE
 * =========================================
 *
 * Responsibilities:
 * 1. Load the authenticated user's profile.
 * 2. Store the profile in a shared variable.
 * 3. Provide access to the current profile.
 * 4. Update supported profile information.
 * 5. Validate profile changes before saving.
 * 6. Initialise the dedicated profile page.
 * 7. Display and edit the user's preferences.
 *
 */


// =========================================
// 01. PROFILE CONFIGURATION
// =========================================

let userProfile = null;
let profileSaving = false;
let profileConversations = [];

const ALLOWED_AVATARS = new Set([
    "avatar_01",
    "avatar_02",
    "avatar_03",
    "avatar_04",
    "avatar_05"
]);

const ALLOWED_CONVERSATIONAL_STYLES = new Set([
    "Calm",
    "Gentle",
    "Mature",
    "Thoughtful",
    "Chill",
    "Casual",
    "Energetic",
    "Encouraging",
    "Humorous"
]);

const ALLOWED_INTERESTS = new Set([
    "Music",
    "Gaming",
    "Movies",
    "Books",
    "Technology",
    "Art",
    "Sports",
    "Anime",
    "Photography"
]);

const ALLOWED_SUPPORT_PREFERENCES = new Set([
    "Just listen",
    "Encouragement",
    "Practical advice",
    "Help understanding my feelings",
    "Distraction and activities",
    "Thoughtful questions"
]);

const ALLOWED_AVOID_PREFERENCES = new Set([
    "Unsolicited advice",
    "Excessive positivity",
    "Too many questions",
    "Motivational clichés",
    "Making assumptions",
    "Inappropriate humour"
]);


// =========================================
// 02. LOAD USER PROFILE
// =========================================

async function loadUserProfile() {

    try {

        const client = await initializeSupabase();

        const {
            data: { user },
            error: authError
        } = await client.auth.getUser();

        if (authError) {
            throw authError;
        }

        if (!user) {
            userProfile = null;
            return null;
        }

        const {
            data,
            error
        } = await client
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (error) {
            throw error;
        }

        userProfile = data;

        return userProfile;

    } catch (error) {

        console.error("PROFILE LOADING ERROR:", error);

        userProfile = null;

        return null;

    }

}


// =========================================
// 03. GET CURRENT PROFILE
// =========================================

function getUserProfile() {
    return userProfile;
}


// =========================================
// 04. VALIDATE PROFILE UPDATES
// =========================================

function validateProfileUpdates(updates) {

    if (
        !updates ||
        typeof updates !== "object" ||
        Array.isArray(updates)
    ) {
        throw new Error("Invalid profile update.");
    }

    const allowedFields = {};


    // DISPLAY NAME

    if (updates.display_name !== undefined) {

        if (typeof updates.display_name !== "string") {
            throw new Error("Display name must be text.");
        }

        const displayName = updates.display_name.trim();

        if (!displayName) {
            throw new Error("Display name cannot be empty.");
        }

        if (displayName.length > 40) {
            throw new Error("Display name cannot exceed 40 characters.");
        }

        allowedFields.display_name = displayName;

    }


    // AVATAR

    if (updates.avatar_id !== undefined) {

        if (
            typeof updates.avatar_id !== "string" ||
            !ALLOWED_AVATARS.has(updates.avatar_id)
        ) {
            throw new Error("Please choose an approved SOLACE avatar.");
        }

        allowedFields.avatar_id = updates.avatar_id;

    }


    // DATE OF BIRTH

    if (updates.date_of_birth !== undefined) {

        if (
            typeof updates.date_of_birth !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(updates.date_of_birth)
        ) {
            throw new Error("Please enter a valid date of birth.");
        }

        const age = calculateProfileAge(
            updates.date_of_birth
        );

        if (age === null) {
            throw new Error("Please enter a valid date of birth.");
        }

        if (age < 13) {
            throw new Error(
                "You must be at least 13 years old to access SOLACE."
            );
        }

        allowedFields.date_of_birth = updates.date_of_birth;

    }


    // CONVERSATIONAL STYLE

    if (updates.conversational_style !== undefined) {

        if (!Array.isArray(updates.conversational_style)) {
            throw new Error("Invalid conversational style selection.");
        }

        const styles = [
            ...new Set(updates.conversational_style)
        ];

        if (
            styles.length === 0 ||
            styles.some(style =>
                typeof style !== "string" ||
                !ALLOWED_CONVERSATIONAL_STYLES.has(style)
            )
        ) {
            throw new Error(
                "Please select at least one valid conversational style."
            );
        }

        allowedFields.conversational_style = styles;

    }


    // INTERESTS

    if (updates.interests !== undefined) {

        if (
            !Array.isArray(updates.interests) ||
            updates.interests.length === 0 ||
            updates.interests.some(
                interest =>
                    typeof interest !== "string" ||
                    !ALLOWED_INTERESTS.has(interest)
            )
        ) {
            throw new Error("Please select valid interests.");
        }

        allowedFields.interests = [
            ...new Set(updates.interests)
        ];

    }


    // SUPPORT PREFERENCES

    if (updates.support_preferences !== undefined) {

        if (
            !Array.isArray(updates.support_preferences) ||
            updates.support_preferences.length === 0 ||
            updates.support_preferences.some(
                preference =>
                    typeof preference !== "string" ||
                    !ALLOWED_SUPPORT_PREFERENCES.has(preference)
            )
        ) {
            throw new Error("Please select valid support preferences.");
        }

        allowedFields.support_preferences = [
            ...new Set(updates.support_preferences)
        ];

    }


    // AVOID PREFERENCES

    if (updates.avoid_preferences !== undefined) {

        if (
            !Array.isArray(updates.avoid_preferences) ||
            updates.avoid_preferences.length === 0 ||
            updates.avoid_preferences.some(
                preference =>
                    typeof preference !== "string" ||
                    !ALLOWED_AVOID_PREFERENCES.has(preference)
            )
        ) {
            throw new Error("Please select valid avoid preferences.");
        }

        allowedFields.avoid_preferences = [
            ...new Set(updates.avoid_preferences)
        ];

    }


    if (Object.keys(allowedFields).length === 0) {
        throw new Error("No valid profile changes provided.");
    }

    return allowedFields;

}


// =========================================
// 05. CALCULATE AGE
// =========================================

function calculateProfileAge(dateOfBirth, today = new Date()) {

    if (
        typeof dateOfBirth !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
    ) {
        return null;
    }

    const [year, month, day] =
        dateOfBirth.split("-").map(Number);

    const birthDate = new Date(
        Date.UTC(year, month - 1, day)
    );

    if (
        birthDate.getUTCFullYear() !== year ||
        birthDate.getUTCMonth() !== month - 1 ||
        birthDate.getUTCDate() !== day
    ) {
        return null;
    }

    let age = today.getFullYear() - year;

    const birthdayHasNotPassed =
        today.getMonth() + 1 < month ||
        (
            today.getMonth() + 1 === month &&
            today.getDate() < day
        );

    if (birthdayHasNotPassed) {
        age--;
    }

    return age < 0 ? null : age;

}


// =========================================
// 06. UPDATE USER PROFILE
// =========================================

async function updateUserProfile(updates) {

    try {

        const client = await initializeSupabase();

        if (!userProfile) {
            throw new Error("No user profile is currently loaded.");
        }

        const allowedFields =
            validateProfileUpdates(updates);

        const expectedFields = {
            display_name: allowedFields.display_name,
            date_of_birth: allowedFields.date_of_birth,
            conversational_style: allowedFields.conversational_style,
            interests: allowedFields.interests,
            support_preferences: allowedFields.support_preferences,
            avoid_preferences: allowedFields.avoid_preferences,
            avatar_id: allowedFields.avatar_id
        };

        const editableFields = Object.keys(expectedFields)
            .filter(field => expectedFields[field] !== undefined);

        if (editableFields.length !== 7) {
            throw new Error(
                "The profile update did not include all seven profile fields."
            );
        }

        const {
            data: { user },
            error: authError
        } = await client.auth.getUser();

        if (authError) {
            throw new Error(formatSupabaseError(authError));
        }

        if (!user || user.id !== userProfile.id) {
            throw new Error(
                "Your signed-in account no longer matches the profile being edited. Please sign in again."
            );
        }

        allowedFields.updated_at =
            new Date().toISOString();

        const {
            data,
            error
        } = await client
            .from("profiles")
            .update(allowedFields)
            .eq("id", user.id)
            .select()
            .maybeSingle();

        if (error) {
            throw new Error(formatSupabaseError(error));
        }

        if (!data) {
            throw new Error(
                "Supabase did not update a profile row for your signed-in account. Check that the profiles row uses your auth user ID in its id column and that its UPDATE policy applies to this row."
            );
        }

        if (data.id !== user.id) {
            throw new Error(
                "Supabase returned a profile row that does not belong to the signed-in account."
            );
        }

        const returnedMismatches = getProfileValueMismatches(
            expectedFields,
            data
        );

        if (returnedMismatches.length > 0) {
            throw new Error(
                `Supabase returned values that do not match the submitted values for: ${returnedMismatches.join(", ")}.`
            );
        }

        // Read the row again so success reflects persisted database values,
        // rather than only the UPDATE response representation.
        const {
            data: reloadedProfile,
            error: reloadError
        } = await client
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

        if (reloadError) {
            throw new Error(
                `The update returned the expected profile, but verifying it with a fresh read failed. ${formatSupabaseError(reloadError)}`
            );
        }

        if (!reloadedProfile) {
            throw new Error(
                "The profile row could not be found when verifying the saved changes."
            );
        }

        if (reloadedProfile.id !== user.id) {
            throw new Error(
                "The verification read returned a profile row that does not belong to the signed-in account."
            );
        }

        const reloadedMismatches = getProfileValueMismatches(
            expectedFields,
            reloadedProfile
        );

        if (reloadedMismatches.length > 0) {
            throw new Error(
                `The profile row was found, but its saved values still differ for: ${reloadedMismatches.join(", ")}.`
            );
        }

        userProfile = reloadedProfile;

        console.log("SOLACE profile updated.");

        return userProfile;

    } catch (error) {

        console.error("PROFILE UPDATE ERROR:", error);

        throw error;

    }

}


function getProfileValueMismatches(expected, actual) {

    return Object.entries(expected)
        .filter(([field, expectedValue]) => {
            const actualValue = actual?.[field];

            if (Array.isArray(expectedValue)) {
                return !Array.isArray(actualValue) ||
                    JSON.stringify(actualValue) !== JSON.stringify(expectedValue);
            }

            return actualValue !== expectedValue;
        })
        .map(([field]) => field);

}


function formatSupabaseError(error) {

    if (!error || typeof error !== "object") {
        return "Supabase returned an unknown error.";
    }

    const parts = [
        error.message,
        error.details && `Details: ${error.details}`,
        error.hint && `Hint: ${error.hint}`,
        error.code && `Code: ${error.code}`
    ].filter(Boolean);

    return parts.length > 0
        ? parts.join(" ")
        : "Supabase returned an unknown error.";

}


// =========================================
// 07. PROFILE PAGE INITIALISATION
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    const profileForm = document.getElementById(
        "profile-form"
    );

    // profile.js is also loaded on the dashboard.
    // Only initialise the editor on the profile page.
    if (!profileForm) {
        return;
    }

    initialiseProfilePage();

});


async function initialiseProfilePage() {

    try {

        document.body.style.visibility = "hidden";
        setProfilePageLoading(true);

        const client = await initializeSupabase();

        const {
            data: { session },
            error
        } = await client.auth.getSession();

        if (error) {
            throw error;
        }

        if (!session) {
            window.location.replace("/");
            return;
        }

        await loadProfileRecentConversations(session);

        const profile = await loadUserProfile();

        if (!profile) {
            throw new Error("Unable to load your profile.");
        }

        populateProfileForm(profile);

        initialiseProfileSelectionControls();

        document
            .getElementById("profile-form")
            .addEventListener(
                "submit",
                handleProfileFormSubmit
            );

        document
            .getElementById("profile-cancel-button")
            ?.addEventListener("click", handleProfileCancel);

        initialiseProfilePageControls();

        document.body.style.visibility = "visible";
        setProfilePageLoading(false);

        setProfileStatus(
            "Your profile is up to date.",
            "success"
        );

    } catch (error) {

        console.error(
            "PROFILE PAGE INITIALISATION ERROR:",
            error
        );

        document.body.style.visibility = "visible";
        setProfilePageLoading(false);

        setProfileStatus(
            error.message || "Unable to load your profile.",
            "error"
        );

    }

}


async function loadProfileRecentConversations(session) {

    const list = document.getElementById("profile-conversation-list");

    if (!list) {
        return;
    }

    list.setAttribute("aria-busy", "true");

    try {

        const response = await fetch("/api/chat/conversations", {
            headers: {
                "Authorization": `Bearer ${session.access_token}`
            }
        });

        const responseText = await response.text();
        let result = {};

        try {
            result = responseText ? JSON.parse(responseText) : {};
        } catch {
            throw new Error("The server returned an invalid response.");
        }

        if (response.status === 401) {
            window.location.replace("/");
            return;
        }

        if (!response.ok) {
            throw new Error(result.error || "Unable to load recent conversations.");
        }

        const planElement = document.getElementById("profile-sidebar-plan");
        if (planElement) {
            planElement.textContent = typeof result.plan?.label === "string"
                ? result.plan.label
                : "Plan unavailable";
        }

        profileConversations = Array.isArray(result.conversations)
            ? result.conversations.filter(conversation => typeof conversation.id === "string")
            : [];
        renderProfileRecentConversations(profileConversations, session);

    } catch (error) {

        console.error("PROFILE CONVERSATION LIST ERROR:", error);
        list.replaceChildren();

        const errorState = document.createElement("p");
        errorState.className = "empty-conversations";
        errorState.textContent = "Recent conversations couldn't be loaded. Refresh to try again.";
        errorState.setAttribute("role", "status");
        list.appendChild(errorState);

    } finally {

        list.setAttribute("aria-busy", "false");

    }

}


function renderProfileRecentConversations(conversations, session) {

    const list = document.getElementById("profile-conversation-list");

    if (!list) {
        return;
    }

    list.replaceChildren();

    if (conversations.length === 0) {
        const emptyState = document.createElement("p");
        emptyState.className = "empty-conversations";
        emptyState.textContent = "Your conversations will appear here.";
        list.appendChild(emptyState);
        return;
    }

    conversations.forEach(conversation => {
        list.appendChild(window.SolaceConversationMenu.createConversationEntry({
            conversation,
            href: `/pages/chat.html?conversationId=${encodeURIComponent(conversation.id)}`,
            onRename: item => renameProfileConversation(item, session),
            onDelete: item => deleteProfileConversation(item, session)
        }));
    });

}


async function requestProfileConversationApi(conversationId, session, options = {}) {

    const response = await fetch(
        `/api/chat/conversations/${encodeURIComponent(conversationId)}`,
        {
            ...options,
            headers: {
                "Authorization": `Bearer ${session.access_token}`,
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...(options.headers || {})
            }
        }
    );

    const responseText = await response.text();
    let result = {};

    try {
        result = responseText ? JSON.parse(responseText) : {};
    } catch {
        throw new Error("The server returned an invalid response.");
    }

    if (response.status === 401) {
        window.location.replace("/");
        throw new Error("Your session has expired. Please sign in again.");
    }

    if (!response.ok) {
        throw new Error(result.error || "The conversation action could not be completed.");
    }

    return result;

}


function showProfileConversationError(message) {

    const list = document.getElementById("profile-conversation-list");

    if (!list) {
        return;
    }

    list.querySelector(".conversation-action-error")?.remove();
    const error = document.createElement("p");
    error.className = "empty-conversations conversation-action-error";
    error.setAttribute("role", "alert");
    error.textContent = message;
    list.appendChild(error);

}


async function renameProfileConversation(conversation, session) {

    const enteredTitle = window.prompt("Rename conversation", conversation.title || "");

    if (enteredTitle === null) {
        return;
    }

    const title = enteredTitle.replace(/\s+/g, " ").trim();

    if (!title || title.length > 72) {
        showProfileConversationError(
            !title
                ? "Conversation title cannot be empty."
                : "Conversation titles must be 72 characters or fewer."
        );
        return;
    }

    try {
        const result = await requestProfileConversationApi(
            conversation.id,
            session,
            { method: "PATCH", body: JSON.stringify({ title }) }
        );
        profileConversations = profileConversations.map(item =>
            item.id === conversation.id ? result.conversation : item
        );
        renderProfileRecentConversations(profileConversations, session);
    } catch (error) {
        console.error("PROFILE CONVERSATION RENAME ERROR:", error);
        showProfileConversationError(error.message || "Unable to rename this conversation.");
    }

}


async function deleteProfileConversation(conversation, session) {

    if (!window.confirm(`Delete “${conversation.title || "Conversation"}”? This cannot be undone.`)) {
        return;
    }

    try {
        await requestProfileConversationApi(conversation.id, session, { method: "DELETE" });
        profileConversations = profileConversations.filter(item => item.id !== conversation.id);
        renderProfileRecentConversations(profileConversations, session);
    } catch (error) {
        console.error("PROFILE CONVERSATION DELETE ERROR:", error);
        showProfileConversationError(error.message || "Unable to delete this conversation.");
    }

}


function initialiseProfilePageControls() {

    const themeButton = document.getElementById("theme-toggle");
    const menuButton = document.getElementById("mobile-menu-button");
    const sidebar = document.getElementById("chat-sidebar");
    const overlay = document.getElementById("sidebar-overlay");

    const applyTheme = theme => {
        const safeTheme = theme === "light" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", safeTheme);

        if (themeButton) {
            themeButton.setAttribute(
                "aria-label",
                safeTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            );
            const icon = themeButton.querySelector(".theme-icon");
            if (icon) icon.textContent = safeTheme === "dark" ? "☼" : "☾";
        }
    };

    try {
        applyTheme(localStorage.getItem("solace-theme"));
    } catch (error) {
        applyTheme("dark");
    }

    themeButton?.addEventListener("click", () => {
        const nextTheme = document.documentElement.getAttribute("data-theme") === "dark"
            ? "light"
            : "dark";
        applyTheme(nextTheme);
        try {
            localStorage.setItem("solace-theme", nextTheme);
        } catch (error) {
            console.warn("Unable to save the selected theme:", error);
        }
    });

    const closeSidebar = () => {
        sidebar?.classList.remove("open");
        overlay?.classList.remove("active");
        menuButton?.setAttribute("aria-expanded", "false");
    };

    menuButton?.addEventListener("click", () => {
        const isOpen = sidebar?.classList.toggle("open") || false;
        overlay?.classList.toggle("active", isOpen);
        menuButton.setAttribute("aria-expanded", String(isOpen));
    });

    overlay?.addEventListener("click", closeSidebar);
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeSidebar();
    });

}


// =========================================
// 08. POPULATE PROFILE FORM
// =========================================

function populateProfileForm(profile) {

    const displayName = document.getElementById(
        "profile-display-name"
    );

    const dateOfBirth = document.getElementById(
        "profile-date-of-birth"
    );

    if (displayName) {
        displayName.value = profile.display_name || "";
    }

    if (dateOfBirth) {
        dateOfBirth.value = profile.date_of_birth || "";
    }

    renderProfileSelections(
        "profile-conversational-style",
        profile.conversational_style || []
    );

    renderProfileSelections(
        "profile-interests",
        profile.interests || []
    );

    renderProfileSelections(
        "profile-support-preferences",
        profile.support_preferences || []
    );

    renderProfileSelections(
        "profile-avoid-preferences",
        profile.avoid_preferences || []
    );

    renderAvatarSelection(profile.avatar_id);

    const sidebarName = document.getElementById("profile-sidebar-name");
    const sidebarInitial = document.getElementById("profile-sidebar-initial");

    if (sidebarName) {
        sidebarName.textContent = profile.display_name || "Profile settings";
    }

    if (sidebarInitial) {
        renderAccountAvatar(sidebarInitial, profile.avatar_id, profile.display_name);
    }

}


function renderAvatarSelection(avatarId) {
    const selectedAvatar = ALLOWED_AVATARS.has(avatarId) ? avatarId : "avatar_01";
    const options = document.querySelectorAll("[data-avatar-id]");

    options.forEach(option => {
        const isSelected = option.dataset.avatarId === selectedAvatar;
        option.classList.toggle("selected", isSelected);
        option.setAttribute("aria-pressed", String(isSelected));
    });
}


function getSelectedAvatarId() {
    const selected = document.querySelector("[data-avatar-id][aria-pressed='true']");
    return ALLOWED_AVATARS.has(selected?.dataset.avatarId) ? selected.dataset.avatarId : "avatar_01";
}


function renderAccountAvatar(container, avatarId, displayName = "User") {
    if (!container) return;
    const validId = ALLOWED_AVATARS.has(avatarId) ? avatarId : "avatar_01";
    const image = container.querySelector("img");
    const fallback = container.querySelector("[data-avatar-fallback]");
    if (!image || !fallback) return;

    fallback.textContent = (displayName || "U").trim().charAt(0).toUpperCase() || "U";
    image.onerror = () => {
        image.hidden = true;
        fallback.hidden = false;
    };
    image.onload = () => {
        image.hidden = false;
        fallback.hidden = true;
    };
    image.src = `/assets/avatars/${validId}.png`;
}


// =========================================
// 09. PROFILE SELECTION CONTROLS
// =========================================

function initialiseProfileSelectionControls() {

    const groups = document.querySelectorAll(
        "[data-profile-selection]"
    );

    groups.forEach(group => {

        group.querySelectorAll("[data-value]").forEach(option => {

            option.addEventListener("click", () => {

                option.classList.toggle("selected");

                option.setAttribute(
                    "aria-pressed",
                    String(option.classList.contains("selected"))
                );

            });

        });

    });

    document.querySelectorAll("[data-avatar-id]").forEach(option => {
        option.addEventListener("click", () => renderAvatarSelection(option.dataset.avatarId));
        const image = option.querySelector("img");
        image?.addEventListener("error", () => { image.hidden = true; });
    });

}


// =========================================
// 10. RENDER PROFILE SELECTIONS
// =========================================

function renderProfileSelections(containerId, selectedValues) {

    const container = document.getElementById(containerId);

    if (!container) {
        return;
    }

    const selected = new Set(
        Array.isArray(selectedValues)
            ? selectedValues
            : []
    );

    container.querySelectorAll("[data-value]").forEach(option => {

        const isSelected = selected.has(option.dataset.value);

        option.classList.toggle("selected", isSelected);

        option.setAttribute(
            "aria-pressed",
            String(isSelected)
        );

    });

}


// =========================================
// 11. GET SELECTED PROFILE VALUES
// =========================================

function getProfileSelectionValues(containerId) {

    const container = document.getElementById(containerId);

    if (!container) {
        return [];
    }

    return Array.from(
        container.querySelectorAll("[data-value].selected")
    ).map(option => option.dataset.value);

}


// =========================================
// 12. HANDLE PROFILE FORM SUBMISSION
// =========================================

async function handleProfileFormSubmit(event) {

    event.preventDefault();

    if (profileSaving) return;

    const form = document.getElementById("profile-form");

    if (!form.reportValidity()) return;

    profileSaving = true;

    const saveButton = document.getElementById(
        "profile-save-button"
    );

    const displayName = document.getElementById(
        "profile-display-name"
    );

    const dateOfBirth = document.getElementById(
        "profile-date-of-birth"
    );

    const updates = {

        display_name: displayName?.value || "",

        date_of_birth: dateOfBirth?.value || "",

        conversational_style: getProfileSelectionValues(
            "profile-conversational-style"
        ),

        interests: getProfileSelectionValues(
            "profile-interests"
        ),

        support_preferences: getProfileSelectionValues(
            "profile-support-preferences"
        ),

        avoid_preferences: getProfileSelectionValues(
            "profile-avoid-preferences"
        ),

        avatar_id: getSelectedAvatarId()

    };


    try {

        setProfilePageLoading(true);

        if (saveButton) {
            saveButton.textContent = "Saving...";
        }

        setProfileStatus(
            "Saving your changes...",
            "loading"
        );

        const updatedProfile =
            await updateUserProfile(updates);

        populateProfileForm(updatedProfile);

        setProfileStatus(
            "Your profile has been updated successfully.",
            "success"
        );

    } catch (error) {

        setProfileStatus(
            error.message || "Unable to save your changes.",
            "error"
        );

    } finally {

        profileSaving = false;
        setProfilePageLoading(false);

        if (saveButton) {
            saveButton.textContent = "Save changes";
        }

    }

}


function handleProfileCancel() {

    if (!userProfile || profileSaving) return;

    populateProfileForm(userProfile);
    setProfileStatus("Unsaved changes discarded.", "info");

}


// =========================================
// 13. PROFILE PAGE STATUS
// =========================================

function setProfileStatus(message, type = "info") {

    const statusElement = document.getElementById(
        "profile-status"
    );

    if (!statusElement) {
        return;
    }

    statusElement.textContent = message;

    statusElement.dataset.status = type;

    statusElement.hidden = false;

}


// =========================================
// 14. PROFILE PAGE LOADING STATE
// =========================================

function setProfilePageLoading(isLoading) {

    const form = document.getElementById(
        "profile-form"
    );

    if (!form) {
        return;
    }

    form.setAttribute(
        "aria-busy",
        String(isLoading)
    );

    form.querySelectorAll(
        "input, button"
    ).forEach(element => {

        element.disabled = isLoading;

    });

}

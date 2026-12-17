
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

const ALLOWED_AVATARS = new Set([
    "avatar_01",
    "avatar_02",
    "avatar_03",
    "avatar_04",
    "avatar_05",
    "avatar_06",
    "avatar_07",
    "avatar_08",
    "avatar_09",
    "avatar_10"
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

    if (updates.avatar !== undefined) {

        if (
            typeof updates.avatar !== "string" ||
            !ALLOWED_AVATARS.has(updates.avatar)
        ) {
            throw new Error("Please choose an approved SOLACE avatar.");
        }

        allowedFields.avatar = updates.avatar;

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

        allowedFields.updated_at =
            new Date().toISOString();

        const {
            data,
            error
        } = await client
            .from("profiles")
            .update(allowedFields)
            .eq("id", userProfile.id)
            .select()
            .single();

        if (error) {
            throw error;
        }

        userProfile = data;

        console.log("SOLACE profile updated.");

        return userProfile;

    } catch (error) {

        console.error("PROFILE UPDATE ERROR:", error);

        throw error;

    }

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

        setProfilePageLoading(true);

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

        setProfilePageLoading(false);

        setProfileStatus(
            error.message || "Unable to load your profile.",
            "error"
        );

    }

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

    const profileName = document.getElementById(
        "profile-heading-name"
    );

    if (profileName) {
        profileName.textContent =
            profile.display_name || "Your profile";
    }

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
        )

    };


    try {

        if (saveButton) {
            saveButton.disabled = true;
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

        if (saveButton) {
            saveButton.disabled = false;
            saveButton.textContent = "Save changes";
        }

    }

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

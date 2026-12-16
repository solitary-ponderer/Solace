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
 *
 */


// =========================================
// 01. PROFILE CONFIGURATION
// =========================================

let userProfile = null;

// Approved avatar identifiers.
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

// Supported conversational styles.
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


// =========================================
// 02. LOAD USER PROFILE
// =========================================

async function loadUserProfile() {

    try {

        const client = await initializeSupabase();

        // Get the currently authenticated user.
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


        // Fetch the user's profile.
        const { data, error } = await client
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (error) {
            throw error;
        }

        userProfile = data;

        console.log("SOLACE profile loaded:", userProfile);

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


    // -----------------------------------------
    // DISPLAY NAME
    // -----------------------------------------

    if (updates.display_name !== undefined) {

        if (typeof updates.display_name !== "string") {
            throw new Error("Display name must be text.");
        }

        const displayName = updates.display_name.trim();

        if (!displayName) {
            throw new Error("Display name cannot be empty.");
        }

        if (displayName.length > 40) {
            throw new Error(
                "Display name cannot exceed 40 characters."
            );
        }

        allowedFields.display_name = displayName;

    }


    // -----------------------------------------
    // AVATAR
    // -----------------------------------------

    if (updates.avatar !== undefined) {

        if (
            typeof updates.avatar !== "string" ||
            !ALLOWED_AVATARS.has(updates.avatar)
        ) {
            throw new Error(
                "Please choose an approved SOLACE avatar."
            );
        }

        allowedFields.avatar = updates.avatar;

    }


    // -----------------------------------------
    // DATE OF BIRTH
    // -----------------------------------------

    if (updates.date_of_birth !== undefined) {

        if (typeof updates.date_of_birth !== "string") {
            throw new Error("Invalid date of birth.");
        }

        const dateOfBirth = updates.date_of_birth;

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
            throw new Error("Please enter a valid date of birth.");
        }

        const [year, month, day] = dateOfBirth.split("-").map(Number);

        const birthDate = new Date(year, month - 1, day);

        if (
            birthDate.getFullYear() !== year ||
            birthDate.getMonth() !== month - 1 ||
            birthDate.getDate() !== day
        ) {
            throw new Error("Please enter a valid date of birth.");
        }

        const age = calculateProfileAge(dateOfBirth);

        if (age < 13) {
            throw new Error(
                "You must be at least 13 years old to access SOLACE."
            );
        }

        allowedFields.date_of_birth = dateOfBirth;

    }


    // -----------------------------------------
    // CONVERSATIONAL STYLE
    // -----------------------------------------

    if (updates.conversational_style !== undefined) {

        if (!Array.isArray(updates.conversational_style)) {
            throw new Error("Invalid conversational style selection.");
        }

        const styles = [...new Set(updates.conversational_style)];

        if (
            styles.some(style =>
                typeof style !== "string" ||
                !ALLOWED_CONVERSATIONAL_STYLES.has(style)
            )
        ) {
            throw new Error("One or more conversational styles are invalid.");
        }

        if (styles.length === 0) {
            throw new Error("Please select at least one conversational style.");
        }

        allowedFields.conversational_style = styles;

    }


    // -----------------------------------------
    // INTERESTS
    // -----------------------------------------

    if (updates.interests !== undefined) {

        if (
            !Array.isArray(updates.interests) ||
            updates.interests.length === 0 ||
            updates.interests.some(
                interest =>
                    typeof interest !== "string" ||
                    !interest.trim()
            )
        ) {
            throw new Error("Please select valid interests.");
        }

        allowedFields.interests = [
            ...new Set(updates.interests.map(value => value.trim()))
        ];

    }


    // -----------------------------------------
    // SUPPORT PREFERENCES
    // -----------------------------------------

    if (updates.support_preferences !== undefined) {

        if (
            !Array.isArray(updates.support_preferences) ||
            updates.support_preferences.length === 0 ||
            updates.support_preferences.some(
                preference =>
                    typeof preference !== "string" ||
                    !preference.trim()
            )
        ) {
            throw new Error("Please select valid support preferences.");
        }

        allowedFields.support_preferences = [
            ...new Set(
                updates.support_preferences.map(value => value.trim())
            )
        ];

    }


    // -----------------------------------------
    // AVOID PREFERENCES
    // -----------------------------------------

    if (updates.avoid_preferences !== undefined) {

        if (
            !Array.isArray(updates.avoid_preferences) ||
            updates.avoid_preferences.length === 0 ||
            updates.avoid_preferences.some(
                preference =>
                    typeof preference !== "string" ||
                    !preference.trim()
            )
        ) {
            throw new Error("Please select valid avoid preferences.");
        }

        allowedFields.avoid_preferences = [
            ...new Set(
                updates.avoid_preferences.map(value => value.trim())
            )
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

    const [year, month, day] = dateOfBirth.split("-").map(Number);

    let age = today.getFullYear() - year;

    const birthdayHasPassed =
        today.getMonth() + 1 > month ||
        (
            today.getMonth() + 1 === month &&
            today.getDate() >= day
        );

    if (!birthdayHasPassed) {
        age--;
    }

    return age;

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

        // Validate and filter permitted changes.
        const allowedFields = validateProfileUpdates(updates);

        allowedFields.updated_at = new Date().toISOString();


        // Save changes to Supabase.
        const { data, error } = await client
            .from("profiles")
            .update(allowedFields)
            .eq("id", userProfile.id)
            .select()
            .single();

        if (error) {
            throw error;
        }

        // Update the shared profile variable.
        userProfile = data;

        console.log("SOLACE profile updated:", userProfile);

        return userProfile;


    } catch (error) {

        console.error("PROFILE UPDATE ERROR:", error);

        throw error;

    }

}
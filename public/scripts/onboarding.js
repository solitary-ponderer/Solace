/*
 * =========================================
 * SOLACE - USER ONBOARDING
 * =========================================
 *
 * Responsibilities:
 * 1. Load the onboarding HTML component.
 * 2. Check the user's onboarding status.
 * 3. Display the mandatory onboarding modal.
 * 4. Handle multi-select dropdowns.
 * 5. Create and remove selected preference chips.
 * 6. Validate all onboarding fields.
 * 7. Enforce the minimum age requirement of 13.
 * 8. Save the completed profile to Supabase.
 */


// =========================================
// 01. ONBOARDING CONFIGURATION
// =========================================

const ONBOARDING_COMPONENT_PATH = "/components/onboarding.html";

const MINIMUM_AGE = 13;

const onboardingSelections = {
    conversational_style: [],
    interests: [],
    support_preferences: [],
    avoid_preferences: []
};

let onboardingInitialised = false;
let onboardingProfileCheckInProgress = false;
let onboardingComponentLoaded = false;
let onboardingComponentPromise = null;


// =========================================
// 02. INITIALISE ONBOARDING
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    try {

        const client = await initializeSupabase();

        // Listen for authentication changes.
        client.auth.onAuthStateChange((event, session) => {

            // Defer handling until the auth callback has completed.
            // Do not run Supabase operations inside this callback.
            setTimeout(() => {
                handleOnboardingAuthentication(session);
            }, 0);

        });

        // Check the session that already exists on page load.
        const {
            data: { session },
            error
        } = await client.auth.getSession();

        if (error) {
            throw error;
        }

        await handleOnboardingAuthentication(session);

    } catch (error) {

        console.error("ONBOARDING INITIALISATION ERROR:", error);

    }

});


// =========================================
// 03. HANDLE AUTHENTICATION
// =========================================

async function handleOnboardingAuthentication(session) {

    // Guests do not need onboarding or its HTML component.
    if (!session) {

        hideOnboardingModal();

        return;

    }

    try {

        // Load the component only after confirming authentication.
        await ensureOnboardingComponent();

        // Initialise controls once, after the component exists.
        if (!onboardingInitialised) {

            initialiseMultiSelects();
            initialiseOnboardingForm();
            initialiseDropdownDismissal();
            initialiseModalKeyboardHandling();

            onboardingInitialised = true;

        }

        await checkOnboardingStatus();

    } catch (error) {

        console.error("ONBOARDING COMPONENT ERROR:", error);

        showOnboardingBlockingError(
            "SOLACE could not load your profile setup. Please try again."
        );

    }

}


// =========================================
// 04. LOAD ONBOARDING HTML COMPONENT
// =========================================

async function loadOnboardingComponent() {

    const root = document.getElementById("onboarding-root");

    if (!root) {
        throw new Error("Onboarding root element was not found.");
    }

    const response = await fetch(ONBOARDING_COMPONENT_PATH);

    if (!response.ok) {
        throw new Error(
            `Failed to load onboarding component: ${response.status}`
        );
    }

    const html = await response.text();

    root.innerHTML = html;

    onboardingComponentLoaded = true;

    console.log("SOLACE onboarding component loaded.");

}


// Prevent simultaneous authentication events from
// creating multiple requests for the same component.

async function ensureOnboardingComponent() {

    if (onboardingComponentLoaded) {
        return;
    }

    if (onboardingComponentPromise) {
        return onboardingComponentPromise;
    }

    onboardingComponentPromise = loadOnboardingComponent();

    try {

        await onboardingComponentPromise;

    } catch (error) {

        onboardingComponentPromise = null;

        throw error;

    }

}


// =========================================
// 05. CHECK ONBOARDING STATUS
// =========================================

async function checkOnboardingStatus() {

    // Prevent overlapping profile checks.
    if (onboardingProfileCheckInProgress) {
        return;
    }

    onboardingProfileCheckInProgress = true;

    try {

        const client = await initializeSupabase();

        // Retrieve the current authentication session.
        const {
            data: { session },
            error: sessionError
        } = await client.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        // Guests do not need to complete onboarding.
        if (!session) {

            hideOnboardingModal();

            return;

        }

        // Retrieve the user's existing profile.
        const profile = await loadUserProfile();

        if (!profile) {
            throw new Error(
                "Unable to retrieve the user's profile."
            );
        }

        // Show onboarding until the user has completed it.
        if (profile.onboarding_completed !== true) {

            showOnboardingModal();

        } else {

            hideOnboardingModal();

            console.log("SOLACE: Onboarding already completed.");

        }

    } catch (error) {

        console.error("ONBOARDING PROFILE CHECK ERROR:", error);

        showOnboardingBlockingError(
            "We couldn't verify your profile. Please try again."
        );

    } finally {

        onboardingProfileCheckInProgress = false;

    }

}


// =========================================
// 06. SHOW AND HIDE ONBOARDING MODAL
// =========================================

function showOnboardingModal() {

    const overlay = document.getElementById("onboarding-overlay");

    if (!overlay) {

        showOnboardingBlockingError(
            "The onboarding window could not be displayed. Please reload SOLACE."
        );

        return;

    }

    overlay.hidden = false;

    // Prevent background scrolling while onboarding is active.
    document.body.style.overflow = "hidden";

    // Move keyboard focus into the onboarding window.
    const nameInput = document.getElementById("onboarding-name");

    if (nameInput) {
        nameInput.focus();
    }

    console.log("SOLACE: Mandatory onboarding displayed.");

}


function hideOnboardingModal() {

    const overlay = document.getElementById("onboarding-overlay");

    if (overlay) {
        overlay.hidden = true;
    }

    const blockingOverlay = document.getElementById(
        "onboarding-fatal-overlay"
    );

    if (blockingOverlay) {
        blockingOverlay.hidden = true;
    }

    document.body.style.overflow = "";

}


// =========================================
// 07. BLOCKING ERROR AND RETRY
// =========================================

function showOnboardingBlockingError(message) {

    let overlay = document.getElementById("onboarding-fatal-overlay");

    if (!overlay) {

        overlay = document.createElement("div");

        overlay.id = "onboarding-fatal-overlay";

        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: rgba(13, 22, 38, 0.85);
            backdrop-filter: blur(7px);
            -webkit-backdrop-filter: blur(7px);
        `;

        const panel = document.createElement("div");

        panel.style.cssText = `
            width: 100%;
            max-width: 420px;
            padding: 32px;
            border-radius: 20px;
            background: white;
            text-align: center;
            font-family: inherit;
        `;

        const heading = document.createElement("h2");

        heading.textContent = "Something went wrong";

        heading.style.cssText = `
            margin: 0 0 12px;
            color: #202b3c;
        `;

        const messageElement = document.createElement("p");

        messageElement.id = "onboarding-fatal-message";

        messageElement.style.cssText = `
            margin: 0 0 20px;
            color: #667085;
            line-height: 1.6;
        `;

        const retryButton = document.createElement("button");

        retryButton.type = "button";
        retryButton.textContent = "Try again";

        retryButton.style.cssText = `
            padding: 11px 20px;
            border: none;
            border-radius: 9px;
            background: #5268d9;
            color: white;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
        `;

        retryButton.addEventListener("click", () => {
            window.location.reload();
        });

        panel.appendChild(heading);
        panel.appendChild(messageElement);
        panel.appendChild(retryButton);

        overlay.appendChild(panel);

        document.body.appendChild(overlay);

    }

    const messageElement = document.getElementById(
        "onboarding-fatal-message"
    );

    if (messageElement) {
        messageElement.textContent = message;
    }

    overlay.hidden = false;

    // Keep the dashboard inaccessible until the issue is resolved.
    document.body.style.overflow = "hidden";

}


// =========================================
// 08. DATE OF BIRTH AND AGE VALIDATION
// =========================================

function calculateAge(dateOfBirth, today = new Date()) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
        return null;
    }

    const [year, month, day] = dateOfBirth.split("-").map(Number);

    // Construct a local date to avoid timezone-related date shifts.
    const birthDate = new Date(year, month - 1, day);

    // Reject invalid calendar dates.
    if (
        birthDate.getFullYear() !== year ||
        birthDate.getMonth() !== month - 1 ||
        birthDate.getDate() !== day
    ) {
        return null;
    }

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


// Calculate the latest permitted date of birth.
function getMaximumDateOfBirth() {

    const today = new Date();

    const cutoff = new Date(
        today.getFullYear() - MINIMUM_AGE,
        today.getMonth(),
        today.getDate()
    );

    // Handle leap-year date rollover.
    if (cutoff.getMonth() !== today.getMonth()) {
        cutoff.setDate(0);
    }

    const year = cutoff.getFullYear();
    const month = String(cutoff.getMonth() + 1).padStart(2, "0");
    const day = String(cutoff.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// Configure the date picker.
function configureDateOfBirthInput() {

    const input = document.getElementById(
        "onboarding-date-of-birth"
    );

    if (!input) {
        return;
    }

    // Prevent selecting a date that would make the user younger than 13.
    input.max = getMaximumDateOfBirth();

    input.addEventListener("change", () => {

        clearOnboardingError();

        const age = calculateAge(input.value);

        if (age === null && input.value) {

            showOnboardingError(
                "Please enter a valid date of birth."
            );

            return;

        }

        if (age !== null && age < MINIMUM_AGE) {

            showOnboardingError(
                "You must be at least 13 years old to access SOLACE."
            );

        }

    });

}


// =========================================
// 09. INITIALISE MULTI-SELECT DROPDOWNS
// =========================================

function initialiseMultiSelects() {

    const dropdowns = document.querySelectorAll(".multi-select");

    dropdowns.forEach(dropdown => {

        const trigger = dropdown.querySelector(".multi-select-trigger");

        const optionsContainer = dropdown.querySelector(
            ".multi-select-options"
        );

        const selectedContainer = dropdown.querySelector(
            ".selected-chips"
        );

        if (!trigger || !optionsContainer || !selectedContainer) {
            return;
        }

        const fieldName = dropdown.dataset.field;

        // Give each dropdown a unique options ID.
        const optionsId = `${fieldName}-options`;

        optionsContainer.id = optionsId;

        trigger.setAttribute("aria-controls", optionsId);
        trigger.setAttribute("aria-expanded", "false");

        // Open or close the dropdown.
        trigger.addEventListener("click", () => {

            const isExpanded =
                trigger.getAttribute("aria-expanded") === "true";

            closeAllDropdowns();

            if (!isExpanded) {

                optionsContainer.hidden = false;

                trigger.setAttribute("aria-expanded", "true");

            }

        });


        // Handle option selection.
        optionsContainer.querySelectorAll("[data-value]").forEach(option => {

            option.addEventListener("click", () => {

                const value = option.dataset.value;

                toggleSelection(fieldName, value);

                renderSelectedChips(
                    fieldName,
                    selectedContainer,
                    optionsContainer
                );

                clearOnboardingError();

            });

        });


        // Render the initial empty selection state.
        renderSelectedChips(
            fieldName,
            selectedContainer,
            optionsContainer
        );

    });

}


// =========================================
// 10. TOGGLE OPTION SELECTION
// =========================================

function toggleSelection(fieldName, value) {

    const selections = onboardingSelections[fieldName];

    if (!selections) {
        return;
    }

    const existingIndex = selections.indexOf(value);

    if (existingIndex !== -1) {

        // Remove an already selected option.
        selections.splice(existingIndex, 1);

    } else {

        // Add a new option.
        selections.push(value);

    }

}


// =========================================
// 11. RENDER SELECTED CHIPS
// =========================================

function renderSelectedChips(
    fieldName,
    selectedContainer,
    optionsContainer
) {

    const selections = onboardingSelections[fieldName];

    if (!selections) {
        return;
    }

    selectedContainer.replaceChildren();

    // Update the selected appearance of dropdown options.
    optionsContainer.querySelectorAll("[data-value]").forEach(option => {

        const isSelected = selections.includes(option.dataset.value);

        option.classList.toggle("selected", isSelected);

        option.setAttribute(
            "aria-pressed",
            String(isSelected)
        );

    });


    // Display placeholder when nothing is selected.
    if (selections.length === 0) {

        const placeholder = document.createElement("span");

        placeholder.className = "selected-chips-placeholder";

        const placeholders = {
            conversational_style: "Choose your preferences",
            interests: "Choose your interests",
            support_preferences: "Choose what helps you",
            avoid_preferences: "Choose what to avoid"
        };

        placeholder.textContent =
            placeholders[fieldName] || "Choose options";

        selectedContainer.appendChild(placeholder);

        return;

    }


    // Create a removable chip for every selected option.
    selections.forEach(value => {

        const chip = document.createElement("span");

        chip.className = "selection-chip";

        const chipLabel = document.createElement("span");

        chipLabel.textContent = value;

        // Individual chip removal button.
        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.className = "selection-chip-remove";
        removeButton.textContent = "×";

        removeButton.setAttribute(
            "aria-label",
            `Remove ${value}`
        );

        removeButton.addEventListener("click", event => {

            event.stopPropagation();

            toggleSelection(fieldName, value);

            renderSelectedChips(
                fieldName,
                selectedContainer,
                optionsContainer
            );

            clearOnboardingError();

        });

        chip.appendChild(chipLabel);
        chip.appendChild(removeButton);

        selectedContainer.appendChild(chip);

    });

}


// =========================================
// 12. CLOSE DROPDOWNS
// =========================================

function closeAllDropdowns() {

    document.querySelectorAll(".multi-select").forEach(dropdown => {

        const trigger = dropdown.querySelector(
            ".multi-select-trigger"
        );

        const options = dropdown.querySelector(
            ".multi-select-options"
        );

        if (trigger && options) {

            trigger.setAttribute("aria-expanded", "false");

            options.hidden = true;

        }

    });

}


// =========================================
// 13. DISMISS DROPDOWNS ON OUTSIDE CLICK
// =========================================

function initialiseDropdownDismissal() {

    document.addEventListener("click", event => {

        if (!event.target.closest(".multi-select")) {

            closeAllDropdowns();

        }

    });

}


// =========================================
// 14. KEYBOARD INTERACTION
// =========================================

function initialiseModalKeyboardHandling() {

    document.addEventListener("keydown", event => {

        const overlay = document.getElementById(
            "onboarding-overlay"
        );

        // Only apply modal keyboard behaviour while visible.
        if (!overlay || overlay.hidden) {
            return;
        }

        // Escape closes dropdowns, but never closes onboarding.
        if (event.key === "Escape") {

            closeAllDropdowns();

            event.preventDefault();

            return;

        }

        // Keep keyboard focus inside the mandatory modal.
        if (event.key === "Tab") {

            const modal = overlay.querySelector(
                ".onboarding-modal"
            );

            if (!modal) {
                return;
            }

            const focusableElements = Array.from(
                modal.querySelectorAll(
                    'input:not([disabled]), button:not([disabled])'
                )
            ).filter(element => element.offsetParent !== null);

            if (focusableElements.length === 0) {
                return;
            }

            const firstElement = focusableElements[0];

            const lastElement =
                focusableElements[focusableElements.length - 1];

            if (
                event.shiftKey &&
                document.activeElement === firstElement
            ) {

                event.preventDefault();

                lastElement.focus();

            } else if (
                !event.shiftKey &&
                document.activeElement === lastElement
            ) {

                event.preventDefault();

                firstElement.focus();

            }

        }

    });

}


// =========================================
// 15. INITIALISE ONBOARDING FORM
// =========================================

function initialiseOnboardingForm() {

    const form = document.getElementById("onboarding-form");

    if (!form) {
        return;
    }

    // Configure the date picker before form submission.
    configureDateOfBirthInput();

    form.addEventListener("submit", async event => {

        event.preventDefault();

        await submitOnboardingForm();

    });

}


// =========================================
// 16. VALIDATE ONBOARDING DATA
// =========================================

function validateOnboardingData() {

    const nameInput = document.getElementById("onboarding-name");

    const dateOfBirthInput = document.getElementById(
        "onboarding-date-of-birth"
    );

    if (!nameInput || !dateOfBirthInput) {

        return {
            valid: false,
            message: "Some onboarding fields could not be found. Please reload SOLACE."
        };

    }

    const displayName = nameInput.value.trim();

    const dateOfBirth = dateOfBirthInput.value;

    // Validate preferred name.
    if (!displayName) {

        return {
            valid: false,
            message: "Please enter your preferred name."
        };

    }

    if (displayName.length > 40) {

        return {
            valid: false,
            message: "Your preferred name cannot exceed 40 characters."
        };

    }


    // Validate date of birth.
    if (!dateOfBirth) {

        return {
            valid: false,
            message: "Please enter your date of birth."
        };

    }

    const age = calculateAge(dateOfBirth);

    if (age === null || age < 0) {

        return {
            valid: false,
            message: "Please enter a valid date of birth."
        };

    }

    // Enforce the minimum age requirement.
    if (age < MINIMUM_AGE) {

        return {
            valid: false,
            message: "You must be at least 13 years old to access SOLACE."
        };

    }


    // Validate all four multi-select fields.
    const requiredFields = [
        {
            key: "conversational_style",
            label: "conversational style"
        },
        {
            key: "interests",
            label: "interests"
        },
        {
            key: "support_preferences",
            label: "support preferences"
        },
        {
            key: "avoid_preferences",
            label: "things SOLACE should avoid"
        }
    ];

    for (const field of requiredFields) {

        if (onboardingSelections[field.key].length === 0) {

            return {
                valid: false,
                message: `Please select at least one option for ${field.label}.`
            };

        }

    }


    // Return validated onboarding information.
    return {
        valid: true,
        data: {
            display_name: displayName,
            date_of_birth: dateOfBirth,

            conversational_style: [
                ...onboardingSelections.conversational_style
            ],

            interests: [
                ...onboardingSelections.interests
            ],

            support_preferences: [
                ...onboardingSelections.support_preferences
            ],

            avoid_preferences: [
                ...onboardingSelections.avoid_preferences
            ],

            onboarding_completed: true,

            updated_at: new Date().toISOString()
        }
    };

}


// =========================================
// 17. DISPLAY FORM ERROR
// =========================================

function showOnboardingError(message) {

    const errorElement = document.getElementById("onboarding-error");

    if (!errorElement) {
        return;
    }

    errorElement.textContent = message;

    errorElement.hidden = false;

}


function clearOnboardingError() {

    const errorElement = document.getElementById("onboarding-error");

    if (!errorElement) {
        return;
    }

    errorElement.textContent = "";

    errorElement.hidden = true;

}


// =========================================
// 18. SUBMIT AND SAVE ONBOARDING DATA
// =========================================

async function submitOnboardingForm() {

    const submitButton = document.getElementById(
        "onboarding-submit"
    );

    clearOnboardingError();

    if (!submitButton) {

        showOnboardingError(
            "The submit button could not be found. Please reload SOLACE."
        );

        return;

    }

    // Validate all six parameters.
    const validation = validateOnboardingData();

    if (!validation.valid) {

        showOnboardingError(validation.message);

        return;

    }

    // Prevent duplicate form submissions.
    submitButton.disabled = true;

    submitButton.textContent = "Saving your profile...";


    try {

        const client = await initializeSupabase();

        // Retrieve the authenticated user.
        const {
            data: { user },
            error: authError
        } = await client.auth.getUser();

        if (authError) {
            throw authError;
        }

        if (!user) {
            throw new Error(
                "You must be logged in to complete onboarding."
            );
        }


        // Prepare the profile update.
        const profileUpdates = {
            ...validation.data
        };


        // Save onboarding information to Supabase.
        const { data, error } = await client
            .from("profiles")
            .update(profileUpdates)
            .eq("id", user.id)
            .select()
            .single();

        if (error) {
            throw error;
        }


        // Update the shared profile variable.
        if (typeof userProfile !== "undefined") {

            userProfile = data;

        }


        console.log("SOLACE onboarding completed:", data);


        // Unlock the dashboard.
        hideOnboardingModal();


        // Dispatch an event for other dashboard components.
        document.dispatchEvent(
            new CustomEvent("solace:onboarding-completed", {
                detail: {
                    profile: data
                }
            })
        );


    } catch (error) {

        console.error("ONBOARDING SUBMISSION ERROR:", error);

        showOnboardingError(
            error.message ||
            "Something went wrong while saving your profile. Please try again."
        );


    } finally {

        // Restore the submit button.
        submitButton.disabled = false;

        submitButton.innerHTML =
            'Complete profile setup <span aria-hidden="true">→</span>';

    }

}
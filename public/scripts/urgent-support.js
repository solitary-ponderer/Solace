
/*
 * =========================================
 * SOLACE - URGENT SUPPORT
 *
 * Responsibilities:
 * 1. Load the urgent support HTML component.
 * 2. Open the modal from the navbar button.
 * 3. Close the modal using the close button.
 * 4. Close on backdrop click or Escape.
 * 5. Manage accessibility and background scrolling.
 *
 * =========================================
 */


// =========================================
// 01. CONFIGURATION
// =========================================

const URGENT_SUPPORT_COMPONENT_PATH =
    "/components/urgent-support.html";

let urgentSupportModal = null;
let previousBodyOverflow = "";


// =========================================
// 02. INITIALISE URGENT SUPPORT
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    try {

        await loadUrgentSupportComponent();

        initialiseUrgentSupportTriggers();
        initialiseUrgentSupportDismissal();
        initialiseUrgentSupportKeyboardHandling();

        console.log("SOLACE urgent support component loaded.");

    } catch (error) {

        console.error(
            "URGENT SUPPORT INITIALISATION ERROR:",
            error
        );

    }

});


// =========================================
// 03. LOAD HTML COMPONENT
// =========================================

async function loadUrgentSupportComponent() {

    const root = document.getElementById(
        "urgent-support-root"
    );

    if (!root) {

        throw new Error(
            "Urgent support component root was not found."
        );

    }

    const response = await fetch(
        URGENT_SUPPORT_COMPONENT_PATH
    );

    if (!response.ok) {

        throw new Error(
            `Failed to load urgent support component: ${response.status}`
        );

    }

    const html = await response.text();

    root.innerHTML = html;

    urgentSupportModal = document.getElementById(
        "urgent-support-modal"
    );

    if (!urgentSupportModal) {

        throw new Error(
            "Urgent support modal element was not found."
        );

    }

}


// =========================================
// 04. INITIALISE OPEN BUTTONS
// =========================================

function initialiseUrgentSupportTriggers() {

    const triggers = document.querySelectorAll(
        ".urgent-button, #urgent-help-button"
    );

    triggers.forEach((button) => {

        button.setAttribute(
            "aria-controls",
            "urgent-support-modal"
        );

        button.setAttribute(
            "aria-expanded",
            "false"
        );

        button.addEventListener("click", openUrgentSupport);

    });

}


// =========================================
// 05. OPEN MODAL
// =========================================

function openUrgentSupport() {

    if (!urgentSupportModal) return;

    previousBodyOverflow = document.body.style.overflow;

    urgentSupportModal.classList.add("is-open");

    urgentSupportModal.setAttribute(
        "aria-hidden",
        "false"
    );

    document.body.style.overflow = "hidden";

    document.querySelectorAll(
        ".urgent-button, #urgent-help-button"
    ).forEach((button) => {

        button.setAttribute(
            "aria-expanded",
            "true"
        );

    });

    const closeButton = document.getElementById(
        "urgent-support-close"
    );

    if (closeButton) {

        setTimeout(() => closeButton.focus(), 100);

    }

}


// =========================================
// 06. CLOSE MODAL
// =========================================

function closeUrgentSupport() {

    if (!urgentSupportModal) return;

    urgentSupportModal.classList.remove("is-open");

    urgentSupportModal.setAttribute(
        "aria-hidden",
        "true"
    );

    document.body.style.overflow = previousBodyOverflow;

    document.querySelectorAll(
        ".urgent-button, #urgent-help-button"
    ).forEach((button) => {

        button.setAttribute(
            "aria-expanded",
            "false"
        );

    });

    // Return focus to the button that opened the modal.
    if (lastUrgentSupportTrigger) {

        lastUrgentSupportTrigger.focus();

    }

}


// =========================================
// 07. TRACK OPENING BUTTON
// =========================================

let lastUrgentSupportTrigger = null;

function handleUrgentSupportTrigger(event) {

    lastUrgentSupportTrigger = event.currentTarget;

    openUrgentSupport();

}


// =========================================
// 08. INITIALISE MODAL DISMISSAL
// =========================================

function initialiseUrgentSupportDismissal() {

    const closeButton = document.getElementById(
        "urgent-support-close"
    );

    if (closeButton) {

        closeButton.addEventListener(
            "click",
            closeUrgentSupport
        );

    }

    // Close when the user clicks the backdrop.
    urgentSupportModal.addEventListener("click", (event) => {

        if (event.target === urgentSupportModal) {

            closeUrgentSupport();

        }

    });

}


// =========================================
// 09. KEYBOARD HANDLING
// =========================================

function initialiseUrgentSupportKeyboardHandling() {

    document.addEventListener("keydown", (event) => {

        if (!urgentSupportModal) return;

        const isOpen = urgentSupportModal.classList.contains(
            "is-open"
        );

        if (!isOpen) return;

        if (event.key === "Escape") {

            closeUrgentSupport();

        }

    });

}


// =========================================
// 10. BIND BUTTONS
// =========================================

// Replace the initial click handler with one that
// remembers which button opened the modal.

function initialiseUrgentSupportTriggers() {

    const triggers = document.querySelectorAll(
        ".urgent-button, #urgent-help-button"
    );

    triggers.forEach((button) => {

        button.setAttribute(
            "aria-controls",
            "urgent-support-modal"
        );

        button.setAttribute(
            "aria-expanded",
            "false"
        );

        button.addEventListener(
            "click",
            handleUrgentSupportTrigger
        );

    });

}

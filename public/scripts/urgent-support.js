
/*
 * =========================================
 * SOLACE - URGENT SUPPORT
 *
 * Responsibilities:
 * 1. Load the urgent support HTML component.
 * 2. Open the modal from dashboard and chat buttons.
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

let lastUrgentSupportTrigger = null;

let urgentSupportInitialised = false;


// =========================================
// 02. INITIALISE URGENT SUPPORT
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    initialiseUrgentSupport();

});


async function initialiseUrgentSupport() {

    if (urgentSupportInitialised) {
        return;
    }

    try {

        await loadUrgentSupportComponent();

        initialiseUrgentSupportTriggers();

        initialiseUrgentSupportDismissal();

        initialiseUrgentSupportKeyboardHandling();

        urgentSupportInitialised = true;

        console.log(
            "SOLACE urgent support component loaded."
        );

    } catch (error) {

        console.error(
            "URGENT SUPPORT INITIALISATION ERROR:",
            error
        );

    }

}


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

    urgentSupportModal.setAttribute(
        "aria-hidden",
        "true"
    );

}


// =========================================
// 04. GET ALL MODAL TRIGGERS
// =========================================

function getUrgentSupportTriggers() {

    return document.querySelectorAll(
        [
            ".urgent-button",
            ".urgent-help-button",
            "#urgent-help-button",
            ".support-resources-link"
        ].join(",")
    );

}


// =========================================
// 05. INITIALISE OPEN BUTTONS
// =========================================

function initialiseUrgentSupportTriggers() {

    const triggers = getUrgentSupportTriggers();

    triggers.forEach(button => {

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


// =========================================
// 06. HANDLE TRIGGER CLICK
// =========================================

function handleUrgentSupportTrigger(event) {

    event.preventDefault();

    lastUrgentSupportTrigger = event.currentTarget;

    openUrgentSupport();

}


// =========================================
// 07. OPEN MODAL
// =========================================

function openUrgentSupport() {

    if (!urgentSupportModal) {
        return;
    }

    previousBodyOverflow = document.body.style.overflow;

    urgentSupportModal.classList.add("is-open");

    urgentSupportModal.setAttribute(
        "aria-hidden",
        "false"
    );

    document.body.style.overflow = "hidden";


    getUrgentSupportTriggers().forEach(button => {

        button.setAttribute(
            "aria-expanded",
            String(button === lastUrgentSupportTrigger)
        );

    });


    const closeButton = document.getElementById(
        "urgent-support-close"
    );

    if (closeButton) {

        closeButton.focus();

    }

}


// =========================================
// 08. CLOSE MODAL
// =========================================

function closeUrgentSupport() {

    if (!urgentSupportModal) {
        return;
    }

    urgentSupportModal.classList.remove("is-open");

    urgentSupportModal.setAttribute(
        "aria-hidden",
        "true"
    );

    document.body.style.overflow = previousBodyOverflow;


    getUrgentSupportTriggers().forEach(button => {

        button.setAttribute(
            "aria-expanded",
            "false"
        );

    });


    // Return focus to the button that opened the modal.
    if (
        lastUrgentSupportTrigger &&
        document.contains(lastUrgentSupportTrigger)
    ) {

        lastUrgentSupportTrigger.focus();

    }

    lastUrgentSupportTrigger = null;

}


// =========================================
// 09. INITIALISE MODAL DISMISSAL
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
    urgentSupportModal.addEventListener("click", event => {

        if (event.target === urgentSupportModal) {

            closeUrgentSupport();

        }

    });

}


// =========================================
// 10. KEYBOARD HANDLING
// =========================================

function initialiseUrgentSupportKeyboardHandling() {

    document.addEventListener("keydown", event => {

        if (!urgentSupportModal) {
            return;
        }

        const isOpen =
            urgentSupportModal.classList.contains("is-open");

        if (!isOpen) {
            return;
        }

        if (event.key === "Escape") {

            event.preventDefault();

            closeUrgentSupport();

        }

    });

}


/*
 * =========================================
 * SOLACE - DASHBOARD
 * =========================================
 *
 * Responsibilities:
 * 1. Initialise the shared Supabase client.
 * 2. Manage guest and authenticated navbar states.
 * 3. Keep the profile icon visible for everyone.
 * 4. Display the appropriate profile dropdown menu.
 * 5. Listen for authentication changes.
 * 6. Notify other modules when authentication changes.
 *
 * Profile loading and onboarding are handled
 * separately by profile.js and onboarding.js.
 *
 */


// =========================================
// 01. DASHBOARD INITIALISATION
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    const guestActions = document.getElementById("guest-actions");

    const profileButton = document.getElementById("profile-button");

    const guestProfileActions = document.getElementById("guest-profile-actions");

    const authenticatedProfileActions = document.querySelectorAll(".authenticated-profile-actions");

    // =========================================
    // 02. UPDATE NAVBAR
    // =========================================

    function updateNavbar(session) {

        const isLoggedIn = Boolean(session);

        // Keep the profile icon visible for everyone.
        if (profileButton) {
            profileButton.hidden = false;
        }

        // Show standalone guest actions only when logged out.
        if (guestActions) {
            guestActions.hidden = isLoggedIn;
        }

        // Show the appropriate dropdown menu.
        if (guestProfileActions) {
            guestProfileActions.hidden = isLoggedIn;
        }

        authenticatedProfileActions.forEach((element) => {
            element.hidden = !isLoggedIn;
        });

        console.log(
            isLoggedIn
                ? "SOLACE: Authenticated dashboard active."
                : "SOLACE: Guest dashboard active."
        );

    }


    // =========================================
    // 03. NOTIFY OTHER MODULES
    // =========================================

    function notifyAuthenticationChange(event, session) {

        document.dispatchEvent(
            new CustomEvent("solace:auth-changed", {
                detail: {
                    event,
                    session
                }
            })
        );

    }


    // =========================================
    // 04. SET INITIAL GUEST STATE
    // =========================================

    // Display the guest menu while Supabase
    // checks whether an existing session exists.

    updateNavbar(null);


    // =========================================
    // 05. INITIALISE SUPABASE
    // =========================================

    try {

        const client = await initializeSupabase();


        // =========================================
        // 06. AUTHENTICATION STATE LISTENER
        // =========================================

        client.auth.onAuthStateChange((event, session) => {

            // Update navbar immediately.
            updateNavbar(session);

            // Notify onboarding and other modules.
            // Do not perform asynchronous Supabase operations here.
            notifyAuthenticationChange(event, session);

        });


        // =========================================
        // 07. CHECK CURRENT SESSION
        // =========================================

        const {
            data,
            error
        } = await client.auth.getSession();

        if (error) {
            throw error;
        }

        // Update navbar using the existing session.
        updateNavbar(data.session);

        // Notify other modules about the initial session.
        notifyAuthenticationChange("INITIAL_SESSION", data.session);


    } catch (error) {

        console.error(
            "DASHBOARD AUTHENTICATION ERROR:",
            error
        );

        // Fall back to guest navbar state.
        updateNavbar(null);

        // Notify other modules that no session is available.
        notifyAuthenticationChange("INITIAL_SESSION", null);

    }

});


/*
 * SOLACE - Dashboard
 * Handles guest and authenticated dashboard states.
 */

document.addEventListener("DOMContentLoaded", async () => {

    const guestActions = document.getElementById("guest-actions");
    const profileButton = document.getElementById("profile-button");

    // Update navbar according to authentication state
    function updateNavbar(session) {

        const isLoggedIn = Boolean(session);

        if (guestActions) {
            guestActions.hidden = isLoggedIn;
        }

        if (profileButton) {
            profileButton.hidden = !isLoggedIn;
        }

        console.log(
            isLoggedIn
                ? "SOLACE: Authenticated dashboard active."
                : "SOLACE: Guest dashboard active."
        );
    }

    try {

        // Initialise the shared Supabase client
        const client = await initializeSupabase();

        // Listen for login, logout and session changes
        client.auth.onAuthStateChange((event, session) => {
            updateNavbar(session);
        });

        // Check the existing session
        const { data, error } = await client.auth.getSession();

        if (error) {
            throw error;
        }

        updateNavbar(data.session);

    } catch (error) {

        console.error("DASHBOARD AUTHENTICATION ERROR:", error);

        // If authentication cannot be verified, show guest navigation
        updateNavbar(null);

    }

});

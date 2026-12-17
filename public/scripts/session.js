
/*
 * =========================================
 * SOLACE - SESSION MANAGEMENT
 * =========================================
 *
 * Responsibilities:
 * 1. Verify the current Supabase session.
 * 2. Protect pages requiring authentication.
 * 3. Redirect unauthenticated users to the homepage.
 * 4. Handle session verification errors.
 *
 * IMPORTANT:
 * Load this script only on pages that require
 * an authenticated user.
 *
 * =========================================
 */


// =========================================
// 01. SESSION INITIALISATION
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    // Hide protected content until authentication is verified.
    document.body.style.visibility = "hidden";

    try {

        // Initialise the shared Supabase client.
        const client = await initializeSupabase();


        // Check the current authentication session.
        const {
            data,
            error
        } = await client.auth.getSession();


        if (error) {
            throw error;
        }


        // Redirect users without an active session.
        if (!data.session) {

            window.location.replace("/");

            return;

        }


        // Session successfully verified.
        console.log(
            "SOLACE session verified:",
            data.session.user.id
        );


        // Show protected page content.
        document.body.style.visibility = "visible";


    } catch (error) {

        console.error(
            "SESSION VERIFICATION ERROR:",
            error
        );


        // Do not leave protected content visible
        // if session verification fails.
        window.location.replace("/");

    }

});

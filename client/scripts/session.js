/*
 * SOLACE - Session Management
 * Protects pages from unauthenticated access.
 */

document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Initialise the shared Supabase client
        const client = await initializeSupabase();

        // Check the current authentication session
        const { data, error } = await client.auth.getSession();

        if (error) {
            throw error;
        }

        // Redirect users without an active session
        if (!data.session) {
            window.location.replace("/pages/login.html");
            return;
        }

        console.log(
            "SOLACE session verified:",
            data.session.user.id
        );

        // Show the homepage only after verification
        document.body.style.visibility = "visible";

    } catch (error) {
        console.error("SESSION VERIFICATION ERROR:", error);

        window.location.replace("/pages/login.html");
    }
});

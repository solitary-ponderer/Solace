
/*
 * SOLACE - Supabase Client
 * Initializes one shared Supabase client.
 */

let supabaseClient = null;
let supabaseInitialization = null;

async function initializeSupabase() {

    // Return the existing client if already initialized
    if (supabaseClient) {
        return supabaseClient;
    }

    // Prevent multiple simultaneous initialization requests
    if (supabaseInitialization) {
        return supabaseInitialization;
    }

    supabaseInitialization = (async () => {

        try {
            const response = await fetch("/api/config");

            if (!response.ok) {
                throw new Error(
                    `Failed to fetch Supabase configuration: ${response.status}`
                );
            }

            const config = await response.json();

            if (!config.supabaseUrl || !config.supabasePublishableKey) {
                throw new Error("Supabase configuration is incomplete.");
            }

            supabaseClient = window.supabase.createClient(
                config.supabaseUrl,
                config.supabasePublishableKey
            );

            console.log("SOLACE Supabase client initialized.");

            return supabaseClient;

        } catch (error) {
            console.error("SUPABASE INITIALIZATION ERROR:", error);
            throw error;
        }

    })();

    try {
        return await supabaseInitialization;
    } catch (error) {
        supabaseInitialization = null;
        throw error;
    }
}


/*
 * SOLACE - Frontend Supabase Client
 * Initialises and provides the shared Supabase client.
 */

let supabaseClient = null;

// Initialise Supabase using public configuration
async function initializeSupabase() {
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
}


/*
 * SOLACE - Backend Supabase Client
 * Initialises the privileged server-side Supabase client.
 */

const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables!");
}

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;

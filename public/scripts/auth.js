/*
 * SOLACE - Authentication
 * Handles user registration, login and session management.
 */

// =========================================
// DISPLAY AUTHENTICATION MESSAGES
// =========================================

function showMessage(message, type = "error") {
    const messageElement = document.getElementById("auth-message");

    if (!messageElement) return;

    messageElement.textContent = message;

    messageElement.style.color =
        type === "success" ? "#91A9CE" : "#FF9999";
}


// =========================================
// USER REGISTRATION
// =========================================

async function handleRegistration(event) {
    event.preventDefault();

    if (!supabaseClient) {
        showMessage("Authentication is not ready. Please refresh.");
        return;
    }

    const displayName = document
        .getElementById("display-name")
        .value.trim();

    const email = document
        .getElementById("email")
        .value.trim();

    const password = document
        .getElementById("password")
        .value;

    const confirmPassword = document
        .getElementById("confirm-password")
        .value;

    const registerButton = document.getElementById("register-button");

    // Validate password confirmation
    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    if (password.length < 8) {
        showMessage("Password must contain at least 8 characters.");
        return;
    }

    try {
        registerButton.disabled = true;
        registerButton.textContent = "Creating account...";

        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                data: {
                    display_name: displayName
                }
            }
        });

        if (error) throw error;

        console.log("REGISTRATION SUCCESS:", data.user?.id);

        // If Supabase creates an active session, go to the dashboard
        if (data.session) {
            window.location.replace("/");
            return;
        }

        // If email confirmation is required, ask the user to verify
        showMessage(
            "Account created! Please check your email to verify it.",
            "success"
        );

        document.getElementById("register-form").reset();

    } catch (error) {
        console.error("REGISTRATION ERROR:", error);
        showMessage(error.message);

    } finally {
        registerButton.disabled = false;
        registerButton.textContent = "Create account";
    }
}


// =========================================
// USER LOGIN
// =========================================

async function handleLogin(event) {
    event.preventDefault();

    if (!supabaseClient) {
        showMessage("Authentication is not ready. Please refresh.");
        return;
    }

    const email = document
        .getElementById("email")
        .value.trim();

    const password = document
        .getElementById("password")
        .value;

    const loginButton = document.getElementById("login-button");

    try {
        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        console.log("LOGIN SUCCESS:", data.user?.id);

        showMessage(
            "Login successful! Welcome to SOLACE.",
            "success"
        );

        window.location.replace("/");

    } catch (error) {
        console.error("LOGIN ERROR:", error);
        console.error("ERROR MESSAGE:", error.message);

        showMessage(error.message);

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign in";
    }
}


// =========================================
// INITIALISE PAGE EVENTS
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    try {
        // Initialise the shared Supabase client
        await initializeSupabase();

        const loginForm = document.getElementById("login-form");
        const registerForm = document.getElementById("register-form");

        // Attach login handler
        if (loginForm) {
            loginForm.addEventListener("submit", handleLogin);
        }

        // Attach registration handler
        if (registerForm) {
            registerForm.addEventListener("submit", handleRegistration);
        }

    } catch (error) {
        console.error("AUTH INITIALIZATION ERROR:", error);

        showMessage(
            "Unable to connect to SOLACE. Please try again later."
        );
    }

});

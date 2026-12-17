
/*
 * SOLACE - Authentication
 * Handles modal loading, user registration, login and password recovery.
 */


// =========================================
// 01. AUTHENTICATION STATE
// =========================================

let authModalElement = null;


// =========================================
// 02. DISPLAY AUTHENTICATION MESSAGES
// =========================================

function showAuthMessage(formType, message, type = "error") {

    const messageElement = document.getElementById(
        `auth-${formType}-message`
    );

    if (!messageElement) return;

    messageElement.textContent = message;
    messageElement.className = `auth-message ${type}`;

}


// =========================================
// 03. CLEAR AUTHENTICATION MESSAGES
// =========================================

function clearAuthMessages() {

    document.querySelectorAll(".auth-message").forEach((element) => {
        element.textContent = "";
        element.className = "auth-message";
    });

}


// =========================================
// 04. SWITCH AUTHENTICATION TABS
// =========================================

function switchAuthMode(mode) {

    const isLogin = mode === "login";

    const loginTab = document.getElementById("auth-login-tab");
    const registerTab = document.getElementById("auth-register-tab");

    const loginPanel = document.getElementById("auth-login-panel");
    const registerPanel = document.getElementById("auth-register-panel");

    const heading = document.getElementById("auth-modal-title");
    const description = document.getElementById("auth-modal-description");

    if (!loginTab || !registerTab || !loginPanel || !registerPanel) {
        return;
    }

    // Update active tab styling
    loginTab.classList.toggle("active", isLogin);
    registerTab.classList.toggle("active", !isLogin);

    // Update accessibility attributes
    loginTab.setAttribute("aria-selected", String(isLogin));
    registerTab.setAttribute("aria-selected", String(!isLogin));

    // Switch form panels
    loginPanel.hidden = !isLogin;
    registerPanel.hidden = isLogin;

    // Update modal heading
    heading.textContent = isLogin
        ? "Welcome back"
        : "Create your account";

    description.textContent = isLogin
        ? "Pick up where you left off."
        : "Your little space to feel less alone.";

    clearAuthMessages();

}


// =========================================
// 05. OPEN AUTHENTICATION MODAL
// =========================================

function openAuthModal(mode = "login") {

    if (!authModalElement) return;

    switchAuthMode(mode);

    authModalElement.classList.add("is-open");
    authModalElement.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    const firstInput = document.querySelector(
        mode === "login"
            ? "#auth-login-email"
            : "#auth-register-name"
    );

    if (firstInput) {
        setTimeout(() => firstInput.focus(), 100);
    }

}


// =========================================
// 06. CLOSE AUTHENTICATION MODAL
// =========================================

function closeAuthModal() {

    if (!authModalElement) return;

    authModalElement.classList.remove("is-open");
    authModalElement.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

    clearAuthMessages();

}


// =========================================
// 07. PASSWORD VISIBILITY TOGGLES
// =========================================

function initialisePasswordToggles() {

    document.querySelectorAll(".password-toggle").forEach((button) => {

        button.addEventListener("click", () => {

            const targetId = button.dataset.target;
            const passwordInput = document.getElementById(targetId);

            if (!passwordInput) return;

            const isPasswordHidden = passwordInput.type === "password";

            passwordInput.type = isPasswordHidden ? "text" : "password";

            button.setAttribute(
                "aria-label",
                isPasswordHidden ? "Hide password" : "Show password"
            );

            button.setAttribute(
                "aria-pressed",
                String(isPasswordHidden)
            );

            button.innerHTML = isPasswordHidden
                ? `
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path
                            d="M3 3L21 21"
                            stroke="currentColor"
                            stroke-width="1.7"
                            stroke-linecap="round"
                        />
                        <path
                            d="M10.6 10.6A2 2 0 0 0 13.4 13.4"
                            stroke="currentColor"
                            stroke-width="1.7"
                            stroke-linecap="round"
                        />
                        <path
                            d="M9.9 5.2A10.5 10.5 0 0 1 12 5
                               C18.5 5 22 12 22 12
                               S20.5 15 17.8 17.1"
                            stroke="currentColor"
                            stroke-width="1.7"
                            stroke-linecap="round"
                        />
                        <path
                            d="M6.2 6.2C3.5 8.1 2 12 2 12
                               S5.5 19 12 19
                               C13.5 19 14.8 18.7 16 18"
                            stroke="currentColor"
                            stroke-width="1.7"
                            stroke-linecap="round"
                        />
                    </svg>
                `
                : `
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path
                            d="M2 12S5.5 5 12 5S22 12 22 12
                               S18.5 19 12 19S2 12 2 12Z"
                            stroke="currentColor"
                            stroke-width="1.7"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        />
                        <circle
                            cx="12"
                            cy="12"
                            r="3"
                            stroke="currentColor"
                            stroke-width="1.7"
                        />
                    </svg>
                `;

        });

    });

}


// =========================================
// 08. LOAD AUTHENTICATION COMPONENT
// =========================================

async function loadAuthModal() {

    const response = await fetch("/components/auth-modal.html");

    if (!response.ok) {
        throw new Error("Unable to load authentication component.");
    }

    const html = await response.text();

    const container = document.getElementById("auth-modal-root");

    if (!container) {
        throw new Error("Authentication component container not found.");
    }

    container.innerHTML = html;

    // Initialise password visibility buttons
    initialisePasswordToggles();

    authModalElement = document.getElementById("auth-modal");

    // Authentication tabs
    document.querySelectorAll("[data-auth-mode]").forEach((button) => {

        button.addEventListener("click", () => {
            switchAuthMode(button.dataset.authMode);
        });

    });

    // Close button
    document.getElementById("auth-close").addEventListener(
        "click",
        closeAuthModal
    );

    // Close when clicking outside the modal
    authModalElement.addEventListener("click", (event) => {

        if (event.target === authModalElement) {
            closeAuthModal();
        }

    });

    // Keyboard close
    document.addEventListener("keydown", (event) => {

        if (
            event.key === "Escape" &&
            authModalElement.classList.contains("is-open")
        ) {
            closeAuthModal();
        }

    });

    // Login and registration forms
    document
        .getElementById("auth-login-form")
        .addEventListener("submit", handleLogin);

    document
        .getElementById("auth-register-form")
        .addEventListener("submit", handleRegistration);

    // Password recovery
    document
        .getElementById("auth-forgot-password")
        .addEventListener("click", handlePasswordRecovery);

}


// =========================================
// 09. USER REGISTRATION
// =========================================

async function handleRegistration(event) {

    event.preventDefault();

    // Store form reference before asynchronous operations
    const registerForm = event.currentTarget;

    const registerButton = registerForm.querySelector(
        ".auth-submit"
    );

    const displayName = document
        .getElementById("auth-register-name")
        .value.trim();

    const email = document
        .getElementById("auth-register-email")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("auth-register-password")
        .value;

    const confirmPassword = document
        .getElementById("auth-register-confirm-password")
        .value;

    clearAuthMessages();

    if (!supabaseClient) {
        showAuthMessage("register", "Authentication is not ready. Please try again.");
        return;
    }

    if (!displayName) {
        showAuthMessage("register", "Please enter your name.");
        return;
    }

    if (password.length < 8) {
        showAuthMessage(
            "register",
            "Password must contain at least 8 characters."
        );
        return;
    }

    if (password !== confirmPassword) {
        showAuthMessage("register", "Passwords do not match.");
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

        if (data.session) {

            showAuthMessage(
                "register",
                "Account created successfully!",
                "success"
            );

            closeAuthModal();

            return;
        }

        showAuthMessage(
            "register",
            "Account created! Please check your email to verify it.",
            "success"
        );

        // Reset using the stored form reference
        registerForm.reset();

    } catch (error) {

        console.error("REGISTRATION ERROR:", error);

        showAuthMessage(
            "register",
            error.message || "Unable to create your account."
        );

    } finally {

        registerButton.disabled = false;
        registerButton.textContent = "Create account";

    }

}


// =========================================
// 10. USER LOGIN
// =========================================

async function handleLogin(event) {

    event.preventDefault();

    const loginButton = event.currentTarget.querySelector(
        ".auth-submit"
    );

    const email = document
        .getElementById("auth-login-email")
        .value.trim()
        .toLowerCase();

    const password = document
        .getElementById("auth-login-password")
        .value;

    clearAuthMessages();

    if (!supabaseClient) {
        showAuthMessage("login", "Authentication is not ready. Please try again.");
        return;
    }

    if (!email || !password) {
        showAuthMessage("login", "Please enter your email and password.");
        return;
    }

    try {

        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        const { data, error } = await supabaseClient.auth.signInWithPassword({

            email,
            password

        });

        if (error) throw error;

        console.log("LOGIN SUCCESS:", data.user?.id);

        closeAuthModal();

    } catch (error) {

        console.error("LOGIN ERROR:", error);

        showAuthMessage(
            "login",
            error.message || "Unable to sign in. Please try again."
        );

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Log in";

    }

}


// =========================================
// 11. PASSWORD RECOVERY
// =========================================

async function handlePasswordRecovery() {

    if (!supabaseClient) {
        showAuthMessage("login", "Authentication is not ready. Please try again.");
        return;
    }

    const email = document
        .getElementById("auth-login-email")
        .value.trim()
        .toLowerCase();

    if (!email) {
        showAuthMessage(
            "login",
            "Enter your email address first."
        );
        return;
    }

    const recoveryButton = document.getElementById(
        "auth-forgot-password"
    );

    try {

        recoveryButton.disabled = true;

        const { error } = await supabaseClient.auth.resetPasswordForEmail(
            email,
            {
                redirectTo: `${window.location.origin}/`
            }
        );

        if (error) throw error;

        showAuthMessage(
            "login",
            "If an account exists for this email, a password reset link will be sent.",
            "success"
        );

    } catch (error) {

        console.error("PASSWORD RECOVERY ERROR:", error);

        showAuthMessage(
            "login",
            error.message || "Unable to send the recovery email."
        );

    } finally {

        recoveryButton.disabled = false;

    }

}


// =========================================
// 12. CONNECT AUTHENTICATION BUTTONS
// =========================================

function initialiseAuthTriggers() {

    const triggers = [

        {
            id: "auth-open-login",
            mode: "login"
        },

        {
            id: "auth-open-register",
            mode: "register"
        },

        {
            id: "guest-login-link",
            mode: "login"
        },

        {
            id: "guest-register-link",
            mode: "register"
        }

    ];

    triggers.forEach(({ id, mode }) => {

        const button = document.getElementById(id);

        if (!button) return;

        button.addEventListener("click", (event) => {

            event.preventDefault();

            openAuthModal(mode);

        });

    });

}


// =========================================
// 13. INITIALISE AUTHENTICATION
// =========================================

document.addEventListener("DOMContentLoaded", async () => {

    try {

        await initializeSupabase();

        await loadAuthModal();

        initialiseAuthTriggers();

        console.log("SOLACE authentication modal initialised.");

    } catch (error) {

        console.error("AUTHENTICATION INITIALIZATION ERROR:", error);

    }

});


/*
 * SOLACE - Profile Menu
 * Handles profile dropdown, global theme switching and logout.
 */

document.addEventListener("DOMContentLoaded", () => {

    const profileButton = document.getElementById("profile-button");
    const profileDropdown = document.getElementById("profile-dropdown");

    const lightButton = document.getElementById("light-theme-button");
    const darkButton = document.getElementById("dark-theme-button");

    const logoutButton = document.getElementById("logout-button");


    // =========================================
    // THEME MANAGEMENT
    // =========================================

    // Apply and save the selected theme
    function applyTheme(theme) {

        if (theme !== "light" && theme !== "dark") {
            theme = "dark";
        }

        document.documentElement.setAttribute("data-theme", theme);

        localStorage.setItem("solace-theme", theme);

        // Update active state of theme buttons
        lightButton?.classList.toggle("active", theme === "light");
        darkButton?.classList.toggle("active", theme === "dark");

        console.log(`SOLACE theme changed to ${theme}.`);
    }


    // Load the saved theme, defaulting to dark mode
    const savedTheme = localStorage.getItem("solace-theme") || "dark";

    applyTheme(savedTheme);


    // =========================================
    // THEME SWITCHING
    // Accessible to guests and authenticated users
    // =========================================

    lightButton?.addEventListener("click", () => {
        applyTheme("light");
    });

    darkButton?.addEventListener("click", () => {
        applyTheme("dark");
    });


    // =========================================
    // PROFILE DROPDOWN
    // =========================================

    // Open and close profile dropdown
    profileButton?.addEventListener("click", () => {

        if (!profileDropdown) return;

        const isOpen = !profileDropdown.hidden;

        profileDropdown.hidden = isOpen;

        profileButton.setAttribute("aria-expanded", String(!isOpen));

    });


    // Close dropdown when clicking outside
    document.addEventListener("click", (event) => {

        if (
            profileDropdown &&
            !profileDropdown.hidden &&
            !event.target.closest("#profile-container")
        ) {

            profileDropdown.hidden = true;

            profileButton?.setAttribute("aria-expanded", "false");

        }

    });


    // Close dropdown with Escape
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape" && profileDropdown) {

            profileDropdown.hidden = true;

            profileButton?.setAttribute("aria-expanded", "false");

        }

    });


    // =========================================
    // LOGOUT
    // =========================================

    // Logout through Supabase
    logoutButton?.addEventListener("click", async () => {

        try {

            logoutButton.disabled = true;
            logoutButton.textContent = "Logging out...";

            const client = await initializeSupabase();

            const { error } = await client.auth.signOut();

            if (error) {
                throw error;
            }

            window.location.replace("/");

        } catch (error) {

            console.error("LOGOUT ERROR:", error);

            alert("Unable to log out. Please try again.");

            logoutButton.disabled = false;
            logoutButton.innerHTML = "<span>↪</span> Log out";

        }

    });

});

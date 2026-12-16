
/*
 * SOLACE - Profile Menu
 * Handles profile dropdown, theme switching and logout.
 */

document.addEventListener("DOMContentLoaded", () => {

    const profileButton = document.getElementById("profile-button");
    const profileDropdown = document.getElementById("profile-dropdown");

    const themeToggle = document.getElementById("theme-toggle");
    const themeToggleThumb = themeToggle?.querySelector(".theme-toggle-thumb");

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

        // Update the theme toggle appearance
        if (themeToggle) {
            const isLightTheme = theme === "light";

            themeToggle.setAttribute("aria-checked", String(isLightTheme));

            themeToggle.setAttribute(
                "aria-label",
                isLightTheme
                    ? "Switch to dark theme"
                    : "Switch to light theme"
            );
        }

        // Update the icon inside the toggle
        if (themeToggleThumb) {
            themeToggleThumb.textContent =
                theme === "light" ? "☀" : "☾";
        }

        console.log(`SOLACE theme changed to ${theme}.`);
    }


    // Load the saved theme, defaulting to dark mode
    const savedTheme = localStorage.getItem("solace-theme");

    applyTheme(savedTheme === "light" ? "light" : "dark");


    // =========================================
    // THEME SWITCHING
    // Accessible to guests and authenticated users
    // =========================================

    themeToggle?.addEventListener("click", () => {

        const currentTheme =
            document.documentElement.getAttribute("data-theme") || "dark";

        const newTheme =
            currentTheme === "dark" ? "light" : "dark";

        applyTheme(newTheme);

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


    // Close the dropdown
    function closeProfileDropdown() {

        if (!profileDropdown) return;

        profileDropdown.hidden = true;

        profileButton?.setAttribute("aria-expanded", "false");

    }


    // Close dropdown when clicking outside
    document.addEventListener("click", (event) => {

        if (
            profileDropdown &&
            !profileDropdown.hidden &&
            !event.target.closest("#profile-container")
        ) {

            closeProfileDropdown();

        }

    });


    // Close dropdown with Escape
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape" && profileDropdown) {

            closeProfileDropdown();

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

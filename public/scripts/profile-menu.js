/*
 * SOLACE - Profile Menu
 * Handles profile dropdown, theme switching and logout.
 */

document.addEventListener("DOMContentLoaded", () => {

    const profileButton = document.getElementById("profile-button");
    const profileDropdown = document.getElementById("profile-dropdown");

    const lightButton = document.getElementById("light-theme-button");
    const darkButton = document.getElementById("dark-theme-button");

    const logoutButton = document.getElementById("logout-button");

    // Apply and save the selected theme
    function applyTheme(theme) {

        if (theme !== "light" && theme !== "dark") {
            theme = "light";
        }

        document.documentElement.setAttribute("data-theme", theme);

        localStorage.setItem("solace-theme", theme);

        lightButton?.classList.toggle("active", theme === "light");
        darkButton?.classList.toggle("active", theme === "dark");

        console.log(`SOLACE theme changed to ${theme}.`);
    }

    // Load the saved theme, defaulting to light mode
    const savedTheme = localStorage.getItem("solace-theme") || "light";
    applyTheme(savedTheme);


    // Open and close profile dropdown
    profileButton?.addEventListener("click", () => {

        const isOpen = !profileDropdown.hidden;

        profileDropdown.hidden = isOpen;
        profileButton.setAttribute("aria-expanded", String(!isOpen));

    });


    // Switch themes
    lightButton?.addEventListener("click", () => {
        applyTheme("light");
    });

    darkButton?.addEventListener("click", () => {
        applyTheme("dark");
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

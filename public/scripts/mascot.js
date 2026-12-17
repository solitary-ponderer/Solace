
/*
 * SOLACE - Mascot Switcher
 * Handles switching between Milo and Mimi.
 */


// =========================================
// MASCOT CONFIGURATION
// =========================================

const mascots = [
    {
        name: "Milo",
        src: "/assets/mascots/milo.png",
        alt: "Milo, your SOLACE companion"
    },
    {
        name: "Mimi",
        src: "/assets/mascots/mimi.png",
        alt: "Mimi, your SOLACE companion"
    }
];


// =========================================
// MASCOT INITIALISATION
// =========================================

document.addEventListener("DOMContentLoaded", () => {

    const mascotImage = document.getElementById("dashboard-mascot");
    const switchButton = document.getElementById("switch-mascot");

    if (!mascotImage || !switchButton) return;

    let currentMascot = 0;


    // =====================================
    // PRELOAD MASCOT IMAGES
    // =====================================

    mascots.forEach((mascot) => {
        const image = new Image();
        image.src = mascot.src;
    });


    // =====================================
    // SWITCH MASCOT
    // =====================================

    switchButton.addEventListener("click", () => {

        currentMascot = (currentMascot + 1) % mascots.length;

        const selectedMascot = mascots[currentMascot];

        mascotImage.style.opacity = "0";

        window.setTimeout(() => {

            mascotImage.src = selectedMascot.src;
            mascotImage.alt = selectedMascot.alt;

            mascotImage.onload = () => {
                mascotImage.style.opacity = "1";
            };

        }, 150);

    });

});

/* Load the signed-in user's saved avatar for the dashboard account button. */

const ACCOUNT_AVATAR_IDS = new Set([
    "avatar_01", "avatar_02", "avatar_03", "avatar_04", "avatar_05"
]);

let accountAvatarRequest = 0;

document.addEventListener("solace:auth-changed", async event => {
    const requestId = ++accountAvatarRequest;
    const session = event.detail?.session;
    const button = document.getElementById("profile-button");
    const image = button?.querySelector("img");
    const fallback = button?.querySelector("[data-avatar-fallback]");
    if (!button || !image || !fallback) return;

    fallback.textContent = (session?.user?.user_metadata?.display_name || "U").trim().charAt(0).toUpperCase() || "U";
    image.hidden = true;
    fallback.hidden = false;

    if (!session?.user?.id) return;

    try {
        const client = await initializeSupabase();
        const { data, error } = await client
            .from("profiles")
            .select("avatar_id")
            .eq("id", session.user.id)
            .maybeSingle();

        if (error) throw error;
        if (requestId !== accountAvatarRequest) return;

        const avatarId = ACCOUNT_AVATAR_IDS.has(data?.avatar_id)
            ? data.avatar_id
            : "avatar_01";
        image.onerror = () => { image.hidden = true; fallback.hidden = false; };
        image.onload = () => { image.hidden = false; fallback.hidden = true; };
        image.src = `/assets/avatars/${avatarId}.png`;
    } catch (error) {
        console.error("ACCOUNT AVATAR LOAD ERROR:", error);
    }
});

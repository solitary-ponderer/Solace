/* Shared Recent Chats row and action-menu rendering for SOLACE. */
(function () {

    function closeSiblingMenus(entry) {
        entry.parentElement?.querySelectorAll(".conversation-actions-menu").forEach(menu => {
            menu.hidden = true;
            menu.previousElementSibling?.setAttribute("aria-expanded", "false");
        });
    }


    document.addEventListener("click", event => {
        if (event.target.closest(".conversation-entry")) {
            return;
        }
        document.querySelectorAll(".conversation-actions-menu").forEach(menu => {
            menu.hidden = true;
            menu.previousElementSibling?.setAttribute("aria-expanded", "false");
        });
    });

    document.addEventListener("keydown", event => {
        if (event.key !== "Escape") {
            return;
        }
        document.querySelectorAll(".conversation-actions-menu:not([hidden])").forEach(menu => {
            menu.hidden = true;
            menu.previousElementSibling?.setAttribute("aria-expanded", "false");
        });
    });


    function createConversationEntry({
        conversation,
        href = null,
        onOpen = null,
        onRename,
        onDelete,
        active = false
    }) {

        const entry = document.createElement("div");
        entry.className = "conversation-entry";

        const openControl = href
            ? document.createElement("a")
            : document.createElement("button");
        openControl.className = "conversation-item";
        openControl.textContent = conversation.title || "Conversation";
        openControl.title = conversation.title || "Conversation";

        if (href) {
            openControl.href = href;
        } else {
            openControl.type = "button";
            openControl.dataset.conversationId = conversation.id;
            openControl.addEventListener("click", () => onOpen?.(conversation.id));
        }

        if (active) {
            openControl.classList.add("active");
            openControl.setAttribute("aria-current", "true");
        }

        const actions = document.createElement("div");
        actions.className = "conversation-actions";

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "conversation-menu-toggle";
        toggle.textContent = "⋯";
        toggle.setAttribute("aria-label", `Actions for ${conversation.title || "conversation"}`);
        toggle.setAttribute("aria-haspopup", "menu");
        toggle.setAttribute("aria-expanded", "false");

        const menu = document.createElement("div");
        menu.className = "conversation-actions-menu";
        menu.setAttribute("role", "menu");
        menu.hidden = true;

        const makeAction = (label, className, callback) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = className;
            button.setAttribute("role", "menuitem");
            button.textContent = label;
            button.addEventListener("click", async () => {
                menu.hidden = true;
                toggle.setAttribute("aria-expanded", "false");
                await callback?.(conversation);
            });
            return button;
        };

        menu.append(
            makeAction("Rename", "conversation-rename-action", onRename),
            makeAction("Delete", "conversation-delete-action", onDelete)
        );

        toggle.addEventListener("click", event => {
            event.stopPropagation();
            const shouldOpen = menu.hidden;
            closeSiblingMenus(entry);
            menu.hidden = !shouldOpen;
            toggle.setAttribute("aria-expanded", String(shouldOpen));
        });

        menu.addEventListener("click", event => event.stopPropagation());

        actions.append(toggle, menu);
        entry.append(openControl, actions);
        return entry;

    }


    window.SolaceConversationMenu = { createConversationEntry };

})();

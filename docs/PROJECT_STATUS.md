
# SOLACE | Project Status

Last updated: 18 December 2026

## 1. Project Overview

SOLACE is an AI-powered emotional support companion.

Tagline: "A little less alone."

Repository:
https://github.com/solitary-ponderer/Solace.git

Production deployment:
https://solace-amber-xi.vercel.app/

Local project path:
D:\Projects\Solace

Primary objective:
Build a functional, personalised AI companion that adapts its communication style and support approach according to individual user profiles.

## 2. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | Supabase |
| Authentication | Supabase Auth |
| AI | Google Gemini |
| Deployment | Vercel |
| Version control | GitHub |

## 3. Completed Work

### Backend
- Express backend established.
- Root server.js configured.
- Environment variable handling implemented.
- Supabase server configuration established.
- Gemini SDK configuration established.
- API health endpoint implemented.
- Public frontend configuration endpoint implemented.
- Chat API route implemented.
- Supabase authentication verification implemented in chat route.
- User profile retrieval implemented.
- Onboarding completion verification implemented.
- Date of birth is read from the authenticated profile on every chat request and used on the backend to calculate current age, including birthday cutoffs.
- The backend enforces the minimum age of 13 for chat requests.
- Gemini receives the calculated integer age in profile context; the stored date of birth is excluded from the system instruction and redacted from current and prior conversation text before requests are sent.
- No database `age` column is used or required; `date_of_birth` remains the stored field.
- AI Temperament Engine implemented in `server/routes/chat.js` with explicit behavioral mappings for conversational style, interests, support preferences, and avoid preferences.
- Multi-select styles and support approaches are combined with rules for common conflicts, including `Calm` with `Energetic`, `Mature` with `Casual`, and `Just listen` with `Practical advice`.
- Preference instructions follow safety and emotional-context precedence; interests are contextual, and preference lists do not override safety guidance.
- Mocked verification covered all supported preference values, combined selections, empty/invalid selections, safety precedence, and the age-without-DOB Gemini request context. Real Gemini response quality still needs evaluation.
- Authenticated chat endpoints support conversation listing, loading, creation, and continuation with explicit `conversations.user_id` ownership checks.
- The `conversations.title_manually_edited` marker was verified using a read-only query with the server-side Supabase client; no schema changes were made by this implementation.
- Chat messages and Gemini replies are persisted in `public.messages`; conversation activity is updated in `public.conversations.updated_at`.
- New conversations initially use the first user message as a temporary title. After each of the first three user messages receives a saved assistant response, Gemini generates or refines a concise title from the redacted conversation transcript. Compare-and-set checks and a `title_manually_edited` marker prevent stale automatic titles from replacing newer or manually renamed titles.
- Title generation is isolated from support-response generation; failures are logged and leave the current title and successful chat response intact. Both recent-chat sidebars display titles read from the authenticated conversation list endpoint and offer rename and delete actions.
- Authenticated, ownership-checked conversation routes support manual renaming and deletion. Manual renames persist the `title_manually_edited` marker; conversation deletion relies on the verified `messages_conversation_id_fkey` `ON DELETE CASCADE` relationship.
- Gemini context is loaded from the selected conversation's database messages; client-supplied conversation history is ignored.
- Assistant replies use a structured Gemini generation containing `reply` and an optional allowlisted `user_message_reaction`. If structured output fails, a reply-only generation preserves the normal response. Automatic reactions are saved on the user message's `reaction` column; user-selected reactions are stored independently in `user_reaction`.
- Both reaction fields are returned when loading an owned conversation, so reactions restore after refresh and conversation switching. Authenticated manual reaction updates validate the allowlist and verify ownership of the message's conversation before writing.
- The AI Temperament Engine instructs SOLACE to use emojis naturally and occasionally according to conversational style, with restrained use for calm or mature preferences and strict emotional-safety precedence.
- Mocked chat tests cover selective and repeated automatic reactions, invalid values, persistence and restoration, manual reaction changes/removal, automatic/manual separation, reaction write failures, and authentication and ownership checks.
- Partial failures report whether the user message and assistant reply were saved; empty conversations created for a failed first-message insert are cleaned up when possible.
- The authenticated conversation-list API reads `profiles.plan` through the server-side Supabase client and returns a normalized plan identifier and label for the account UI. Unknown or missing values safely resolve to `free`.
- Free-plan conversation creation is enforced atomically by the installed `conversations_enforce_plan_limit` database trigger (maximum two conversations). The chat API maps its `CONVERSATION_LIMIT_EXCEEDED` database exception to HTTP 409 with the stable `CONVERSATION_LIMIT_EXCEEDED` code; it does not trust a client-supplied plan or perform a race-prone count check.
- The chat account area and profile sidebar show the server-returned plan after loading. A bottom floating caution notice appears for the limit error only, with actions to manage conversations or open the minimal Plans placeholder. No payment processing or schema changes were added.
- Mocked chat tests cover authenticated plan retrieval, the two-conversation limit boundary, database error mapping, deletion releasing a conversation slot, and frontend notice behavior.
- Daily mood check-ins use the verified `public.daily_moods` table with its existing RLS enabled and table privileges limited to `service_role`; the frontend never accesses the table directly. Authenticated mood routes scope every lookup and upsert to `req.user.id`, validate the five mood values and IANA timezone, and derive the cycle date on the server.
- Mood cycles change at 6:00 AM in the browser's validated local timezone. The unique `(user_id, mood_date)` key is used to upsert the current selection, preserving previous cycle rows. The dashboard restores an existing cycle selection as a follow-up prompt, supports a non-persisting skip, and uses predefined acknowledgements for first, unchanged, and changed selections.
- Every chat-generation request retrieves the authenticated user's mood for the server-calculated current cycle. The AI Temperament Engine receives it as temporary self-reported context; mood is not treated as a diagnosis or crisis signal, and safety guidance and current user messages take precedence.
- Mocked mood tests cover 6:00 AM boundaries, timezone validation, DST and calendar rollovers, authenticated user scoping, loading and upserting, invalid inputs, chat mood context and privacy, dashboard restoration, acknowledgement selection, and skip behavior.
- User message and recent conversation history retrieved from Supabase are passed to Gemini.
- Basic per-user in-memory rate limiting implemented.

### Authentication
- Supabase authentication integrated.
- Login and registration implemented.
- Authentication modal implemented.
- Authentication state changes handled.
- Dashboard authentication state updated dynamically.
- Guest users can be directed through authentication before using chat.

### Onboarding
The onboarding process collects:

1. Preferred name.
2. Date of birth.
3. Conversational style.
4. Interests.
5. Preferred support approach.
6. Things SOLACE should avoid doing when the user is upset.

Preferences are stored in the Supabase profiles table.

### Dashboard
- Dashboard page implemented.
- Navigation and authentication controls implemented.
- Chat entry point implemented.
- Authenticated dashboard users receive a daily mood check-in based on their local 6:00 AM cycle. Saved selections restore without replaying the initial prompt; same-cycle changes update the existing row, and skip does not persist a selection.
- Theme switching implemented.
- User profile navigation initiated.

### Profile Management
- Responsive Profile Settings page implemented at `public/pages/profile.html`.
- Authenticated users can load and edit all six onboarding fields:
  - `display_name`: preferred name.
  - `date_of_birth`: date of birth.
  - `conversational_style`: one or more supported communication styles.
  - `interests`: one or more supported interests.
  - `support_preferences`: one or more preferred support approaches.
  - `avoid_preferences`: one or more approaches to avoid when the user is upset.
- Profile values use the existing onboarding option labels, array formats, and Supabase `profiles` fields.
- Five fixed account avatars are available as `avatar_01` through `avatar_05`, persisted in `profiles.avatar_id`. Existing profile rows default to `avatar_01`; the dashboard menu, chat sidebar, and profile settings load the signed-in user's saved choice. The profile selector shows neutral fallbacks until the five `/assets/avatars/*.png` files are added.
- The profile sidebar displays the current plan returned by the authenticated server API.
- Avatar updates use the existing authenticated Supabase client and profile ID ownership filter, retain RLS enforcement, and validate against the five supported IDs.
- Mocked avatar checks cover profile loading, selection and save, selection restoration after reload, unsupported IDs, and profile ownership mismatch.
- Profile validation runs before saving. Save feedback reports success only after the updated row and a fresh profile read match the submitted values; Cancel restores the currently loaded values.
- Supabase persistence has been verified: profile changes to all six fields remain saved after refreshing the Profile Settings page.
- The page checks the Supabase session before loading the profile and redirects signed-out users to the start page.
- Theme switching, mobile sidebar controls, and the existing urgent-support modal are available on the page.
- The profile sidebar loads the authenticated user's recent conversations from the chat API; selecting one opens that exact conversation in chat, while New conversation starts a fresh chat.
- Recent Chats menus on both the chat and profile pages support authenticated rename and confirmed deletion. Renames set `conversations.title_manually_edited`; deleting a conversation cascades to its messages.
- Profile avatars use a fixed five-option selection. PNG assets are expected in `public/assets/avatars/` and can be added separately.

### Chat Interface
- Chat page implemented.
- Sidebar implemented.
- Recent conversations are loaded from Supabase and can be opened from the sidebar.
- New conversation control clears the active conversation without creating an empty database row.
- Current conversation is restored after reload when it belongs to the signed-in user.
- Chat messages persist in Supabase and remain separated when switching conversations.
- Starter prompts implemented.
- Message composer implemented.
- Typing indicator implemented.
- Gemini context is retrieved from saved conversation messages on the backend.
- Each authenticated chat generation loads the user's current-cycle mood using the validated browser timezone and includes it in the system context as temporary, non-diagnostic information.
- Gemini responses integrated.
- Dark/light theme handling implemented.
- Mobile sidebar interactions implemented.

### Deployment
- Vercel deployment exists.
- GitHub repository connected to the project.
- Production deployment URL established.

## 4. Current AI Implementation

Main backend file:
server/routes/chat.js

The existing chat implementation:
- Authenticates the user.
- Retrieves profile preferences and date of birth from Supabase for each request, then calculates the user's current age on the backend.
- Builds a system instruction using `buildSystemInstruction(profile)` and actionable preference mappings for all four preference groups.
- Sends the system instruction, message and conversation history to Gemini, with the calculated age and without the stored date of birth.

The temperament engine uses a single Gemini model. It normalizes supported preference selections, combines potentially conflicting style/support choices, and applies avoid preferences under the safety and emotional-context rules.

## 5. Immediate Development Priorities

### Priority 1: AI Evaluation and Testing

Evaluate the implemented temperament engine with real Gemini responses and authenticated profile data.

Cover:

- Everyday stress, loneliness, academic pressure, friendship problems, motivation, and casual conversation.
- Interest relevance, unclear messages, crisis-related scenarios, and preference adaptation.
- Identical prompts across distinct user profiles, confirming style and support differences while retaining safety behavior.

Do not train a separate model for each user.

### Priority 2: Demo Video

Proposed demonstration:

1. Register User A with calm and mature preferences.
2. Demonstrate User A's personalised response.
3. Register User B with energetic and whimsical preferences.
4. Demonstrate User B's personalised response.
5. Send the same message to both users.
6. Compare the responses.
7. Explain how Supabase profile data influences Gemini's system instruction.

The demo must demonstrate actual working personalisation, not fabricated or hardcoded responses.

## 6. Future Development

Potential future features:

- Improved AI context management.
- User feedback and response evaluation.
- More robust rate limiting.
- Better crisis detection and escalation.
- Improved profile management.
- Anonymous social interaction features.
- Mini-games and group interactions.
- Further AI evaluation and testing.

These are future possibilities, not necessarily completed features.

## 7. Known Limitations

- Live end-to-end message writes against Supabase were not exercised; persistence flow was verified with mocked Supabase and Gemini clients. Read-only access to both new tables was confirmed.
- Daily mood API and dashboard persistence were verified with mocked Supabase clients; a live authenticated mood write, timezone transition, and Gemini response using saved mood remain integration checks.
- In-memory rate limiting is not suitable for distributed production deployment.
- Profile picture upload is not implemented; no existing upload flow or Storage integration was found in the inspected frontend files.
- AI temperament needs systematic testing.
- AI safety and response quality require further evaluation.
- Production authentication and deployment settings need final verification.

## 8. Important Development Notes

- Do not expose API keys.
- Do not commit .env.
- Do not break existing authentication.
- Do not rewrite working chat functionality unnecessarily.
- Verify the actual database schema before changing queries.
- Keep the frontend architecture framework-free unless explicitly requested.
- Preserve the existing SOLACE visual identity.

## 9. Current Next Step

Evaluate the AI Temperament Engine with two distinct authenticated profiles and identical prompts, then prepare the hackathon demonstration.


# SOLACE | Project Instructions

## 1. Project Overview

SOLACE is an AI-powered emotional support companion.

Tagline: "A little less alone."

The goal is to create a personalised, approachable and emotionally supportive AI experience. SOLACE should feel like a companion that understands the user's communication preferences rather than a generic chatbot.

The project is being developed as a hackathon project, with an emphasis on demonstrating meaningful AI personalisation, a polished user experience and a functional backend.

## 2. Technology Stack

Frontend:
- HTML5
- CSS3
- Vanilla JavaScript

Backend:
- Node.js
- Express.js
- CommonJS modules

Database and Authentication:
- Supabase
- Supabase Auth
- Supabase PostgreSQL database
- Supabase Row Level Security (RLS)

AI:
- Google Gemini API
- Official @google/genai SDK

Deployment:
- Vercel
- GitHub

## 3. Project Architecture

Important project conventions:

- The Express entry point is server.js in the project root.
- Backend routes are inside server/routes/.
- Backend configuration files are inside server/config/.
- Frontend pages are inside public/pages/.
- Frontend stylesheets are inside public/styles/.
- Frontend JavaScript is inside public/scripts/.
- Reusable HTML components are inside public/components/.
- Static assets are inside public/assets/.

Do not assume a different directory structure.

Before modifying anything, inspect the actual repository and locate the relevant files.

## 4. Backend Architecture

The root server.js file:
- Configures Express.
- Configures CORS.
- Loads environment variables.
- Serves static frontend files.
- Mounts API routes.
- Exposes the Express application for Vercel.
- Starts the local server when executed directly.

Important routes:
- GET /api/health
- GET /api/config
- POST /api/chat

Chat route:
- Located at server/routes/chat.js.
- Authenticates requests using Supabase access tokens.
- Retrieves the authenticated user's profile.
- Checks onboarding completion.
- Constructs a system instruction for Gemini.
- Sends the user's message and conversation history to Gemini.
- Returns the generated response.

Supabase configuration:
- Located at server/config/supabase.js.
- Uses server-side credentials.
- Never expose privileged Supabase credentials to the browser.

Gemini configuration:
- Located at server/config/gemini.js.
- Uses the @google/genai SDK.
- API keys must remain on the backend.

## 5. User Profiles and Onboarding

SOLACE collects six important onboarding parameters:

1. Preferred display name.
2. Date of birth.
3. Conversational style.
4. Interests.
5. Preferred support approach.
6. Things SOLACE should avoid doing when the user is upset.

The profiles table contains the following expected fields:

- display_name
- date_of_birth
- conversational_style
- interests
- support_preferences
- avoid_preferences
- onboarding_completed
- updated_at

These fields are used to personalise the AI experience.

Always inspect the existing database queries and frontend implementation before changing field names or data formats.

Do not assume the database schema has been modified unless verified.

## 6. AI Personalisation: Core Project Feature

One of SOLACE's most important features is its personalised AI temperament system.

The objective is to make the same underlying Gemini model respond differently according to each user's profile.

Different users may prefer:
- Calm and mature communication.
- Energetic and whimsical communication.
- Gentle and reassuring communication.
- Direct and practical communication.
- Other combinations supported by onboarding.

Personalisation must also account for:
- User interests.
- Preferred support approaches.
- Communication preferences.
- Things the user dislikes during difficult conversations.

The backend should dynamically construct the Gemini system instruction using the authenticated user's profile.

The existing buildSystemInstruction(profile) function in server/routes/chat.js is the starting point.

Do not create separate AI models for different personalities unless explicitly requested.

The user's selected temperament establishes the default communication style. The emotional context of the current conversation should influence how that style is expressed.

For example:
- Casual conversations can be playful for a user who prefers playful communication.
- Serious emotional distress should receive appropriate empathy and attentiveness.
- Humour must never trivialise distress.
- Interests should be referenced naturally, not forced into every response.

## 7. AI Safety and Boundaries

SOLACE is an emotional support companion, not a replacement for a therapist, psychologist or emergency service.

The AI must:
- Avoid claiming to diagnose mental health conditions.
- Avoid presenting itself as a licensed professional.
- Respond empathetically and without judgment.
- Avoid false reassurance and fabricated information.
- Encourage appropriate professional help when needed.
- Provide appropriate crisis guidance when a user may be in immediate danger.
- Never allow personality preferences to override safety instructions.

Safety rules must remain consistent across all user temperaments.

## 8. Frontend Design System

Brand identity:
- Name: SOLACE
- Tagline: A little less alone.
- General aesthetic: Minimal, mature, calming and modern.
- Primary visual direction: Bluish navy theme.

Typography:
- Inter for body text.
- Manrope for headings and branding.
- DM Serif Display is used in selected chat design elements.

Mascot assets:
- public/assets/mascots/milo.png
- public/assets/mascots/mimi.png

Use the existing design system and assets whenever possible.

Do not introduce unnecessary visual styles, random gradients or unrelated design patterns.

## 9. Coding Rules

These rules are important.

1. Inspect existing files before editing.
2. Understand how the existing implementation works.
3. Preserve existing functionality.
4. Make targeted changes instead of rewriting entire files.
5. Preserve useful comments and existing naming conventions.
6. Do not remove working features without explicit permission.
7. Do not invent HTML IDs, CSS classes, database fields or API routes.
8. Check related files before changing shared functionality.
9. Avoid unnecessary dependencies.
10. Keep the code readable and maintainable.
11. Explain important changes.
12. Identify assumptions instead of presenting guesses as facts.

When asked to fix a bug:
- Identify the root cause.
- Explain the issue briefly.
- Implement the smallest appropriate fix.
- Check for regressions.

When asked to redesign a page:
- Inspect its HTML, CSS and JavaScript.
- Follow the supplied design reference.
- Avoid stacking contradictory CSS overrides.

## 10. Security Rules

Never:
- Commit .env files.
- Expose Gemini API keys.
- Expose Supabase secret keys.
- Put privileged credentials in frontend JavaScript.
- Disable authentication checks to make something work.
- Remove Row Level Security policies without a clear reason.

Use environment variables for secrets.

## 11. Development Workflow

Before implementing a major feature:

1. Inspect the relevant files.
2. Explain the proposed implementation.
3. Identify affected files.
4. Check dependencies and existing functionality.
5. Implement the changes.
6. Explain what changed.
7. Provide testing instructions.

Always check docs/PROJECT_STATUS.md before starting a new major task.

Update that file when significant project progress is made.

## 12. Important Project Preferences

- Prefer Vanilla JavaScript over introducing a frontend framework.
- Prefer Supabase's dashboard and visual tools when practical.
- Avoid unnecessary SQL complexity.
- Keep backend and database architecture manageable.
- Prioritise functionality, security and maintainability.
- Do not overengineer hackathon features.
- Do not replace existing working code simply because a different implementation is possible.

## 13. Git Practices

Use descriptive commit messages.

Prefer conventional commit prefixes such as:
- feat:
- fix:
- refactor:
- style:
- docs:
- chore:

Never stage or commit .env files or other secrets.

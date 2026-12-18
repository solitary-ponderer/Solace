&#x20;\<div align="center">

# SOLACE

### A little less alone.

**An AI-powered emotional support companion.**

A space to express, reflect, and reconnect with yourself.

\<br/>

\<a href="[https://solaceonlineai.vercel.app](https://solaceonlineai.vercel.app)">   \<img src="[https://img.shields.io/badge/EXPLORE_SOLACE-Visit_Live_Application-5279A8?style=for-the-badge](https://img.shields.io/badge/EXPLORE_SOLACE-Visit_Live_Application-5279A8?style=for-the-badge)" alt="Explore SOLACE"/> \</a> \<a href="[https://github.com/solitary-ponderer/Solace](https://github.com/solitary-ponderer/Solace)">   \<img src="[https://img.shields.io/badge/SOURCE_CODE-GitHub-20242D?style=for-the-badge&logo=github&logoColor=white](https://img.shields.io/badge/SOURCE_CODE-GitHub-20242D?style=for-the-badge\&logo=github\&logoColor=white)" alt="GitHub"/> \</a>

\<br/>\<br/>

\<img src="[https://img.shields.io/badge/STATUS-Active_Development-5279A8?style=flat-square](https://img.shields.io/badge/STATUS-Active_Development-5279A8?style=flat-square)"/> \<img src="[https://img.shields.io/badge/PLATFORM-Web-64748B?style=flat-square](https://img.shields.io/badge/PLATFORM-Web-64748B?style=flat-square)"/> \<img src="[https://img.shields.io/badge/LICENSE-MIT-64748B?style=flat-square](https://img.shields.io/badge/LICENSE-MIT-64748B?style=flat-square)"/>

\</div>

---

## 01 / The Idea

> Sometimes, people don't need an answer. They just need a space where they can talk.

SOLACE is built around this simple thought.

It is an AI-powered emotional support platform designed to provide users with a personalised, approachable space to express their thoughts and navigate moments of emotional difficulty.

Rather than treating every conversation the same way, SOLACE takes individual preferences into account, adapting its conversational approach to create a more comfortable experience.

**Not another chatbot. A little more personal.**

---

## 02 / What Makes SOLACE Different

\<table>
\<tr>
\<td width="50%" valign="top">

### ◈ Personalised Conversations

An AI companion that adapts its conversational tone and support approach to individual preferences.

\</td>
\<td width="50%" valign="top">

### ◈ A Profile That Understands You

Personalised onboarding that captures interests, communication preferences, and individual support needs.

\</td>
\</tr>
\<tr>
\<td width="50%" valign="top">

### ◈ Your Conversations, Your Space

Create and revisit conversations, manage chat history, and continue where you left off.

\</td>
\<td width="50%" valign="top">

### ◈ Daily Mood Check-ins

A space to record daily moods and reflect on emotional patterns over time.

\</td>
\</tr>
\<tr>
\<td width="50%" valign="top">

### ◈ Context-Aware AI

Relevant conversation history and profile preferences help shape more contextual responses.

\</td> \<td width="50%" valign="top">

### ◈ Built with Safety in Mind

Behavioural guidelines designed to encourage respectful, non-judgmental and responsible interactions.

\</td> \</tr> \</table>

---

## 03 / The Experience

SOLACE is designed around three principles:

| Principle   | What it means                                                             |
| :---------- | :------------------------------------------------------------------------ |
| Personal    | Conversations should reflect individual preferences.                      |
| Comfortable | The interface should feel approachable and uncomplicated.                 |
| Responsible | Emotional support requires thoughtful AI behaviour and clear limitations. |

---

## 04 / Technology

Built using a lightweight web stack with an AI-powered backend.

\<div align="center">

### FRONTEND

\<img src="[https://skillicons.dev/icons?i=html,css,js](https://skillicons.dev/icons?i=html,css,js)" alt="HTML CSS JavaScript"/>

### BACKEND

\<img src="[https://skillicons.dev/icons?i=nodejs,express](https://skillicons.dev/icons?i=nodejs,express)" alt="Node.js Express"/>

### DATABASE & AI

\<img src="[https://skillicons.dev/icons?i=supabase](https://skillicons.dev/icons?i=supabase)" alt="Supabase"/> \<img src="[https://img.shields.io/badge/Google_Gemini-AI_Integration-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white](https://img.shields.io/badge/Google_Gemini-AI_Integration-8E75B2?style=for-the-badge\&logo=googlegemini\&logoColor=white)" alt="Google Gemini"/>

### DEPLOYMENT

\<img src="[https://skillicons.dev/icons?i=vercel,github](https://skillicons.dev/icons?i=vercel,github)" alt="Vercel and GitHub"/>

\</div>

| Layer    | Technology            | Responsibility                      |
| :------- | :-------------------- | :---------------------------------- |
| Frontend | HTML, CSS, JavaScript | User interface and interactions     |
| Runtime  | Node.js               | Server-side execution               |
| Backend  | Express.js            | API endpoints and application logic |
| Database | Supabase              | Authentication and persistent data  |
| AI       | Google Gemini         | Conversational response generation  |
| Hosting  | Vercel                | Application deployment              |

---

## 05 / How It Works

The application follows a client-server architecture.

```mermaid
flowchart TD
    A["User"] --> B["SOLACE Web Interface"]
    B --> C["Express.js Backend"]
    C --> D["Authentication & User Context"]
    D --> E["Supabase"]
    C --> F["Conversation Context"]
    F --> G["Google Gemini API"]
    G --> H["Response Processing"]
    H --> E
    H --> B

    classDef frontend fill:#243B55,color:#fff,stroke:#5279A8
    classDef backend fill:#263445,color:#fff,stroke:#5279A8
    classDef ai fill:#37304F,color:#fff,stroke:#8E75B2
    classDef database fill:#173F42,color:#fff,stroke:#4C9B8C

    class A,B frontend
    class C,D,F,H backend
    class G ai
    class E database
```

1. The user interacts with SOLACE through the web interface.
2. The backend validates the request and handles authentication.
3. Relevant user preferences and conversation context are retrieved.
4. Google Gemini processes the contextual information and generates a response.
5. The response is processed and stored.
6. SOLACE displays the generated response in the conversation.

---

## 06 / Getting Started

Want to explore the project locally?

### Requirements

- Node.js 22 or later
- npm
- A Supabase project
- A Google Gemini API key

### Installation

**Clone the repository**

```bash
git clone https://github.com/solitary-ponderer/Solace.git
```

**Navigate into the project**

```bash
cd Solace
```

**Install dependencies**

```bash
npm install
```

**Configure environment variables**

Create a `.env` file in the project root and configure your credentials according to the server configuration.

```env
PORT=5000

FRONTEND_ORIGINS=http://localhost:5000

SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_supabase_secret_key

SOLACE_GEMINI_API_KEY=your_gemini_api_key
SOLACE_GEMINI_MODEL=your_supported_model
```

**Start the development server**

```bash
npm run dev
```

The application should now be accessible at:

```text
http://localhost:5000
```

---

## 07 / Security & Responsible AI

SOLACE handles conversations that may contain sensitive personal information. Security and responsible implementation are therefore important parts of the project.

Some of the key considerations include:

- Server-side handling of sensitive API credentials.
- Authentication and user-specific data access.
- Origin validation and request protection.
- Input validation and rate limiting.
- Responsible AI response handling.
- Clear boundaries around the capabilities of AI-generated support.

**A note on mental health:** SOLACE is not a medical application and does not replace professional therapy, diagnosis, treatment, or emergency assistance. AI-generated responses can be inaccurate. Users experiencing a crisis should seek qualified professional or emergency support.

---

## 08 / Development

SOLACE is an evolving project.

The focus is on improving the conversational experience, strengthening the backend, and developing features that make the platform more useful and reliable.

Future improvements may include:

- Enhanced conversational memory.
- More detailed mood insights.
- Improved AI safety and response evaluation.
- Expanded personalisation.
- Additional community-oriented experiences.

---

## 09 / Contributing

Interested in contributing to SOLACE?

Contributions, suggestions, and constructive feedback are welcome.

If you have an idea that could make SOLACE better, feel free to:

- Fork the repository.
- Explore the existing implementation.
- Develop your improvement.
- Submit a pull request.

You can also open an issue to report bugs or discuss potential improvements.

---

## 10 / Acknowledgements

Built with curiosity, experimentation, and the belief that technology can contribute to making emotional support more accessible.

\<div align="center">

### SOLACE

**A little less alone.**

\<br/>

Developed by **Arkonil Sarkar**

[GitHub](https://github.com/solitary-ponderer) · [Live Application](https://solaceonlineai.vercel.app) · [Repository](https://github.com/solitary-ponderer/Solace)

\<br/>

\<sub>Made with purpose. Built with code.\</sub>

\</div>

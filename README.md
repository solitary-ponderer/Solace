&#x20;\<div align="center">

# SOLACE

### A little less alone.

**An AI-powered emotional support companion.**

A space to express, reflect, and reconnect with yourself.

\<br/>

\<a href="[https://solaceonlineai.vercel.app](https://solaceonlineai.vercel.app)">
&#x20; \<img src="[https://img.shields.io/badge/EXPLORE_SOLACE-Visit_Live_Application-5279A8?style=for-the-badge](https://img.shields.io/badge/EXPLORE_SOLACE-Visit_Live_Application-5279A8?style=for-the-badge)" alt="Explore SOLACE"/>
\</a>
\<a href="[https://github.com/solitary-ponderer/Solace](https://github.com/solitary-ponderer/Solace)">
&#x20; \<img src="[https://img.shields.io/badge/SOURCE_CODE-GitHub-20242D?style=for-the-badge&logo=github&logoColor=white](https://img.shields.io/badge/SOURCE_CODE-GitHub-20242D?style=for-the-badge\&logo=github\&logoColor=white)" alt="GitHub"/>
\</a>

\<br/>\<br/>

\<img src="[https://img.shields.io/badge/STATUS-Active_Development-5279A8?style=flat-square](https://img.shields.io/badge/STATUS-Active_Development-5279A8?style=flat-square)"/>
\<img src="[https://img.shields.io/badge/PLATFORM-Web-64748B?style=flat-square](https://img.shields.io/badge/PLATFORM-Web-64748B?style=flat-square)"/>
\<img src="[https://img.shields.io/badge/LICENSE-MIT-64748B?style=flat-square](https://img.shields.io/badge/LICENSE-MIT-64748B?style=flat-square)"/>

\</div>

---

## 01 / The Idea

> Sometimes, people don't need an answer. They just need a space where they can talk.

SOLACE is an AI-powered emotional support platform designed to provide users with a personalised space to express their thoughts, reflect on their emotions, and navigate difficult moments.

Rather than treating every conversation the same way, SOLACE takes individual preferences into account, adapting its conversational approach to create a more comfortable experience.

**Not another chatbot. A little more personal.**

---

## 02 / Core Features

\<table> \<tr> \<td width="50%" valign="top">

### ◈ Personalised Conversations

An AI companion that adapts its conversational tone and support approach to individual preferences.

\</td> \<td width="50%" valign="top">

### ◈ Personalised Onboarding

A profile built around communication preferences, interests, and individual support needs.

\</td> \</tr> \<tr> \<td width="50%" valign="top">

### ◈ Conversation Management

Create, revisit, and manage conversations while maintaining continuity.

\</td> \<td width="50%" valign="top">

### ◈ Daily Mood Check-ins

Record daily moods and reflect on emotional experiences.

\</td> \</tr> \<tr> \<td width="50%" valign="top">

### ◈ Context-Aware AI

Relevant conversation history and user preferences help shape contextual responses.

\</td> \<td width="50%" valign="top">

### ◈ Responsible AI

Behavioural guidelines designed to encourage respectful and non-judgmental interactions.

\</td>
\</tr>
\</table>

---

## 03 / Technology Stack

\<div align="center">

**FRONTEND**

\<img src="[https://skillicons.dev/icons?i=html,css,js](https://skillicons.dev/icons?i=html,css,js)" alt="HTML CSS JavaScript"/>

**BACKEND**

\<img src="[https://skillicons.dev/icons?i=nodejs,express](https://skillicons.dev/icons?i=nodejs,express)" alt="Node.js Express"/>

**DATABASE & AI**

\<img src="[https://skillicons.dev/icons?i=supabase](https://skillicons.dev/icons?i=supabase)" alt="Supabase"/>
\<img src="[https://img.shields.io/badge/Google_Gemini-AI_Integration-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white](https://img.shields.io/badge/Google_Gemini-AI_Integration-8E75B2?style=for-the-badge\&logo=googlegemini\&logoColor=white)" alt="Google Gemini"/>

**DEPLOYMENT & VERSION CONTROL**

\<img src="[https://skillicons.dev/icons?i=vercel,github](https://skillicons.dev/icons?i=vercel,github)" alt="Vercel and GitHub"/>

\</div>

| Layer      | Technology            | Purpose                               |
| ---------- | --------------------- | ------------------------------------- |
| Frontend   | HTML, CSS, JavaScript | User interface                        |
| Runtime    | Node.js               | Server-side execution                 |
| Backend    | Express.js            | API and application logic             |
| Database   | Supabase              | Authentication and persistent storage |
| AI         | Google Gemini         | Conversational intelligence           |
| Deployment | Vercel                | Hosting and deployment                |

---

## 04 / System Architecture

SOLACE follows a client-server architecture connecting the web interface, backend services, database, and AI provider.

```mermaid
flowchart TD
    A["User"] --> B["SOLACE Web Interface"]
    B --> C["Express.js Backend"]
    C --> D["Authentication & User Context"]
    D <--> E["Supabase"]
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

### Request Lifecycle

1. The user interacts with SOLACE through the web interface.
2. The backend validates the request and handles authentication.
3. Relevant user preferences and conversation context are retrieved.
4. Google Gemini processes the contextual information and generates a response.
5. The response is processed and persisted.
6. SOLACE displays the generated response.

---

## 05 / Getting Started

### Prerequisites

- Node.js 22 or later
- npm
- A Supabase project
- A Google Gemini API key

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/solitary-ponderer/Solace.git
```

**2. Navigate into the project**

```bash
cd Solace
```

**3. Install dependencies**

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file in the project root.

```env
PORT=5000

FRONTEND_ORIGINS=http://localhost:5000

SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_supabase_secret_key

SOLACE_GEMINI_API_KEY=your_gemini_api_key
SOLACE_GEMINI_MODEL=your_supported_model
```

Make sure the variable names match your backend configuration.

**5. Start the development server**

```bash
npm run dev
```

The application should be accessible at:

`http://localhost:5000`

---

## 06 / Security & Responsible AI

SOLACE handles conversations that may contain sensitive personal information. Security and responsible implementation are important considerations.

- Server-side handling of sensitive API credentials.
- Authentication and user-specific data access.
- Origin validation and request protection.
- Input validation and rate limiting.
- Responsible AI response handling.
- Clear boundaries around AI-generated support.

**Disclaimer:** SOLACE is not a substitute for professional mental healthcare, therapy, diagnosis, or emergency services. AI-generated responses may be inaccurate. Users experiencing a crisis should seek qualified professional or emergency assistance.

---

## 07 / Future Development

SOLACE is an evolving project. Its development focuses on improving the conversational experience, strengthening the backend, and expanding its capabilities.

Potential areas of improvement include:

- Enhanced conversational memory.
- More detailed mood insights.
- Improved AI safety and response evaluation.
- Expanded personalisation.
- Additional community-oriented experiences.

---

## 08 / Contributing

Contributions, suggestions, and constructive feedback are welcome.

If you would like to contribute:

1. Fork the repository.
2. Explore the existing implementation.
3. Develop your improvements.
4. Submit a pull request.

You can also open an issue to report bugs or suggest new features.

---

## 09 / Acknowledgements

SOLACE is built with curiosity, experimentation, and the belief that technology can contribute to making emotional support more accessible.

\<div align="center">

## SOLACE

### A little less alone.

\<br/>

**Developed by Arkonil Sarkar**

\<a href="[https://github.com/solitary-ponderer](https://github.com/solitary-ponderer)">GitHub\</a> · \<a href="[https://github.com/solitary-ponderer/Solace](https://github.com/solitary-ponderer/Solace)">Repository\</a> · \<a href="[https://solaceonlineai.vercel.app](https://solaceonlineai.vercel.app)">Live Application\</a>

\<br/>

\<sub>Made with purpose. Built with code.\</sub>

\</div>

# 🌌 SOLACE

### A little less alone.

**SOLACE** is an AI-powered emotional support companion designed to provide a personalised space for people to express their thoughts, reflect on their emotions, and navigate difficult moments through meaningful AI-powered conversations.

<p align="center">
  <a href="https://solaceonlineai.vercel.app">
    <img src="https://img.shields.io/badge/Live%20Application-Vercel-black?style=for-the-badge&logo=vercel" alt="Live Application"/>
  </a>
  <a href="https://github.com/solitary-ponderer/Solace">
    <img src="https://img.shields.io/badge/Source%20Code-GitHub-181717?style=for-the-badge&logo=github" alt="GitHub Repository"/>
  </a>
  <img src="https://img.shields.io/badge/Status-Active%20Development-5279A8?style=for-the-badge" alt="Active Development"/>
  <img src="https://img.shields.io/badge/Platform-Web-blue?style=for-the-badge" alt="Web Platform"/>
  <img src="https://img.shields.io/badge/Focus-AI%20%7C%20Emotional%20Support-8E75B2?style=for-the-badge" alt="AI Emotional Support"/>
</p>

---

## 🫧 About the Project

Sometimes, people don't need an answer. They just need a space where they can talk.

SOLACE is built around this simple thought.

The platform combines AI-powered conversations with personalisation and contextual understanding to create a more comfortable and approachable conversational experience.

Users can customise how SOLACE communicates with them, share their interests, define their preferred support approaches, and maintain conversations over time.

Our vision is to explore how artificial intelligence can contribute to making emotional support more accessible, personal, and approachable.

## ✨ Key Features

- 💬 **AI-Powered Conversations** — Engage in personalised conversations with an AI companion powered by Google Gemini.
- 🎭 **Personalised Communication** — Customise conversational tone, communication preferences, and preferred support approaches.
- 🧠 **Context-Aware Responses** — Utilise relevant user preferences and conversation history to generate more contextual responses.
- 🌱 **Personalised Onboarding** — Configure your profile through preferences, interests, and individual support requirements.
- 📖 **Conversation Management** — Create, revisit, and manage conversations while maintaining continuity.
- 🌤️ **Daily Mood Check-ins** — Record daily moods and reflect on emotional experiences.
- 🔐 **User Authentication** — Account-based authentication and user-specific data management through Supabase.
- 🛡️ **Responsible AI Design** — Behavioural guidelines intended to encourage respectful, supportive, and non-judgmental interactions.

*Note: SOLACE is under active development, and feature availability may evolve as the project progresses.*

## 🛠️ Tech Stack

<p>
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5"/>
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white" alt="CSS3"/>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript"/>
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white" alt="Express.js"/>
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Google%20Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini"/>
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel"/>
</p>

## 🏗️ How It Works

SOLACE follows a client-server architecture that connects the frontend, backend, database, and AI services.

```mermaid
flowchart TD
    A["User"] --> B["SOLACE Web Interface"]
    B --> C["Node.js / Express Backend"]
    C --> D["Authentication & User Context"]
    D <--> E["Supabase"]
    C --> F["Conversation Context"]
    F --> G["Google Gemini API"]
    G --> H["Response Processing"]
    H --> E
    H --> B
```

- **Frontend:** Handles the user interface and conversational interactions.
- **Backend:** Processes requests, validates authentication, and manages application logic.
- **Database:** Supabase handles authentication and persistent user data.
- **AI Integration:** Google Gemini generates contextual conversational responses.

## 🌿 Our Vision

We believe technology should do more than simply provide answers.

We envision SOLACE as a platform where people can comfortably express themselves, explore their thoughts, and find a little more clarity through personalised AI interactions.

The goal is not to replace human connection or professional mental healthcare, but to explore how technology can make supportive conversations more accessible.

## 🤝 Want to Contribute?

Have an idea that could make SOLACE better? We'd love to hear it!

- 🍴 **Fork this repository** and explore the project.
- 💡 **Share your ideas and suggestions** for features, improvements, or potential collaborations.
- 🔧 **Contribute to development** by submitting improvements through pull requests.
- 🔗 **Connect with me on LinkedIn** to discuss SOLACE, exchange ideas, or explore opportunities.

<p align="center">
  <a href="https://www.linkedin.com/in/arkonil-sarkar-173716406/">
    <img src="https://img.shields.io/badge/Connect%20on-LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Connect on LinkedIn"/>
  </a>
  <a href="https://github.com/solitary-ponderer/Solace">
    <img src="https://img.shields.io/badge/Explore%20the-Repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="Explore Repository"/>
  </a>
</p>

## ⚕️ Important Disclaimer

SOLACE is an AI-powered emotional support companion, not a substitute for professional mental healthcare, therapy, diagnosis, or emergency services.

AI-generated responses may occasionally be inaccurate. Users experiencing a crisis should seek assistance from qualified professionals or appropriate emergency services.

---

<p align="center">
  <b>🌌 Making conversations a little more meaningful.</b>
  <br/>
  <i>A little less alone.</i>
  <br/><br/>
  Developed by <b>Arkonil Sarkar</b>
</p>

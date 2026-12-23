<p align="center">
  <img src="/public/assets/images/banner.png" alt="Solace — A little less alone." width="100%">
</p>

<h1 align="center">Solace</h1>

<p align="center">
  <strong>A little less alone.</strong>
</p>

<p align="center">
  An AI-powered emotional support companion for more personal, supportive conversations.
</p>

<p align="center">
  <a href="https://solaceonlineai.vercel.app/">Live Application</a>
  ·
  <a href="https://github.com/solitary-ponderer/Solace/issues">Report an Issue</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Active%20Development-9b7bdb?style=flat-square">
  <img src="https://img.shields.io/badge/Node.js-22%2B-7aa879?style=flat-square">
  <img src="https://img.shields.io/badge/Backend-Express-8b79c6?style=flat-square">
  <img src="https://img.shields.io/badge/Database-Supabase-68b89b?style=flat-square">
  <img src="https://img.shields.io/badge/AI-Google%20Gemini-9b8bd6?style=flat-square">
  <img src="https://img.shields.io/badge/License-MIT-f0c7a6?style=flat-square">
</p>

---

## What is Solace?

Sometimes, people don't need an answer. They just need a space where they can talk.

**Solace** is an AI-powered emotional support companion designed to help people express their thoughts, reflect on their emotions, and navigate difficult moments through personalised conversations.

The project explores how AI can make supportive conversations feel more personal and approachable. Users can customise how Solace communicates, share preferences and interests, and return to conversations with relevant context.

Solace is being developed around a simple idea:

**A little less alone.**

## Why we are building it

Starting a conversation about how you feel can be difficult. Support can feel inaccessible, impersonal, or intimidating, especially when someone is not sure what they need.

Solace aims to offer a low-pressure place to:

- Put thoughts into words.
- Have a supportive, non-judgmental conversation.
- Reflect on moods and emotional experiences.
- Shape the communication style around personal preferences.

Solace is a companion experience, not a replacement for human relationships or professional mental healthcare.

---

## Features

### 1. AI Mental Wellness Companion

An AI-powered conversational companion designed to provide supportive and non-judgmental interactions.

- Personalised AI conversations.
- Customisable companion personalities.
- Different conversational tones and response styles.
- Persistent preferences and conversational context.
- Supportive suggestions and grounding exercises.

### 2. Multiple Conversation Modes

Users can choose the kind of interaction they want.

| Mode | Experience |
|---|---|
| Just Chilling | Relaxed, casual conversations. |
| Need Someone to Talk To | Emotionally focused supportive conversations. |
| Play Together | Interactive activities and games. |

### 3. Mood Check-ins

A space for users to reflect on how they're feeling.

- Optional daily mood check-ins.
- Mood selection and personal reflections.
- Recording reasons behind a particular mood.
- Contextual conversations based on check-in responses.

Example moods include Good, Okay, Low, Anxious and Overwhelmed.

These check-ins are intended for self-reflection, not clinical diagnosis.

### 4. Solace Together

**Because AI can support people, but it cannot replace human connection.**

Solace Together is our social-connection initiative, designed to help people interact anonymously through shared interests and preferences.

Our vision includes:

- Anonymous social interaction.
- Interest-based matchmaking.
- Small group conversations.
- Shared activities and games.
- AI-assisted conversation starters.
- Different group conversation modes.

Safety and privacy are central to this concept, with planned features including blocking, reporting, moderation and age-appropriate safeguards.

### 5. Interactive Activities

We want conversations to go beyond typing messages.

Our activity concept includes:

- Mini-games.
- Quick trivia.
- Music and movie-related activities.
- Gaming-related discussions.
- Shared group experiences.

The goal is to make social interaction more natural and enjoyable.

---

## How the AI Works

Solace uses an LLM-based conversational system, with Google Gemini serving as its conversational AI foundation.

Our proposed AI architecture is divided into four major components:

**1. Emotion and Intent Detection**

Analyses messages to identify emotional signals and understand what kind of assistance the user is seeking.

**2. Knowledge Retrieval (RAG)**

Retrieves relevant information from a curated knowledge base using semantic similarity.

Our proposed approach explores sentence embeddings using `all-MiniLM-L6-v2` and vector search technologies such as FAISS or ChromaDB.

**3. Emotion-Conditioned Response Generation**

Uses Gemini to generate context-aware responses guided by conversational context, emotional signals and retrieved information.

**4. Safety Guardrails**

Aims to identify potentially harmful or high-risk inputs and prioritise appropriate support guidance.

The objective is to make interactions more relevant, empathetic and safety-conscious.

> Note: The modular ML pipeline describes our proposed architecture and development direction. Individual components should not be interpreted as deployed or trained unless verified in the current build.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| <img src="https://skillicons.dev/icons?i=nodejs" width="22"/> **Node.js 22+** | JavaScript runtime |
| <img src="https://img.shields.io/badge/-000000?style=flat&logo=express&logoColor=white" height="22"/> **Express 5** | Backend web framework |
| <img src="https://img.shields.io/badge/-8E75FF?style=flat&logo=googlegemini&logoColor=white" height="22"/> **Google Gemini** | Conversational AI |
| <img src="https://skillicons.dev/icons?i=supabase" width="22"/> **Supabase** | Authentication and persistent data |
| <img src="https://img.shields.io/badge/-4285F4?style=flat&logo=google&logoColor=white" height="22"/> **@google/genai** | Gemini API integration |
| <img src="https://skillicons.dev/icons?i=supabase" width="22"/> **@supabase/supabase-js** | Supabase integration |
| <img src="https://img.shields.io/badge/-ECD53F?style=flat&logo=dotenv&logoColor=black" height="22"/> **dotenv** | Environment configuration |
| <img src="https://img.shields.io/badge/-76D04B?style=flat&logo=nodemon&logoColor=white" height="22"/> **Nodemon** | Development workflow |

---

## Architecture

Solace uses a client-server architecture connecting the web interface, backend, Supabase services and Gemini.

```mermaid
flowchart TD
    A[User] --> B[Solace Web Interface]
    B --> C[Node.js / Express Backend]

    C --> D[Authentication & User Context]
    D <--> E[(Supabase)]

    C --> F[Conversation Context]
    F --> G[Google Gemini API]

    G --> H[Response Processing]
    H --> E
    H --> B

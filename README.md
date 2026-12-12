<div align="center">

# ConversiQ

**Intelligent Conversations. Smarter Support.**  
*An AI-Powered Customer Support & Unified Live Chat Platform by **ASPRIQ***

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Google GenAI](https://img.shields.io/badge/Google_GenAI-SDK_3.9-4285F4?style=flat-square&logo=google)](https://ai.google.dev/)

</div>

---

## Overview

**ConversiQ** is a multi-tenant Business & Support Admin platform built for teams to automate customer queries with a Knowledge-Base-grounded AI assistant, manage multi-channel conversations in a 3-column live inbox, and seamlessly escalate complex requests to human agents.

Designed with a **frosted glassmorphism Bento UI**, ConversiQ combines high-contrast obsidian telemetry cards, translucent glass panels, interactive Recharts visualizations, and strict workspace isolation.

<p align="center">
  <img src="docs/dashboard-preview.jpg" alt="ConversiQ Admin Dashboard Preview" width="100%" />
</p>

---

## Core Modules

| Module | Capabilities |
| :--- | :--- |
| **Overview Dashboard** | Real-time KPI cards, AI vs. Human spline charts (`daily` / `weekly` / `monthly`), AI efficiency radial gauge, team SLA health, CSV report export, and quick ticket creation. |
| **Unified 3-Column Inbox** | Queue filters (`All chats`, `Unassigned`, `Assigned to me`, `AI handled`, `Human handover`, `Open`, `Resolved`), search, agent assignment, internal private notes, tags, file attachments, emoji picker, and **Take Over / Return to AI** handover controls. |
| **AI Agent Studio** | Configure agent identity, welcome message, system instructions, response tone (`Professional`, `Friendly`, `Conversational`, `Formal`), multi-language support, confidence handover threshold, in-app AI provider key setup, and an **Admin Test Sandbox**. |
| **Knowledge Base (RAG)** | Add and manage `Manual`, `FAQ`, `Q&A Pair`, `Document` (`.pdf`/`.txt`), and `Website URL` sources with category filtering, search, and automatic chunk indexing (`knowledge_chunks`). |
| **Customer Directory** | Searchable contact table with status filters (`VIP`, `Active`, `Lead`, `Inactive`), CRUD operations, and a slide-over customer profile panel with editable internal notes and linked conversations. |
| **Analytics & Telemetry** | Conversation, AI, and Support metrics with `daily`, `weekly`, `monthly`, and `custom` date range filters, bar/line Recharts graphs, and agent performance breakdown. |
| **Website Chat Widget** | Customize brand color, launcher position (`bottom-left` / `bottom-right`), greeting, and online status; test with live visitor preview; copy workspace-bound `<script>` snippet powered by `public/widget-loader.js`. |
| **Integrations** | Marketplace cards for Website Widget, WhatsApp Business API, Slack, Google Sheets, Zapier, and Custom Webhooks (sandboxed demo interfaces where live external credentials are absent). |
| **Workspace Settings** | Workspace profile & timezone, Team Management (`Owner`, `Admin`, `Agent` roles), notification toggles, and password/session security controls. |

---

## AI & Knowledge Grounding Architecture

ConversiQ retrieves relevant excerpts from the active workspace's indexed Knowledge Base before generating responses and refuses to guess outside verified policy—triggering human handover when confidence is low or when a customer asks for an agent.

- **Google Gemini (Recommended Free Tier)** — Uses `@google/genai` (`interactions.create` with `gemini-3.5-flash-lite` primary and `gemini-4-hydrogen` fallback).
- **Groq (Free Tier Alternative)** — Supports `llama-3.3-70b-versatile` via Groq's OpenAI-compatible API.
- **OpenAI** — Supports `gpt-4o-mini` when `OPENAI_API_KEY` is configured.
- **Demo AI Mode (No Key Required)** — Automatically runs local keyword-scored retrieval (`demo-rag`) over `knowledge_chunks` with transparent mode labeling whenever no external API key is configured.

> API keys configured in `.env.local` or via **AI Agent → Connect Free Gemini AI** are stored strictly on the server (`.data/ai-secrets.json`) and never exposed to client bundles.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript 5
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Custom Frosted Glass Bento System
- **Charts:** Recharts
- **AI SDK:** `@google/genai` (`^3.9.0`)
- **Database Schema:** PostgreSQL / Supabase schema with Row-Level Security (RLS) in [`supabase/schema.sql`](supabase/schema.sql), paired with a persistent local JSON repository (`.data/conversiq-store.json`) for zero-config local execution.
- **Auth:** Scrypt password hashing + HMAC-SHA256 signed HTTP-only session cookies (`src/lib/auth.ts`).

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment (Optional)

Copy `.env.example` to `.env.local` and add your preferred AI key (optional — works out of the box in Demo AI Mode):

```bash
cp .env.example .env.local
```

```env
# Recommended Free Tier (https://aistudio.google.com/apikey)
GEMINI_API_KEY=

# Optional Alternatives
GROQ_API_KEY=
OPENAI_API_KEY=
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo Workspace Credentials

Click **Enter Acme Technologies Demo Workspace** on `/login`, or sign in manually:

- **Email:** `dilan@acmetech.io`
- **Password:** `DemoPass123!`
- **Pre-seeded Workspaces:** `Acme Technologies` (20 contacts, 18 conversations, 8 KB sources, 6 integrations) & `ASPRIQ Cloud` (multi-tenant isolation check)

---

## Scripts

```bash
npm run dev        # Start Next.js development server
npm run typecheck  # Run TypeScript compiler check (tsc --noEmit)
npm run build      # Create production Next.js build
npm run start      # Start production server
npm run lint       # Run Next.js ESLint checks
```

---

## Project Structure

```text
├── public/
│   ├── bg-pattern.jpg          # Ambient backdrop wallpaper
│   └── widget-loader.js        # Embeddable client website chat launcher
├── supabase/
│   └── schema.sql              # 14-table PostgreSQL/Supabase schema with RLS
├── src/
│   ├── app/
│   │   ├── api/                # Workspace-isolated REST API routes
│   │   ├── login/              # Sign in
│   │   ├── signup/             # Workspace registration
│   │   ├── forgot-password/    # Reset token generator
│   │   ├── reset-password/     # Password update flow
│   │   ├── globals.css         # Theme tokens & glass backdrop
│   │   └── page.tsx            # Protected Admin entry route
│   ├── components/
│   │   ├── auth/               # AuthShell frosted layout
│   │   ├── ui/                 # Reusable BentoCard, Avatar, StatusPill, BrandLogo
│   │   ├── views/              # Overview, Inbox, AI Agent, KB, Contacts, Analytics, Widget, Integrations, Settings
│   │   └── ConversiQApp.tsx    # Main Admin shell, sidebar & navigation
│   ├── lib/
│   │   ├── ai-engine.ts        # RAG retrieval + Gemini/Groq/OpenAI/Demo engine
│   │   ├── ai-secrets.ts       # Server-side provider secret management
│   │   ├── api-client.ts       # Safe fetch wrapper with error handling
│   │   ├── api-guard.ts        # Session & workspace membership guard
│   │   ├── auth.ts             # Scrypt hashing & HMAC session cookies
│   │   ├── seed-data.ts        # Acme Technologies & ASPRIQ Cloud demo seed
│   │   └── store.ts            # Persistent local store & snapshot builder
│   └── types/
│       └── conversiq.ts        # Shared TypeScript domain interfaces
└── .env.example
```

---

<div align="center">

© 2026 **ConversiQ**. Developed by **ASPRIQ**.

</div>

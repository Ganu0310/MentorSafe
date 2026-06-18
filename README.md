# 🛡️ MentorSafe

> **Women Safety & Emergency Assistance Platform**  
> An interactive, real-time safety network designed to keep women safe through live journey tracking, verified responder alerts, emergency contacts management, and localized safety resources.

[![React](https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8.0-purple?style=for-the-badge&logo=vite)](https://vite.dev)
[![Node.js](https://img.shields.io/badge/Node.js-20-green?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green?style=for-the-badge&logo=mongodb)](https://www.mongodb.com)
[![Socket.io](https://img.shields.io/badge/Socket.io-Realtime-black?style=for-the-badge&logo=socket.io)](https://socket.io)

---

## 📌 Table of Contents
1. [Key Features](#-key-features)
2. [Tech Stack](#-tech-stack)
3. [Architecture Overview](#-architecture-overview)
4. [Getting Started](#-getting-started)
   - [Prerequisites](#prerequisites)
   - [Setup Backend](#setup-backend)
   - [Setup Frontend](#setup-frontend)
5. [React Doctor Audits](#-react-doctor-audits)
6. [Security & Privacy Guidelines](#-security--privacy-guidelines)
7. [Licensing](#-licensing)

---

## 🚀 Key Features

### 📍 Live Safe Journey (Safe Walk)
- Real-time GPS location sharing with selected emergency contacts.
- Live tracking maps powered by **Leaflet** updating position coordinates every 10 seconds.
- Estimated Time of Arrival (ETA) calculation with automated alerts if arrival is overdue.
- Instant, single-click SOS escalation directly from the tracking dashboard.

### 🆘 Emergency Assistance Network
- Coordinate emergency alerts with user-defined contacts, verified safety responders, and local volunteer groups.
- Real-time communication gateway powered by **Socket.IO** for instant notification delivery.

### 🗺️ Safety Zones & Verified Resources
- Searchable directory of verified police stations, hospitals, NGOs, safe spots, and helplines.
- Location coordinates and contact details verified with source URLs and publisher metadata.
- Admin dashboard to manage resources and verification status queue.

### 🛡️ Secure & Panic-Friendly UX
- Responsive design tailored for quick access in emergency scenarios.
- Strict Role-Based Access Control (RBAC) separating Users, Responders, and Administrators.
- Secure authentication using state-of-the-art JWT access/refresh token rotation.

---

## 💻 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, Leaflet Maps, Framer Motion |
| **Backend** | Node.js, Express.js, TypeScript |
| **Realtime Gateway** | Socket.IO |
| **Database** | MongoDB, Mongoose |
| **Linting & Code Quality** | ESLint, TypeScript-ESLint, React Doctor |

---

## 🏗️ Architecture Overview

The platform uses a decoupled client-server architecture:
```
┌─────────────────┐       HTTPS / REST       ┌─────────────────┐
│                 ├─────────────────────────>│                 │
│  React Client   │                          │  Node.js API    │
│  (Vite + TS)    │<─────────────────────────┤  (Express + TS) │
│                 │      WebSockets / WSS    │                 │
│                 │<========================>│                 │
└─────────────────┘        (Socket.IO)       └────────┬────────┘
                                                      │
                                                      │ Mongoose
                                                      ▼
                                             ┌─────────────────┐
                                             │     MongoDB     │
                                             │    Database     │
                                             └─────────────────┘
```

- **Frontend (`/frontend`)**: Single Page Application built with React and Vite. It connects to the API and maintains real-time socket listeners for safety updates.
- **Backend (`/backend`)**: REST API and Socket.IO server handling authentication, emergency safety timers, responder routing, and resource indexing.

---

## ⚙️ Getting Started

### Prerequisites
- Node.js (v18 or higher)
- MongoDB Instance (Local or Atlas)
- npm or yarn

### Setup Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file from the template:
   ```bash
   cp .env.example .env
   ```
4. Update the environment variables in `.env` (MongoDB URI, JWT secrets, port, etc.).
5. Start the development server:
   ```bash
   npm run dev
   ```

### Setup Frontend

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Verify the backend API URL matches your running backend instance.
5. Start the development server:
   ```bash
   npm run dev
   ```

---

## 🩺 React Doctor Audits

This codebase is configured with **React Doctor** for automated static code quality and security analysis:
- **CI/CD Integration**: Active GitHub Actions scanning on every pull request to ensure that no new bugs or security flaws are introduced.
- **Audit Rules Resolved**:
  - Whitelisted and sanitized URL parameters to prevent privilege-escalation phishing (`url-prefilled-privileged-action`).
  - Enforced strict button types on all raw HTML button elements to prevent unintended form submissions (`button-has-type`).
  - Modularized component code to keep files under the 300-line limit for readability and clean compilation (`no-giant-component`).

---

## 🔒 Security & Privacy Guidelines
- **Zero Raw Input Evaluation**: Whitelist parameter inputs (e.g. `role` queries) before committing them to client state.
- **Token Storage**: Keep authorization tokens in memory or secure httpOnly cookies.
- **Data Policy**: This platform uses real, whitelisted locations and does not track users outside of active Safe Walk journeys.

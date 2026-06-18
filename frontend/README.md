# MentorSafe Frontend

Women Safety & Emergency Assistance Platform — Frontend Application

## Tech Stack

- **React 18** + **TypeScript**
- **Vite 8** (build tool)
- **Tailwind CSS 3.4** (styling)
- **Framer Motion** (animations)
- **React Router v6** (routing)
- **lucide-react** (icons)
- **Axios** (HTTP client)
- **Socket.IO Client** (realtime)
- **React Leaflet** (maps)
- **Inter** (Google Fonts)

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
# Clone and install
cd mentorsafe-frontend
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | Backend API base URL |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Socket.IO server URL |
| `VITE_MAP_PROVIDER` | `leaflet` | Map provider (leaflet/google) |
| `VITE_APP_ENV` | `development` | App environment |

## Project Structure

```
src/
├── assets/            # Static assets
├── components/
│   ├── ui/            # Button, Card, Badge, Modal, Toast, StatusChip, Input
│   ├── layout/        # Navbar, Footer, PublicLayout, DashboardLayout
│   ├── landing/       # Landing page sections
│   ├── dashboard/     # Dashboard components
│   ├── alerts/        # Alert/incident components
│   ├── maps/          # Map components
│   ├── admin/         # Admin components
│   └── responder/     # Responder components
├── pages/
│   ├── public/        # Landing, 404
│   ├── auth/          # Login, Register
│   ├── user/          # Dashboard, Profile, Contacts, SOS Room, Safe Zones, History, Settings
│   ├── responder/     # Responder Dashboard, Active Response, History, Settings
│   └── admin/         # Admin Dashboard, Map, Alerts, Verification, Users, Resources, Reports, Audit
├── routes/            # Router config & ProtectedRoute
├── services/          # API client, Socket.IO, domain services
├── hooks/             # useAuth, useGeolocation, useSocket, useMediaQuery
├── stores/            # AuthContext
├── types/             # TypeScript interfaces
├── utils/             # Constants, formatters, validators
└── styles/            # Design system (index.css)
```

## App Areas

1. **Public Landing Page** — Premium hero, features, how-it-works, FAQ
2. **Auth Pages** — Login, Register (with role toggle)
3. **User Dashboard** — SOS button, profile completion, contacts, safe zones
4. **Safety Profile** — Personal info, consent settings
5. **Emergency Contacts** — CRUD with priority ordering
6. **SOS Active Incident Room** — Live status, timeline, responder tracking
7. **Safe Zones Map** — Nearby safety resources
8. **Alert History** — Past incident records
9. **Responder Portal** — Availability, nearby alerts, response workflow
10. **Admin Dashboard** — KPIs, incident map, verification queue, reports

## Design System

| Token | Value |
|---|---|
| Primary | Navy `#0F172A` |
| Emergency | Red `#DC2626` |
| Success | Green `#16A34A` |
| Warning | Amber `#D97706` |
| Background | Light gray `#F8FAFC` |
| Cards | Rounded 20px, subtle shadows |
| Typography | Inter, system-ui |

## Important Notes

- **SOS UX**: No heavy animations on emergency screens. SOS button uses hold-to-trigger (3s) for safety.
- **Real Data Policy**: No fake production data. TEST_ONLY labels on dev data.
- **Accessibility**: Large tap targets (56px+), ARIA labels, keyboard navigation, high contrast.
- **Emergency Disclaimer**: Platform does not replace official emergency services.

## License

Private — All rights reserved.

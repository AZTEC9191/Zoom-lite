# Zoom Lite — Full-Stack Web Video Conferencing Clone

A modular, deployable **Zoom Web Clone ("Zoom Lite")** built for the **Software Construction & Development (SCD)** course using **React + Tailwind CSS**, **Node.js + Express + Socket.io**, and **peer-to-peer WebRTC**.

Another PC can open your deployed or tunneled URL **directly in Chrome with zero installations** (no VS Code, no Node, no libraries required on the second device).

---

## Features

### Zoom Web Parity
- **Zoom-Style Sign-In Page:** Split-screen layout with promotional banner, blue pill inputs, SSO options (SSO, Apple, Google, Facebook, Microsoft), and direct **Join as Guest** flow.
- **Zoom Workplace Home Lobby:** Left product rail, profile card, quick action buttons (orange **Host**, blue **Join**, blue **Schedule**), Personal Meeting ID copy, active rooms list, **Test Audio & Video** preview modal, and the **Profile Dropdown** menu.
- **Live WebRTC Video/Audio Grid:** Peer-to-peer mesh using public STUN servers (`stun.l.google.com`, `stun.twilio.com`), Mute/Unmute mic, Start/Stop camera, microphone/camera device switcher, **Gallery View** vs. **Active Speaker View**, active speaker green ring, and graceful fallback when a device has no webcam/mic.
- **Real-Time Screen Sharing:** Browser screen sharing via `getDisplayMedia()` with automatic stage layout highlighting.
- **In-Meeting Collaboration:**
  - **Participants Panel:** Search, `(Host)` / `(me)` badges, mic/cam status, raised hand indicators.
  - **Public Chat Panel:** Live messaging with timestamps, system join/leave events, and unread badge counter.
  - **Reactions & Raise Hand:** Floating emoji bursts over participant video tiles + Raise Hand toggle.
- **Host Controls:** Mute individual participant, **Mute All**, Lower Hand, Transfer Host, **Kick/Remove**, and **End Meeting for All**.
- **Clean Leave Flow:** Releases camera/mic tracks, closes WebRTC peer connections, and returns to the lobby.

### New Custom Features (SCD Requirement — Accessibility & Smart Transcripts)
1. **Live English Closed Captions / Speech-to-Text (`useCaptions.js`, `CaptionOverlay.jsx`, `TranscriptPanel.jsx`):**
   - Built for **deaf and hard-of-hearing participants** using the browser's built-in Web Speech API (`en-US`, English only — zero API keys or heavy GPU servers required).
   - Broadcasts live interim and finalized English captions across **all connected devices** via Socket.io.
   - High-contrast floating **CC overlay** on the video stage, full searchable **Live Transcript** sidebar tab, adjustable text sizes (`A-` / `A` / `A+`), and one-click `.txt` / `.md` export right inside the meeting.
   - Auto-pauses when muted and resumes cleanly after pauses.
2. **Meeting Summaries & Transcript Export (`SummariesView.jsx` + `summaryStore.js`):**
   - Pixel-faithful **Summaries** tab in the Dashboard with `My Summaries`, `Shared with me`, and `Trash`, search + date range filtering, and one-click **Export `.txt`**, **Export `.md`**, and **Copy Text**.
   - Meetings automatically generate and save a **smart English summary** (overview, key topics, detected action items, questions, full timestamped transcript, and chat log) to `server/data/summaries.json` when ended or when clicking **Save to Summaries Tab**.

### Additional Built-In Lightweight Tabs
- **Meetings:** Live & scheduled rooms with Host/Join/Schedule and copy invite links.
- **Notes:** Personal & meeting notes editor saved locally with `.txt`/`.md` export.
- **Tasks:** Action-item tracker with one-click import from **Summaries**.
- **Whiteboards:** Lightweight HTML5 Canvas drawing board with colors, eraser, undo, and **Save PNG**.
- **Recordings:** Lightweight archive of saved English meeting transcripts.
- *(In-meeting **Polls & Q&A** and **Shared Session Notes** remain included as well!)*

---

## Project Architecture & SCD Principles

```text
ZOOMLITE/
├── package.json                 # Unified scripts (dev, build, start)
├── render.yaml                  # One-click Render.com cloud blueprint
├── .env.example                 # Environment configuration template
├── server/                      # Backend: Express + Socket.io + Signaling
│   ├── index.js                 # HTTP server, static dist serving, Socket attach
│   ├── config.js                # Env config, CORS rules, public STUN servers
│   ├── store/
│   │   └── roomStore.js         # Repository pattern: encapsulates room/chat/poll/notes state
│   ├── routes/
│   │   └── api.js               # REST API: /api/health, /api/config, /api/rooms, /api/rooms/validate
│   ├── socket/
│   │   ├── index.js             # Socket.io bootstrap
│   │   ├── roomHandlers.js      # Join/leave, media state, reactions, host moderation
│   │   ├── signalingHandlers.js # WebRTC offer/answer/ICE relay + screen share state
│   │   └── collabHandlers.js    # Chat, Live Polls, Q&A, Shared Session Notes
│   └── utils/
│       └── meetingId.js         # Zoom-style 10-digit Meeting ID & passcode generator
└── client/                      # Frontend: Vite + React 18 + Tailwind CSS
    ├── public/promo-editorial.jpg
    └── src/
        ├── App.jsx              # Root router: SignIn ↔ Dashboard ↔ MeetingRoom
        ├── types/constants.js   # ICE servers, reactions, helpers
        ├── services/
        │   ├── api.js           # REST API client wrapper
        │   ├── socketService.js # Singleton Socket.io client factory
        │   └── exportService.js # .txt / .md note export utility
        ├── hooks/
        │   ├── useAuth.js       # Sign-in, SSO demo, guest join, localStorage persistence
        │   ├── useSocket.js     # Socket lifecycle & connection status
        │   ├── useMediaDevices.js # Camera/Mic stream, switching, speaking detection
        │   ├── useWebRTC.js     # Mesh RTCPeerConnection, ICE buffering, replaceTrack screen share
        │   └── useMeeting.js    # Room state, chat, polls, Q&A, notes, host controls
        └── components/
            ├── common/          # ZoomLogo, Avatar, Modal, ToastContainer
            ├── auth/            # SignInPage, PromoBanner
            ├── dashboard/       # DashboardPage, TopNav, ProfileDropdown, SidebarNav, QuickActionsCard, HostJoinModal, TestAVModal
            └── meeting/         # MeetingRoom, MeetingTopBar, VideoGrid, VideoTile, ControlToolbar, SidePanel, ParticipantsPanel, ChatPanel, PollsQAPanel, NotesPanel
```

### Refactoring & Design Patterns Applied
- **Separation of Concerns:** UI rendering (`components/`), real-time/media logic (`hooks/`), transport/utilities (`services/`), and server handlers (`server/socket/`) are strictly decoupled.
- **Repository Pattern:** `server/store/roomStore.js` isolates in-memory room state so storage could later be swapped to Redis/PostgreSQL without modifying Socket handlers.
- **Singleton Pattern:** `socketService.js` maintains one shared Socket.io connection across transitions.
- **Deterministic Glare-Free WebRTC Negotiation:** Existing peers create offers on `user-joined`; early ICE candidates are queued until `setRemoteDescription` completes.
- **Zero-Renegotiation Screen Share:** Uses `RTCRtpSender.replaceTrack()` when a video sender exists, keeping screen sharing fast and reliable across devices (with safe renegotiation fallback for camera-less peers).

---

## 1. Run Locally (Developer PC)

### Prerequisites
- Node.js **18+** (tested on Node 24) and npm.

### Install Dependencies
```bash
npm install
```
*(The `postinstall` script automatically installs `client/` dependencies too.)*

### Option A — Single-Command Production Mode (Recommended for Testing & Sharing)
Builds the React frontend and serves **both** frontend + Socket.io backend from one port (`3001`):
```bash
npm run build
npm start
```
Open: **http://localhost:3001**

### Option B — Live Development Mode (Hot Reload)
Runs Express/Socket.io on port `3001` and Vite dev server on port `5173`:
```bash
npm run dev
```
Open: **http://localhost:5173**

---

## 2. Open on a Second PC (Zero Installations Required)

> **Important browser rule:** Chrome requires **HTTPS** (or `localhost`) to grant camera, microphone, and screen-sharing permissions. Using **Render** or **ngrok** automatically gives you an HTTPS URL so everything works out of the box on a second PC!

### Option A — Free Cloud Deployment on Render.com (Permanent HTTPS URL)
1. Push this folder to a **GitHub** repository.
2. Go to [https://render.com](https://render.com) → **New** → **Blueprint** (or **Web Service**).
3. Select your repository — Render automatically detects `render.yaml`:
   - **Build Command:** `npm install && npm --prefix client install && npm run build`
   - **Start Command:** `npm start`
   - **Env Vars:** `NODE_ENV=production`, `CLIENT_ORIGIN=*`
4. Wait ~2 minutes for deployment. Render gives you a public URL like `https://zoom-lite-xxxx.onrender.com`.
5. **On PC 1:** Open the URL, sign in, click **Host** → copy the invite link (via the green shield icon in the top bar).
6. **On PC 2 (zero installs):** Paste the link into Chrome, click **Join as Guest** (or sign in), allow camera/mic — you're live!

*(Works identically on **Railway.app** using the same Build and Start commands.)*

### Option B — Instant Free Tunnel via ngrok (Fastest Live Demo!)
Run the app locally on PC 1:
```bash
npm run build
npm start
```
In a second terminal on PC 1:
```bash
npx ngrok http 3001
```
*(Or use Cloudflare Tunnel with no account needed: `npx cloudflared tunnel --url http://localhost:3001`)*

Share the generated `https://...` URL with PC 2 — they open it straight in Chrome with zero installations!

### Option C — Same Wi-Fi / LAN
1. Run `npm run build && npm start` on PC 1.
2. Find PC 1's local IP (Windows: `ipconfig` → IPv4 Address, e.g. `192.168.1.42`).
3. PC 2 opens `http://192.168.1.42:3001` in Chrome.
   - Chat, Polls, Q&A, Notes, and receiving video work immediately.
   - To also enable camera/mic on plain HTTP LAN, on PC 2 open `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, add `http://192.168.1.42:3001`, and relaunch Chrome.

---

## Optional: Separate Frontend (Vercel) + Backend (Render)
If deploying the frontend separately to Vercel/Netlify:
- Deploy `server/` on Render/Railway with `CLIENT_ORIGIN=https://your-app.vercel.app`.
- Deploy `client/` on Vercel with root directory `client` and env var `VITE_SERVER_URL=https://your-backend.onrender.com`.

---

## Environment Variables
See [.env.example](.env.example):
- `PORT` — Server port (default `3001`).
- `DEMO_PASSWORD` — Password required to sign in to the workspace (default `ZoomLite2026!`). Set this in Render's **Environment** tab to customize your login password.
- `CLIENT_ORIGIN` — Allowed CORS origins (default `*` for easy multi-device testing).
- `VITE_SERVER_URL` — Optional backend URL when hosting frontend separately.

---

## License
Built for educational purposes (SCD Course Project).

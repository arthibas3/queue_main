# 🎫 QueuePro - Smart Queue Management System v2.0

A full-stack Queue Management System with real-time updates, voice announcements, and a modern UI.

## 🖥️ Tech Stack
- **Frontend**: React 18, React Router v6, Socket.io Client
- **Backend**: Node.js, Express, MongoDB, Socket.io
- **Styling**: Custom CSS (Poppins + Inter fonts, Red/White theme)

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 16
- MongoDB running locally (`mongod`) on port 27017

### 1. Start the Backend
```bash
cd backend
npm install
npm start
# Server runs on http://localhost:5000
```

### 2. Start the Frontend
```bash
cd frontend
npm install
npm start
# App opens on http://localhost:3000
```

---

## 📁 Project Structure

```
queue-system/
├── backend/
│   ├── models/
│   │   ├── Queue.js          # Queue schema (number, status, phone, group)
│   │   └── user.js           # User/operator schema
│   ├── routes/
│   │   ├── queueRoutes.js    # All queue API endpoints + socket emits
│   │   └── authRoutes.js     # Login / auto-register
│   ├── utils/
│   │   └── sms.js            # SMS utility (console log, plug in Twilio)
│   └── server.js             # Express + Socket.io setup
│
└── frontend/
    └── src/
        ├── context/
        │   └── SocketContext.js   # Shared Socket.io connection
        ├── hooks/
        │   ├── useApi.js          # Fetch helpers (GET/POST/PUT/DELETE)
        │   └── voiceAnnouncement.js # SpeechSynthesis API wrapper
        ├── components/
        │   ├── Navbar.js          # Top navigation
        │   └── Toast.js           # Toast notification system
        ├── pages/
        │   ├── HomePage.js        # Dashboard with live stats
        │   ├── RegisterPage.js    # Join queue form
        │   ├── CounterPage.js     # Operator panel (Call Next + voice)
        │   ├── DisplayPage.js     # TV/public display screen
        │   └── AdminPage.js       # Full admin management
        ├── App.js                 # Router + context providers
        ├── index.js               # React entry point
        └── index.css              # Global styles + CSS variables
```

---

## 🌐 Pages

| URL         | Description |
|-------------|-------------|
| `/`         | Home dashboard - live stats + serving display |
| `/register` | Join queue - fill phone, group size, names |
| `/counter`  | Counter operator panel - Call Next, voice, serve/miss |
| `/display`  | TV fullscreen board - auto-updating public display |
| `/admin`    | Admin panel - filter, search, manage all queues |

---

## ⚡ API Endpoints

| Method | Endpoint               | Description |
|--------|------------------------|-------------|
| POST   | `/api/queue/register`  | Register new queue |
| GET    | `/api/queue`           | Get all queues |
| POST   | `/api/queue/call-next` | Call next waiting queue |
| PUT    | `/api/queue/:id`       | Update queue status |
| DELETE | `/api/queue/:id`       | Delete a queue |
| POST   | `/api/auth/login`      | Login / auto-register user |

---

## 🔌 Socket.io Events

| Event                  | Direction        | Payload |
|------------------------|------------------|---------|
| `queue_updated`        | Server → Client  | Full queue array |
| `queue_called`         | Server → Client  | `{ queueNumber, counterNumber }` |
| `new_queue_registered` | Server → Client  | `{ queueNumber, estimatedTime }` |
| `queue_status_changed` | Server → Client  | `{ queueId, status }` |
| `request_queue_state`  | Client → Server  | (empty) |

---

## 🔊 Voice Announcements

Uses the browser's built-in **SpeechSynthesis API** — no external library needed.

- Triggers automatically when "Call Next" is clicked on the Counter page
- Also triggers on the Display page when a new queue is called
- Uses Indian English (`en-IN`) locale
- Picks the clearest available voice automatically
- Can be toggled ON/OFF per counter session

Example announcement:
> *"Queue Number 5, please proceed to Counter 1. Thank you."*

---

## 🎨 UI Features

- **Red/White theme** inspired by Zomato/Swiggy
- **Poppins** for headings, **Inter** for body text
- Responsive design — works on mobile and tablet
- Live connection indicator (green dot in navbar)
- Pulse animation on currently serving queue number
- Flash overlay on Display screen when queue is called
- Toast notifications for all user actions

---

## 🔧 Configuration

### Backend
Edit `backend/server.js`:
- `MONGO_URL`: Change MongoDB connection string for cloud DB
- `PORT`: Default is 5000

### Frontend
Create `frontend/.env`:
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### Enable Real SMS (Twilio)
In `backend/utils/sms.js`, uncomment the Twilio code and add to `.env`:
```
TWILIO_SID=your_sid
TWILIO_TOKEN=your_token
TWILIO_FROM=+1234567890
```

# LIFEBridge AI

**From Human Distress to Intelligent Action.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js)](https://nodejs.org/)

LIFEBridge AI is a Societal Benefit emergency intelligence platform powered by the Google Gemini API. It accepts unstructured emergency inputs across **text**, **voice recordings**, **scene images**, and **documents**, extracts confirmed facts and uncertainties without fabricating missing data, classifies risk priority, and generates responder-ready briefings and safe next-step guidance.

> **⚠️ Emergency Safety Disclaimer:** LIFEBridge AI provides preliminary AI-assisted structuring and guidance only. It does not automatically dispatch emergency services and does not replace professional medical triage. In an active emergency in India, call **112** immediately (or **911** in the US/Canada).

## 🌟 Key Features

### Core Modules

- **🏠 Landing Overview**: Platform value proposition, processing workflow, benchmark demo statistics, and one-click Meerut Medical Collapse demonstration.
- **📊 Command Center Dashboard**: KPI metrics, Recharts category distribution, priority overview, recent incident activity, and regional emergency helpline directory.
- **🎤 Smart Emergency Intake**: Unified multimodal form with natural-language text, browser voice recording & upload (`gemini-3.5-transcribe`), image cue extraction, document parsing (PDF/TXT/CSV/MD/JSON), optional device GPS attachment, and privacy consent verification.
- **🤖 Gemini Intelligence Engine (Server-Side)**: Structured JSON schema extraction using `@google/genai` (`gemini-4-hydrogen`) with strict anti-hallucination and zero-downgrade safety rules.
- **⚡ Intelligent Risk Assessment & Action Plan**: Explains urgency rationale, separates confirmed facts from uncertain/missing details, surfaces immediate 112/108 contacts, and provides a dispatcher script.
- **📍 Emergency Resource Locator**: Displays user-provided location context, verified regional helplines, and honest Maps API readiness without fabricating nearby facilities.
- **📄 Structured Incident Report**: Printable briefing with one-click copy, PDF export (`jsPDF`), and share actions.
- **📜 Incident History**: Searchable and filterable history synced to **Firebase Firestore** for signed-in Google users.

### Technical Highlights

- **🔒 Security First**: API keys never exposed to browser, Firebase security rules, privacy consent verification
- **🎨 Modern UI**: Built with React 19, Tailwind CSS v4, and smooth animations with Motion
- **📱 Responsive Design**: Works seamlessly across desktop, tablet, and mobile devices
- **🚀 Real-time Updates**: Live incident tracking and dashboard updates via Firebase
- **🔍 Intelligent Search**: Filter and search through incident history with ease

## 🛠️ Tech Stack

### Frontend
- **React 19** - Latest React with concurrent features
- **TypeScript 7.0** - Type-safe development
- **Tailwind CSS v4** - Utility-first CSS framework
- **Lucide React** - Beautiful icon library
- **Recharts** - Data visualization charts
- **Motion** - Smooth animations and transitions
- **jsPDF** - PDF generation for reports

### Backend
- **Node.js** - JavaScript runtime
- **Express** - Web server framework
- **Multer** - File upload handling
- **Vite** - Fast build tool and dev server

### AI & ML
- **Google Gemini API** - `gemini-4-hydrogen` for intelligence
- **Speech-to-Text** - `gemini-3.5-transcribe` for voice processing

### Database & Auth
- **Firebase Firestore** - NoSQL cloud database
- **Google Authentication** - Secure user authentication

## 📁 Project Structure

```
lifebridge-ai/
├── src/
│   ├── components/         # React components
│   │   ├── BrandLogo.tsx
│   │   ├── CommandDashboard.tsx
│   │   ├── LandingPage.tsx
│   │   ├── SmartIntake.tsx
│   │   └── ...
│   ├── lib/                # Utility libraries
│   │   ├── firebase.ts
│   │   ├── incidentStore.ts
│   │   └── reportExport.ts
│   ├── types/              # TypeScript type definitions
│   │   └── emergency.ts
│   ├── data/               # Demo data
│   │   └── demoData.ts
│   ├── App.tsx             # Main app component
│   └── main.tsx            # Entry point
├── server.ts               # Express server
├── firestore.rules         # Firebase security rules
├── package.json            # Dependencies and scripts
└── tsconfig.json           # TypeScript configuration
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn package manager
- Google Gemini API key
- Firebase project (for Firestore and Auth)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Tanya-garg10/LIFEBridge-AI.git
   cd LIFEBridge-AI
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   
   Required variables:
   - `GEMINI_API_KEY`: Server-side Google Gemini API key (never exposed to browser)
   - `VITE_GOOGLE_MAPS_API_KEY` (optional): Public browser key for interactive Google Maps tiles

4. **Start the development server**
   ```bash
   npm run dev
   ```
   
   The application will be available at `http://localhost:3000`

## 🏗️ Building for Production

1. **Build the frontend bundle**
   ```bash
   npm run build
   ```

2. **Start the production server**
   ```bash
   NODE_ENV=production npm start
   ```

### Environment Variables Checklist

Before deploying, ensure you have these environment variables configured:

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | ✅ Yes | Google Gemini API key (server-side) |
| `VITE_GOOGLE_MAPS_API_KEY` | ❌ Optional | Google Maps API key for browser |
| `NODE_ENV` | Recommended | Set to `production` |
| `PORT` | Optional | Port number (defaults to 3000) |

### Firebase Configuration

Don't forget to set up your Firebase project:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or use existing
3. Enable Firestore Database
4. Enable Google Authentication
5. Update Firebase config in `src/lib/firebase.ts` with your project credentials
6. Deploy Firestore security rules from `firestore.rules`

## 🧪 Testing

Run the full test suite (unit, integration, and component tests via Vitest + React Testing Library):
```bash
npm test
```

Other test commands:
```bash
npm run test:watch      # Watch mode
npm run test:coverage   # Coverage report
npm run lint            # TypeScript type checking
```

Clean build artifacts:
```bash
npm run clean
```

## 📝 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server on port 3000 |
| `npm run build` | Build the frontend bundle |
| `npm start` | Start production server |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run TypeScript type checking |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run clean` | Remove build artifacts |

## 🔐 Security

- API keys are server-side only and never exposed to the browser
- Firebase security rules enforce data access controls
- Privacy consent verification before processing user data
- Input validation and sanitization on all endpoints
- No data fabrication - AI only extracts and structures provided information

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Google Gemini API for AI intelligence
- Firebase for backend infrastructure
- The open-source community for the amazing tools and libraries

## 📞 Support

For questions or support, please open an issue on GitHub or contact the maintainers.

**Built with ❤️ for emergency response and societal benefit**

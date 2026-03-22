# TrustFirst Finance

**Privacy-First Personal Finance Manager for DevHack 7.0**

A React Native mobile app that puts you in complete control of your financial data with AI-powered insights—no bank logins required. All your data stays on your device.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Running the App](#running-the-app)
- [Using the App](#using-the-app)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)

---

## Features

### Core Capabilities
- **Privacy First**: All data stored locally on your device using AsyncStorage
- **AI-Powered Insights**: OpenCloud AI for purchase advice and financial analysis
- **Smart Analytics**: Real-time spending projections and visual trends
- **Budget Management**: Category-wise budgets with AI auto-allocation
- **Savings Goals**: Track progress toward big purchases
- **AI Chat Assistant**: Ask financial questions and get personalized advice

### Key Features
- **Confidence Meter**: AI analyzes if you can afford a purchase (4-factor model)
- **AI Strategist**: Comprehensive financial health report with safety checks
- **Transaction Management**: Manual entry, UPI simulation, SMS parsing
- **Visual Analytics**: Pie charts, bar graphs, spending trends
- **Smart Budgeting**: Auto-calculate budgets or set custom limits
- **Bill Tracking**: Manage rent, SIPs, subscriptions with reminders
- **Split Bills**: Share expenses with friends (Splitwise-style)
- **Dark/Light Themes**: Toggle between modes

---

## Tech Stack

**Frontend**:
- React Native 0.81.5
- Expo 54.0
- React Navigation 7.x
- AsyncStorage for local data
- React Native Chart Kit for visualizations

**Backend**:
- Node.js with Express
- OpenCloud AI for intelligent insights
- CORS enabled for mobile communication

---

## Prerequisites

Before you begin, make sure you have these installed:

1. **Node.js** (version 16 or higher)
   - Download from: https://nodejs.org/
   - Verify: `node --version`

2. **npm** (comes with Node.js)
   - Verify: `npm --version`

3. **Expo Go App** (on your phone)
   - Android: https://play.google.com/store/apps/details?id=host.exp.exponent
   - iOS: https://apps.apple.com/app/expo-go/id982107779

4. **Git** (optional, for cloning)
   - Download from: https://git-scm.com/

---

## Installation & Setup

### Step 1: Clone or Download the Project

**Option A: Using Git**
```bash
git clone <repository-url>
cd Team24
```

**Option B: Download ZIP**
- Download and extract the ZIP file
- Open terminal/command prompt in the `Team24` folder

### Step 2: Install Frontend Dependencies

```bash
npm install
```

This will install all React Native and Expo packages. It may take 2-3 minutes.

### Step 3: Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

This installs the AI server dependencies.

### Step 4: Configure Backend (IMPORTANT)

The backend needs an OpenCloud API key to work.

1. Go to `backend` folder
2. Copy `.env.example` to `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
   (On Windows: `copy .env.example .env`)

3. Open `.env` file and add your OpenCloud API key:
   ```
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   ```

> **Note**: Get your API key from OpenCloud dashboard. Without this, AI features won't work.

---

## Running the App

You need to run TWO things: the backend server and the mobile app.

### Terminal 1: Start Backend Server

```bash
cd backend
node server.js
```

You should see:
```
Server running on http://localhost:3000
```

**Keep this terminal open!** The backend must run while using the app.

### Terminal 2: Start Mobile App

Open a NEW terminal window in the main `Team24` folder:

```bash
npx expo start -c
```

You'll see a QR code in the terminal.

> **CRITICAL**: Your laptop and your phone MUST be on the **SAME Wi-Fi network**. If they are on different networks (e.g., LAN vs 4G), the app will not load.

### Step 3: Open on Your Phone

1. Open **Expo Go** app on your phone
2. **Android**: Tap "Scan QR Code" and scan the terminal QR code
3. **iOS**: Open Camera app, scan QR code, tap notification
4. App will load (may take 30-60 seconds first time)

---

## Using the App

### First Time Setup

1. **Sign Up**
   - Tap "Sign Up"
   - Enter email or mobile number
   - Create a password (minimum 6 characters)

2. **Onboarding**
   - The app will ask for your monthly income
   - Set your initial wallet balance (Cash + Bank)

3. **Profile Setup** (Optional but Recommended)
   - Tap Profile icon (top right)
   - Add fixed bills, SIPs, subscriptions
   - These help with projections and alerts

### Daily Usage

**To Track Expenses:**
- Tap "Cash Transaction" for physical cash spent
- Tap "UPI Transaction" to simulate digital payments
- Tap "Scan SMS" to auto-detect from bank messages (mock)

**To Check Affordability:**
- Tap "Confidence Meter"
- Enter item name and price
- Get AI-powered analysis

**To Chat with AI:**
- Tap the floating chat button (bottom right)
- Ask questions like "Can I afford a laptop?"

**To Set Budgets:**
- Tap "Budgets" from Quick Actions
- Set limits per category
- Or tap ✨ icon for AI auto-allocation

**To View Analytics:**
- Tap "Statistics" for visual breakdown
- See pie charts and spending trends

---

## Project Structure

```
Team24/
│
├── screens/              # All app screens (18 files)
│   ├── HomeScreen.js           # Main dashboard
│   ├── ConfidenceMeterScreen.js # Purchase analysis
│   ├── CategoryBudgetScreen.js  # Budget management
│   ├── FinancialStrategistScreen.js # AI health report
│   ├── AIChatScreen.js          # AI assistant
│   ├── StatisticsScreen.js      # Analytics
│   └── ...
│
├── context/
│   └── ThemeContext.js   # Dark/Light theme management
│
├── utils/
│   ├── storage.js        # All data logic & calculations
│   └── smsParser.js      # SMS parsing utilities
│
├── constants/
│   └── colors.js         # App color scheme
│
├── backend/              # AI Server
│   ├── server.js         # Express server with OpenCloud AI
│   ├── package.json
│   ├── .env.example      # Template for API keys
│   └── .env              # YOUR API keys (create this!)
│
├── App.js                # Main app entry & navigation
├── package.json          # Frontend dependencies
└── README.md             # This file
```

---

## Configuration

### For Physical Device Testing

If your phone and computer are on different networks, update the backend URL:

1. Find your computer's IP address:
   - **Windows**: Open CMD, type `ipconfig`, look for IPv4
   - **Mac/Linux**: Open Terminal, type `ifconfig`, look for inet

2. Update these files with your IP:
   - `screens/AIChatScreen.js` (line ~145)
   - `screens/ConfidenceMeterScreen.js` (line ~250)

   Change from:
   ```javascript
   fetch('http://10.200.94.147:3000/api/chat', ...)
   ```
   To:
   ```javascript
   fetch('http://YOUR_IP_HERE:3000/api/chat', ...)
   ```

### Backend Environment Variables

Edit `backend/.env`:

```env
# Required for AI features
OPENROUTER_API_KEY=your_opencloud_api_key

# Optional (defaults shown)
PORT=3000
```

---

## Troubleshooting

### "Cannot connect to backend"
- Make sure backend is running (`node server.js` in backend folder)
- Check if port 3000 is free
- Verify IP address if using physical device

### "Metro Bundler error"
- Run `npx expo start -c` (the `-c` clears cache)
- Delete `node_modules` and run `npm install` again

### "Expo Go can't connect"
- Ensure phone and computer are on same WiFi
- Try scanning QR code again
- Restart Expo Go app

### "AI features not working"
- Check backend terminal for errors
- Verify `.env` file exists in `backend/` folder
- Confirm API key is correct
- Make sure backend is running

### App crashes on startup
- Check Node.js version: `node --version` (should be 16+)
- Clear Expo cache: `npx expo start -c`
- Reinstall dependencies: `rm -rf node_modules && npm install`

### "Module not found" errors
- Run `npm install` in main folder
- Run `npm install` in backend folder
- Restart Metro bundler

---

## Important Notes

1. **Backend Must Run**: The AI features (Chat, Confidence Meter, Strategist) require the backend server to be running.

2. **Data is Local**: All your financial data is stored only on your device. Deleting the app will erase your data.

3. **No Real Banking**: This is a demo app. It doesn't connect to real bank accounts.

4. **API Key Required**: Get an OpenCloud API key for AI features to work.

---

## Innovation Highlights

- **Privacy-First Architecture**: Zero cloud storage, complete user control
- **AI-Driven Intelligence**: Context-aware advisor with your full financial picture
- **Smart Auto-Budgeting**: AI calculates optimal category allocations (50/30/20 rule)
- **Comprehensive Solution**: 50+ features in a production-ready app

---

## Team Information

**Team**: Team 24  
**Event**: DevHack 7.0  
**Category**: Fintech  
**Theme**: Trust-First Technology

---

## Support

If you encounter issues:
1. Check the [Troubleshooting](#troubleshooting) section
2. Ensure all prerequisites are installed
3. Verify backend is running
4. Check terminal/console for error messages

---

## License

Submitted for DevHack 7.0 hackathon evaluation.

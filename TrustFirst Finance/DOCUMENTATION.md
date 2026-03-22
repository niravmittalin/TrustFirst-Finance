# 📘 TrustFirst Finance - Feature Documentation

This document provides a detailed breakdown of every feature implemented in **TrustFirst Finance**, explaining the user flow, underlying logic, and technical details.

---

## 🏗️ Core Architecture
**Philosophy**: "Your Data, Your Device."
- **Local Storage**: All data (transactions, profiles, budgets) is stored locally using `AsyncStorage`. We do not send financial data to any cloud database.
- **AI Privacy**: When using AI features (Chat/Confidence Meter), only the specific necessary context (anonymized) is sent to the LLM for processing.

---

## 🏠 1. Home Dashboard
The central command center for financial health.

- **Wallet Card**: Displays "Total Balance" alongside a breakdown of "Physical Cash" vs "Bank/UPI".
- **Real-Time Savings**: Shows calculated savings (`Total Balance - Monthly Expenses`). If income is set, it also shows the savings percentage.
- **Spending Pace**:
  - **Actual**: What you have spent Today, This Week, and This Month.
  - **Projected**: AI-driven projection of what you *will* spend by end of week/month based on current habits.
- **Smart Alerts**:
  - **Low Cash**: Warns if physical cash drops below your safety limit.
  - **Overspending**: Warns if today's spending exceeds your daily average.
- **Quick Actions**: 2x4 grid giving instant access to all tools (UPI, Cash, Goals, Budgets, etc.).

---

## 💸 2. Transaction Methods

### A. Manual Expense (Cash)
- **Purpose**: Log physical cash spending instantly.
- **Features**:
  - Custom Category selection.
  - **Backdating**: Ability to add transactions for past dates.
  - **Notes**: Add optional descriptions.
- **Logic**: Instantly deducts from the "Cash" wallet balance.

### B. UPI Simulator (Digital)
- **Purpose**: Simulate the authentic UPI payment experience without real banking.
- **Features**:
  - **Merchant Learning**: Remembers categories for merchants (e.g., "Starbucks" -> "Food"). Next time you pay "Starbucks", it auto-selects "Food".
  - **Bill Splitting Prompt**: After a large payment, asks if you want to split this bill with friends.
  - **Auto-Bill Deduction**: If paying a known bill (e.g., "Netflix"), it asks to mark that specific bill as Paid for the month.
- **Logic**: Deducts from the "Bank" wallet balance.

### C. SMS Scanner (Simulation)
- **Purpose**: Detect transactions from bank SMS alerts.
- **Implementation**:
  - Since we cannot read real SMS on Expo Go, we implemented a **Realistic Simulation**.
  - **Batch Scanning**: Detects 1-3 random transactions at once (e.g., Uber, Zomato, Amazon, Rent).
  - **One-Tap Log**: "Add All" button to add multiple detected transactions to your ledger instantly.

---

## 🧠 3. Financial Intelligence (AI)

### A. Confidence Meter 🌡️
*The "Can I afford this?" Tool.*
- **Input**: User enters Item Name (e.g., "Sony Headphones") and Price (e.g., "₹5000").
- **4-Factor Analysis**:
  1.  **Budget Impact**: Does this breach your category limits?
  2.  **Cash Safety**: Will this leave you with enough emergency cash?
  3.  **Commitment Strain**: Do you have upcoming bills (Rent/SIP) that this money is needed for?
  4.  **Spending Pace**: Are you already overspending this month?
- **Output**: A score (0-100%) and a verdict (Safe / Caution / Unsafe).
- **AI Opinion**: "Ask AI" button gets a sarcastic/witty second opinion from the LLM.

### B. TrustFirst AI Strategist ♟️
*Your Monthly Health Check-up.*
- **Function**: Generates a comprehensive report on your financial status.
- **Analysis Includes**:
  - **Savings Rate**: Are you saving enough (50/30/20 rule)?
  - **Fixed Cost Ratio**: Are your bills too high for your income?
  - **Discretionary Spending**: Are you spending too much on "Wants"?
  - **Safety Net**: Do you have enough cash coverage for bills?
  - **Investment Check**: Are you investing (SIPs) at all?
- **Output**: A Markdown-formatted report with actionable advice.

### C. AI Chat Assistant 💬
- **Context-Aware**: The chatbot knows your current balance, recent transactions, and income.
- **Capabilities**: Ask "How much did I spend on food?", "Can I afford a trip?", or "Roast my spending."
- **Privacy**: Context is injected into the system prompt anonymously.

---

## 📉 4. Budgeting & Goals

### A. Category Budgets 📊
- **Visuals**: Progress bars showing `Spent / Limit` for each category (Food, Travel, etc.).
- **Color Coding**: Green (Safe), Orange (Warning > 80%), Red (Exceeded).
- **AI Auto-Allocation ✨**:
  - Calculates "Disposable Income" (`Income - Bills - SIPs`).
  - Automatically distributes this remaining amount into category budgets based on the **50/30/20 rule** (50% Needs, 30% Wants, 20% Savings).

### B. Savings Goals 🏆
- **Purpose**: Track progress for specific targets (e.g., "New Laptop", "Goa Trip").
- **Visuals**: Circular progress rings showing percentage achieved.
- **Actions**: "Add Funds" moves money from your generic savings to this specific goal.

---

## 🛠️ 5. Utilities & Tools

### A. Commitments (Bills & SIPs) 📅
- **Tracking**: Manage recurring payments (Rent, Netflix, SIPs).
- **Countdown**: Shows "Due in X days" or "Overdue".
- **Payment**: "Mark Paid" button instantly deducts the amount from your wallet and updates the status.
- **Editing**: Modify due dates and amounts on the fly.

### B. Split Bills (Splitwise Integration) 👥
- **Expense Sharing**: Log expenses shared with friends.
- **Split Modes**:
  - **Equal**: 50/50 split.
  - **Custom**: Define exact amounts (e.g., "Friend owes ₹300 of ₹1000").
- **Debt Tracking**: Dashboard shows "You Owe" vs "Owed to You".
- **Settlement**: "Settle Up" button clears debts.

### C. Statistics 🥧
- **Visualization**:
  - **Pie Chart**: Visual breakdown of expenses by category.
  - **Bar Chart**: Income vs Expense comparison.
- **Filters**: View data by "This Month", "Last Month", or "All Time".
- **Swipeable**: Smooth gesture navigation between charts.

### D. Profile & Settings ⚙️
- **Personal Details**: Edit Name, Income, and Safe Cash Limit.
- **Theme**: Toggle Dark/Light mode.
- **Data Management**: Logout (clears session, keeps data) or Reset Data.

---

## 🔐 Security Features

- **Auth**: Simple but secure Pin/Password login.
- **Multi-User**: Supports multiple users on the same device (isolated data buckets).
- **Session**: Auto-logout capability.

---

*Documentation generated for DevHack 7.0 - Team 24*

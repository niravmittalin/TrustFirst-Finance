import AsyncStorage from '@react-native-async-storage/async-storage';



// Keys Templates
// Keys Templates
const USER_PROFILE_PREFIX = 'profile_';
const CASH_BALANCE_PREFIX = 'cash_balance_';
const BANK_BALANCE_PREFIX = 'bank_balance_';
const TRANSACTIONS_PREFIX = 'txs_';
const KNOWN_PEERS_PREFIX = 'known_peers_';
const CATEGORIES_PREFIX = 'categories_';
const AUTH_USERS_KEY = 'auth_users_map'; // { "user1": "pass1", "user2": "pass2" }
const CURRENT_USER_KEY = 'active_session_user';

// --- Session Management ---
export const getCurrentUser = async () => {
    return await AsyncStorage.getItem(CURRENT_USER_KEY);
};

export const setCurrentUser = async (userId) => {
    await AsyncStorage.setItem(CURRENT_USER_KEY, userId);
};

export const logoutUser = async () => {
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
};

// --- Auth Utilities ---
export const registerUser = async (identifier, password) => {
    const json = await AsyncStorage.getItem(AUTH_USERS_KEY);
    const users = json ? JSON.parse(json) : {};

    if (users[identifier]) {
        throw new Error("User already exists");
    }

    users[identifier] = password;
    await AsyncStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
    return true;
};

export const verifyUser = async (identifier, password) => {
    const json = await AsyncStorage.getItem(AUTH_USERS_KEY);
    const users = json ? JSON.parse(json) : {};
    return users[identifier] === password;
};

// --- Helpers to get scoped keys ---
const getScopedKey = async (prefix) => {
    const userId = await getCurrentUser();
    if (!userId) return null;
    return `${prefix}${userId}`;
};

// --- User Profile ---
export const getUserProfile = async () => {
    const key = await getScopedKey(USER_PROFILE_PREFIX);
    if (!key) return {};
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : {};
};

export const saveUserProfile = async (updates) => {
    const key = await getScopedKey(USER_PROFILE_PREFIX);
    if (!key) return;

    // Merge with existing
    const existingJson = await AsyncStorage.getItem(key);
    const existing = existingJson ? JSON.parse(existingJson) : {};
    const merged = { ...existing, ...updates };

    await AsyncStorage.setItem(key, JSON.stringify(merged));
};

// --- Theme Preference ---
const THEME_KEY = 'app_theme_preference';
export const getThemePreference = async () => {
    return await AsyncStorage.getItem(THEME_KEY); // 'light' | 'dark' | null
};

export const saveThemePreference = async (theme) => {
    await AsyncStorage.setItem(THEME_KEY, theme);
};

// --- Wallet ---
export const getWalletBalance = async () => {
    const cashKey = await getScopedKey(CASH_BALANCE_PREFIX);
    const bankKey = await getScopedKey(BANK_BALANCE_PREFIX);

    if (!cashKey || !bankKey) return { total: 0, cash: 0, bank: 0 };

    const cashVal = await AsyncStorage.getItem(cashKey);
    const bankVal = await AsyncStorage.getItem(bankKey);

    const cash = cashVal ? parseFloat(cashVal) : 0;
    const bank = bankVal ? parseFloat(bankVal) : 0;

    return {
        total: cash + bank,
        cash: cash,
        bank: bank
    };
};

export const updateWalletBalance = async (newAmount, type = 'cash') => {
    // type: 'cash' | 'bank'
    const prefix = type === 'bank' ? BANK_BALANCE_PREFIX : CASH_BALANCE_PREFIX;
    const key = await getScopedKey(prefix);

    if (key) await AsyncStorage.setItem(key, newAmount.toString());

    return getWalletBalance();
};

// --- Transaction Log ---
export const getTransactions = async () => {
    const key = await getScopedKey(TRANSACTIONS_PREFIX);
    if (!key) return [];
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
};

export const addTransaction = async (transaction) => {
    const existing = await getTransactions();
    const newTx = {
        ...transaction,
        id: Date.now().toString(),
        date: transaction.date || new Date().toISOString()
    };
    const updated = [newTx, ...existing];

    const key = await getScopedKey(TRANSACTIONS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));

    return updated;
};

// --- Intelligence: Known Peers & Categories ---
export const getKnownPeers = async () => {
    const key = await getScopedKey(KNOWN_PEERS_PREFIX);
    if (!key) return {};
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : {};
};

export const saveKnownPeer = async (upiId, category) => {
    const peers = await getKnownPeers();
    peers[upiId] = category;

    const key = await getScopedKey(KNOWN_PEERS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(peers));
    return peers;
};

// --- Commitments Tracking ---
const PAID_COMMITMENTS_PREFIX = 'paid_commitments_'; // Stores simple list of IDs paid this month

export const getPaidCommitments = async () => {
    const key = await getScopedKey(PAID_COMMITMENTS_PREFIX);
    if (!key) return [];

    const json = await AsyncStorage.getItem(key);
    // For a real app, we'd reset this monthly. For MVP demo, we persist.
    // If we wanted to be smarter: { "2023-10-01": true, ... }
    return json ? JSON.parse(json) : [];
};

export const markCommitmentAsPaid = async (commitmentId) => {
    const paidList = await getPaidCommitments();
    if (!paidList.includes(commitmentId)) {
        const updated = [...paidList, commitmentId];
        const key = await getScopedKey(PAID_COMMITMENTS_PREFIX);
        if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
        return updated;
    }
    return paidList;
};

export const unmarkCommitmentAsPaid = async (commitmentId) => { // Optional utility
    const paidList = await getPaidCommitments();
    const updated = paidList.filter(id => id !== commitmentId);

    const key = await getScopedKey(PAID_COMMITMENTS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

const MANUAL_COMMITMENTS_PREFIX = 'manual_commitments_';

export const getManualCommitments = async () => {
    const key = await getScopedKey(MANUAL_COMMITMENTS_PREFIX);
    if (!key) return [];
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
};

export const saveManualCommitment = async (commitment) => {
    const current = await getManualCommitments();
    const updated = [...current, commitment];
    const key = await getScopedKey(MANUAL_COMMITMENTS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

export const deleteManualCommitment = async (id) => {
    const current = await getManualCommitments();
    const updated = current.filter(c => c.id !== id);
    const key = await getScopedKey(MANUAL_COMMITMENTS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

export const getCategories = async () => {
    const key = await getScopedKey(CATEGORIES_PREFIX);
    if (!key) return ['Food & Dining', 'Groceries', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Health', 'Travel']; // Default categories
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : ['Food & Dining', 'Groceries', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Health', 'Travel'];
};

export const addCategory = async (newCategory) => {
    const categories = await getCategories();
    // Avoid duplicates
    if (!categories.includes(newCategory)) {
        const updated = [...categories, newCategory];
        const key = await getScopedKey(CATEGORIES_PREFIX);
        if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
        return updated;
    }
    return categories;
};

// --- Intelligence: Spending Calculation ---
export const calculateSpendingPace = async () => {
    const txs = await getTransactions();
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    // 1. Calculate Monthly Projection (Calendar Days Basis)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const currentDayOfMonth = now.getDate(); // e.g. 24

    const monthTxs = txs.filter(t => {
        const d = new Date(t.date);
        return d >= startOfMonth && d <= now && t.type === 'expense';
    });
    const monthTotal = monthTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    // Reverted Logic: Divide by calendar days passed (e.g. 24)
    const projectedMonthly = (monthTotal / Math.max(1, currentDayOfMonth)) * daysInMonth;


    // 2. Calculate Weekly Projection
    const dayOfWeek = now.getDay(); // 0(Sun) - 6(Sat).
    const daysSinceMonday = (dayOfWeek + 6) % 7;
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - daysSinceMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const weekTxs = txs.filter(t => {
        const d = new Date(t.date);
        return d >= startOfWeek && d <= now && t.type === 'expense';
    });
    const weekTotal = weekTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    // Divisor is simply days passed since Monday
    const daysPassedInWeek = daysSinceMonday + 1;
    const projectedWeekly = (weekTotal / daysPassedInWeek) * 7;

    // 3. Today's Total
    const todayTotal = txs
        .filter(t => t.date.startsWith(todayStr) && t.type === 'expense')
        .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    // 4. Calculate Average Daily Spend (Last 30 Days, excluding today for fair comparison)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    yesterday.setHours(23, 59, 59, 999);

    const past30DaysTxs = txs.filter(t => {
        const d = new Date(t.date);
        return d >= thirtyDaysAgo && d <= yesterday && t.type === 'expense';
    });

    const past30DaysTotal = past30DaysTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    // Improved Average Logic: Divide by days since first transaction in the window (max 30)
    // This handles new users who don't have 30 days of data yet.
    let divisor = 30;
    if (past30DaysTxs.length > 0) {
        // Find earliest transaction date
        const dates = past30DaysTxs.map(t => new Date(t.date).getTime());
        const minDate = Math.min(...dates);

        const diffTime = Math.abs(yesterday.getTime() - minDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        // Ensure divisor is at least 1, and at most 30
        divisor = Math.min(30, Math.max(1, diffDays));
    } else {
        // No history? Use a fallback divisor or set average to 0
        divisor = 1;
    }

    const averageDailySpend = Math.round(past30DaysTotal / divisor);

    // Warn if today's spend is strictly higher than average (and average is non-trivial)
    // Lowered threshold for responsiveness
    const isOverspending = todayTotal > averageDailySpend && averageDailySpend > 0;

    // 5. Check Category Budgets (Monthly)
    const categoryBudgets = await getCategoryBudgets();
    let categoryAlerts = [];

    // Group monthly expenses by category
    const catMap = {};
    monthTxs.forEach(t => {
        const c = t.category || 'Other';
        catMap[c] = (catMap[c] || 0) + (parseFloat(t.amount) || 0);
    });

    Object.keys(categoryBudgets).forEach(cat => {
        const budget = parseFloat(categoryBudgets[cat]) || 0;
        const spent = catMap[cat] || 0;
        if (budget > 0 && spent > budget) {
            categoryAlerts.push({
                category: cat,
                budget: budget,
                spent: spent,
                percent: Math.round((spent / budget) * 100)
            });
        }
    });

    return {
        dailyTotal: Math.round(todayTotal),
        projectedWeekly: Math.round(projectedWeekly),
        projectedMonthly: Math.round(projectedMonthly),
        actualWeekly: Math.round(weekTotal),
        actualMonthly: Math.round(monthTotal),
        averageDailySpend,
        isOverspending,
        categoryAlerts,
        status: 'Normal'
    };
};

// --- Monthly Savings Tracker ---
export const calculateMonthlySavings = async (date = new Date()) => {
    const profile = await getUserProfile();
    const income = parseFloat(profile.income || 0);

    // If no income set, savings is effectively 0 (or negative expenses)
    // But for "Savings" metric, usually we want Income - Expenses.

    const txs = await getTransactions();
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);

    const monthExpenses = txs.filter(t => {
        const d = new Date(t.date);
        return d >= startOfMonth && d <= endOfMonth && t.type === 'expense';
    }).reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const wallet = await getWalletBalance();

    // User requested formula: Savings = Total Balance - Expenditure
    // Note: This replaces the standard Income - Expenses logic.
    const savings = wallet.total - monthExpenses;

    return {
        month: date.toLocaleString('default', { month: 'short' }),
        year: date.getFullYear(),
        income: income,
        expenses: monthExpenses,
        savings: savings
    };
};

export const getSavingsHistory = async (monthsBack = 6) => {
    const history = [];
    const now = new Date();

    for (let i = 0; i < monthsBack; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const data = await calculateMonthlySavings(d);
        history.push(data);
    }
    return history;
};

// --- Splitwise Integration ---
const SPLIT_BILLS_PREFIX = 'split_bills_';

export const getSplitBills = async () => {
    const key = await getScopedKey(SPLIT_BILLS_PREFIX);
    if (!key) return [];
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
};

export const addSplitBill = async (billData) => {
    // billData: { description, amount, paidBy: 'Me'|'Friend', friendName, date, splitType: 'equal'|'custom', friendShare }
    const current = await getSplitBills();

    let friendShareAmount = 0;
    if (billData.splitType === 'custom') {
        friendShareAmount = parseFloat(billData.friendShare) || 0;
    } else {
        friendShareAmount = parseFloat(billData.amount) / 2;
    }

    const newBill = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        isSettled: false,
        friendShare: friendShareAmount,
        ...billData
    };
    const updated = [newBill, ...current];

    const key = await getScopedKey(SPLIT_BILLS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

export const settleSplitBill = async (billId) => {
    const current = await getSplitBills();
    const updated = current.map(bill =>
        bill.id === billId ? { ...bill, isSettled: true } : bill
    );

    const key = await getScopedKey(SPLIT_BILLS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

export const getSplitBalances = async () => {
    const bills = await getSplitBills();
    let youOwe = 0;
    let owedToYou = 0;

    bills.filter(b => !b.isSettled).forEach(bill => {
        // Fallback for old records without friendShare
        const share = bill.friendShare !== undefined ? bill.friendShare : (parseFloat(bill.amount) / 2);

        if (bill.paidBy === 'Me') {
            // I paid, friend owes me their share
            owedToYou += share;
        } else {
            // Friend paid, I owe my share
            // Wait, if friend paid 1000, and friendShare (friend's part) is 300, then my part is 700.
            // Oh, "friendShare" usually means "How much THE FRIEND owes" or "The FRIEND's portion"?
            // Let's standardise: "friendShare" = How much expected from Friend.
            // If I paid, friend owes me friendShare.
            // If Friend paid, I owe (Amount - friendShare).

            // Actually, for "Custom", usually we input "How much do THEY owe?".
            // If Friend paid, and I input "They owe: 300" -> This means Friend Paid 1000, and consumed 300? No.
            // If Friend paid, I usually input "I Owe: X".

            // Let's simplify UI: "How much is [Friend]'s share?"
            // If I paid 1000, Friend Share = 300 -> Friend Owes Me 300.
            // If Friend paid 1000, Friend Share = 300 -> I Owe (1000 - 300) = 700.

            if (bill.splitType === 'custom') {
                // Logic: friendShare is explicitly "What the Friend Consumed / Must Pay"
                // If Friend Paid, I owe (Total - FriendShare)
                youOwe += (parseFloat(bill.amount) - share);
            } else {
                youOwe += share; // 50/50 is symmetric
            }
        }
    });

    return { youOwe, owedToYou };
};

// --- Savings Goals ---
const SAVINGS_GOALS_PREFIX = 'savings_goals_';

export const getSavingsGoals = async () => {
    const key = await getScopedKey(SAVINGS_GOALS_PREFIX);
    if (!key) return [];
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : [];
};

export const addSavingsGoal = async (goal) => {
    // goal: { title, targetAmount, savedAmount, icon, color, deadline }
    const current = await getSavingsGoals();
    const newGoal = {
        ...goal,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        savedAmount: parseFloat(goal.savedAmount) || 0,
        targetAmount: parseFloat(goal.targetAmount) || 0
    };
    const updated = [...current, newGoal];
    const key = await getScopedKey(SAVINGS_GOALS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

export const updateSavingsGoal = async (id, amountToAdd) => {
    const current = await getSavingsGoals();
    const updated = current.map(g => {
        if (g.id === id) {
            return { ...g, savedAmount: (g.savedAmount || 0) + parseFloat(amountToAdd) };
        }
        return g;
    });
    const key = await getScopedKey(SAVINGS_GOALS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

export const deleteSavingsGoal = async (id) => {
    const current = await getSavingsGoals();
    const updated = current.filter(g => g.id !== id);
    const key = await getScopedKey(SAVINGS_GOALS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(updated));
    return updated;
};

// --- Category Budgets ---
const CATEGORY_BUDGETS_PREFIX = 'cat_budgets_';

export const getCategoryBudgets = async () => {
    const key = await getScopedKey(CATEGORY_BUDGETS_PREFIX);
    if (!key) return {};
    const json = await AsyncStorage.getItem(key);
    return json ? JSON.parse(json) : {};
};

export const saveCategoryBudgets = async (budgets) => {
    // budgets: { "Food": 5000, "Travel": 2000 }
    const key = await getScopedKey(CATEGORY_BUDGETS_PREFIX);
    if (key) await AsyncStorage.setItem(key, JSON.stringify(budgets));
    return budgets;
};

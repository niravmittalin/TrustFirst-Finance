import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { parseBankSMS, MOCK_SMS } from '../utils/smsParser';
import { addTransaction, updateWalletBalance, getWalletBalance, calculateSpendingPace, getUserProfile, logoutUser, calculateMonthlySavings } from '../utils/storage';

export default function HomeScreen({ navigation }) {
    const { colors, theme } = useTheme();
    const [balance, setBalance] = useState({ total: 0, cash: 0, bank: 0 });
    const [pace, setPace] = useState({
        dailyTotal: 0,
        projectedWeekly: 0,
        projectedMonthly: 0,
        actualWeekly: 0,
        actualMonthly: 0
    });
    const [savingsData, setSavingsData] = useState(null);
    const [lowCashWarning, setLowCashWarning] = useState(null); // null or { current: 100, limit: 500 }
    const [overspendingWarning, setOverspendingWarning] = useState(null); // null or { current: 500, average: 300 }
    const [budgetAlerts, setBudgetAlerts] = useState([]); // [{ category: 'Food', budget: 2000, spent: 2500 }]
    const [userName, setUserName] = useState('Friend');

    const handleLogout = async () => {
        Alert.alert("Logout", "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Logout",
                style: 'destructive',
                onPress: async () => {
                    await logoutUser();
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'Login' }],
                    });
                }
            }
        ]);
    };

    const handleScanSMS = () => {
        Alert.alert(
            "SMS Permission",
            "Allow TrustFirst to scan your inbox for transaction SMS?",
            [
                { text: "Deny", style: "cancel" },
                {
                    text: "Allow",
                    onPress: () => startSimulation()
                }
            ]
        );
    };

    const startSimulation = () => {
        // Fake Loading
        Alert.alert("Scanning...", "Reading recent messages...");

        setTimeout(() => {
            // Randomly decide to find 1, 2, or 3 transactions (Weighted: mostly 1, sometimes 2 or 3)
            const countRoll = Math.random();
            let count = 1;
            if (countRoll > 0.7) count = 2;
            if (countRoll > 0.9) count = 3;

            const detected = [];

            // Pick 'count' random unique messages
            const shuffled = [...MOCK_SMS].sort(() => 0.5 - Math.random());
            const selected = shuffled.slice(0, count);

            selected.forEach(msg => {
                const data = parseBankSMS(msg);
                if (data.isDebit && data.amount) {
                    detected.push(data);
                }
            });

            if (detected.length > 0) {
                const totalAmount = detected.reduce((sum, d) => sum + parseFloat(d.amount), 0);

                // Build Message
                let msg = "";
                if (detected.length === 1) {
                    msg = `Found: ₹${detected[0].amount} spent at ${detected[0].merchant}.`;
                } else {
                    msg = `Found ${detected.length} new transactions:\n`;
                    detected.forEach(d => {
                        msg += `- ₹${d.amount} at ${d.merchant}\n`;
                    });
                    msg += `\nTotal Found: ₹${totalAmount}`;
                }
                msg += "\n\nAdd all to your log?";

                Alert.alert(
                    detected.length === 1 ? "Transaction Found" : `${detected.length} Transactions Found`,
                    msg,
                    [
                        { text: "Ignore", style: "cancel" },
                        {
                            text: "Add All",
                            onPress: async () => {
                                for (const d of detected) {
                                    await addTransaction({
                                        title: d.merchant,
                                        amount: d.amount,
                                        type: 'expense',
                                        category: 'Auto-SMS'
                                    });
                                }
                                Alert.alert("Success", `Added ${detected.length} transactions!`);
                                loadData(); // Refresh UI
                            }
                        }
                    ]
                );
            } else {
                Alert.alert("No Transaction", "Could not find any new recognizable transactions.");
            }
        }, 1500);
    };

    const loadData = async () => {
        const b = await getWalletBalance();
        const p = await calculateSpendingPace();
        const s = await calculateMonthlySavings(); // Fetch savings
        const profile = await getUserProfile();

        setBalance(b);
        setPace(p);
        setSavingsData(s);

        if (profile.name) {
            setUserName(profile.name);
        }

        // Check Warning
        if (profile.minCash) {
            const limit = parseFloat(profile.minCash);
            if (limit > 0 && b.cash < limit) {
                setLowCashWarning({ current: b.cash, limit: limit });
            } else {
                setLowCashWarning(null);
            }
        }

        // Check Overspending Warning
        if (p.isOverspending) {
            setOverspendingWarning({ current: p.dailyTotal, average: p.averageDailySpend });
        } else {
            setOverspendingWarning(null);
        }

        // Check Budget Alerts
        if (p.categoryAlerts && p.categoryAlerts.length > 0) {
            setBudgetAlerts(p.categoryAlerts);
        } else {
            setBudgetAlerts([]);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={false} onRefresh={loadData} tintColor={colors.primary} />}
            >
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={[styles.greeting, { color: colors.textGrey }]}>Hi {userName},</Text>
                        <Text style={[styles.title, { color: colors.primary }]}>TrustFirst Finance</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.logoutBtn}>
                            <Ionicons name="person-circle-outline" size={24} color={colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                            <Ionicons name="log-out-outline" size={24} color={colors.danger} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Persistent Warning Banner (Low Cash) */}
                {lowCashWarning && (
                    <View style={styles.warningBanner}>
                        <Ionicons name="warning" size={24} color="#C62828" style={{ marginRight: 10 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.warningTitle}>Low Cash Alert</Text>
                            <Text style={styles.warningText}>
                                Your cash (₹{lowCashWarning.current.toLocaleString()}) is below your safe limit of ₹{lowCashWarning.limit.toLocaleString()}.
                            </Text>
                        </View>
                    </View>
                )}

                {/* Overspending Banner (General) */}
                {overspendingWarning && (
                    <View style={[styles.warningBanner, { backgroundColor: '#FFF3E0', borderColor: '#FFE0B2' }]}>
                        <Ionicons name="trending-up" size={24} color="#F57C00" style={{ marginRight: 10 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.warningTitle, { color: '#E65100' }]}>Spending Alert</Text>
                            <Text style={[styles.warningText, { color: '#EF6C00' }]}>
                                You've spent ₹{overspendingWarning.current.toLocaleString()} today, which is higher than your daily average of ₹{overspendingWarning.average.toLocaleString()}.
                            </Text>
                        </View>
                    </View>
                )}

                {/* Category Budget Alerts */}
                {budgetAlerts.map((alert, index) => (
                    <View key={index} style={[styles.warningBanner, { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2' }]}>
                        <Ionicons name="alert-circle" size={24} color="#D32F2F" style={{ marginRight: 10 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.warningTitle, { color: '#C62828' }]}>Budget Exceeded ({alert.category})</Text>
                            <Text style={[styles.warningText, { color: '#B71C1C' }]}>
                                You've spent ₹{alert.spent.toLocaleString()} (Budget: ₹{alert.budget.toLocaleString()}).
                            </Text>
                        </View>
                    </View>
                ))}

                {/* Wallet Card */}
                <View style={[styles.card, { backgroundColor: colors.primary }]}>
                    <View style={styles.cardHeader}>
                        <Text style={[styles.cardLabel, { color: colors.secondary }]}>Total Balance</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('WalletEdit')}>
                            <Ionicons name="pencil" size={18} color="rgba(255,255,255,0.8)" />
                        </TouchableOpacity>
                    </View>
                    <Text style={[styles.balance, { color: colors.white }]}>₹ {balance.total.toLocaleString('en-IN')}</Text>

                    <View style={{ flexDirection: 'row', marginTop: 12, backgroundColor: 'rgba(0,0,0,0.1)', padding: 8, borderRadius: 8 }}>
                        <View style={{ flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.2)' }}>
                            <Text style={{ color: colors.white, fontSize: 12, opacity: 0.8 }}>UPI / Bank</Text>
                            <Text style={{ color: colors.white, fontWeight: '700', fontSize: 16 }}>₹ {balance.bank.toLocaleString('en-IN')}</Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'center' }}>
                            <Text style={{ color: colors.white, fontSize: 12, opacity: 0.8 }}>Physical Cash</Text>
                            <Text style={{ color: colors.white, fontWeight: '700', fontSize: 16 }}>₹ {balance.cash.toLocaleString('en-IN')}</Text>
                        </View>
                    </View>
                </View>

                {/* Actual Spending Overview */}
                <View style={[styles.insightCard, { marginBottom: 20, backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="wallet-outline" size={20} color={colors.primary} style={{ marginRight: 8 }} />
                        <Text style={[styles.cardLabel, { color: colors.secondary }]}>Real Spending</Text>
                    </View>

                    <View style={styles.paceRow}>
                        <View style={styles.paceCol}>
                            <Text style={[styles.mediumNum, { color: colors.textDark }]}>₹{pace.dailyTotal.toLocaleString('en-IN')}</Text>
                            <Text style={[styles.smallLabel, { color: colors.textGrey }]}>Today</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <View style={styles.paceCol}>
                            <Text style={[styles.mediumNum, { color: colors.textDark }]}>₹{pace.actualWeekly.toLocaleString('en-IN')}</Text>
                            <Text style={[styles.smallLabel, { color: colors.textGrey }]}>This Week</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <View style={styles.paceCol}>
                            <Text style={[styles.mediumNum, { color: colors.textDark }]}>₹{pace.actualMonthly.toLocaleString('en-IN')}</Text>
                            <Text style={[styles.smallLabel, { color: colors.textGrey }]}>This Month</Text>
                        </View>
                    </View>
                </View>

                {/* Spending Pace (AI Insight) */}
                <View style={[styles.insightCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="analytics" size={20} color={colors.primary} style={{ marginRight: 8 }} />
                        <Text style={[styles.cardLabel, { color: colors.secondary }]}>Projected Spendings</Text>
                    </View>

                    <View style={styles.paceRow}>
                        <View style={styles.paceCol}>
                            <Text style={[styles.mediumNum, { color: colors.textDark }]}>₹{pace.projectedWeekly.toLocaleString('en-IN')}</Text>
                            <Text style={[styles.smallLabel, { color: colors.textGrey }]}>Week Spending</Text>
                        </View>
                        <View style={[styles.divider, { backgroundColor: colors.border }]} />
                        <View style={styles.paceCol}>
                            <Text style={[styles.mediumNum, { color: colors.textDark }]}>₹{pace.projectedMonthly.toLocaleString('en-IN')}</Text>
                            <Text style={[styles.smallLabel, { color: colors.textGrey }]}>Month Spending</Text>
                        </View>
                    </View>
                </View>

                {/* Monthly Savings Card */}
                {savingsData && (
                    <View style={[styles.insightCard, { backgroundColor: colors.cardBg, borderColor: colors.border, marginTop: 20 }]}>
                        <View style={styles.cardHeaderRow}>
                            <Ionicons name="trending-up" size={20} color={colors.success} style={{ marginRight: 8 }} />
                            <Text style={[styles.cardLabel, { color: colors.secondary }]}>Current Savings</Text>
                        </View>

                        <View style={{ marginTop: 8 }}>
                            <Text style={[styles.balance, { color: colors.textDark, fontSize: 32 }]}>
                                ₹{savingsData.savings.toLocaleString('en-IN')}
                            </Text>
                            <Text style={[styles.smallLabel, { color: colors.textGrey, width: '100%', textAlign: 'left' }]}>
                                {savingsData.income > 0 ?
                                    `${((savingsData.savings / savingsData.income) * 100).toFixed(1)}% of your income saved`
                                    : "Set income in profile to see %"}
                            </Text>
                        </View>
                    </View>
                )}

                {/* View History Link */}
                {/* View History & Stats Links */}
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
                    <TouchableOpacity
                        style={[
                            styles.historyBtn,
                            { flex: 1, backgroundColor: colors.cardBg, justifyContent: 'center', height: 48, borderRadius: 12, marginBottom: 0 }
                        ]}
                        onPress={() => navigation.navigate('History')}
                    >
                        <Ionicons name="list" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                        <Text style={[styles.historyText, { color: colors.primary }]}>History</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.historyBtn,
                            { flex: 1, backgroundColor: colors.cardBg, justifyContent: 'center', height: 48, borderRadius: 12, marginBottom: 0 }
                        ]}
                        onPress={() => navigation.navigate('Statistics')}
                    >
                        <Ionicons name="pie-chart" size={18} color={colors.primary} style={{ marginRight: 8 }} />
                        <Text style={[styles.historyText, { color: colors.primary }]}>Statistics</Text>
                    </TouchableOpacity>
                </View>

                {/* Quick Actions */}
                <Text style={[styles.sectionTitle, { color: colors.textDark }]}>Quick Actions</Text>
                <View style={styles.actionsGrid}>
                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('UPISimulator')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#E3F2FD' }]}>
                            <Ionicons name="qr-code-outline" size={28} color="#2196F3" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>UPI Transaction</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('ConfidenceMeter')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#E8F5E9' }]}>
                            <Ionicons name="speedometer-outline" size={28} color="#4CAF50" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Confidence Meter</Text>
                    </TouchableOpacity>
                </View>

                <View style={[styles.actionsGrid, { marginTop: 16 }]}>
                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('ManualExpense')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#FFF3E0' }]}>
                            <Ionicons name="add" size={28} color="#FF9800" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Cash Transaction</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('Commitments')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#F3E5F5' }]}>
                            <Ionicons name="calendar-outline" size={28} color="#9C27B0" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Bills</Text>
                    </TouchableOpacity>
                </View>

                <View style={[styles.actionsGrid, { marginTop: 16 }]}>
                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={handleScanSMS}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#FFEBEE' }]}>
                            <Ionicons name="chatbubble-ellipses-outline" size={28} color="#E91E63" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Scan SMS</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('SplitBill')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#E0F2F1' }]}>
                            <Ionicons name="people-outline" size={28} color="#009688" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Split Bills</Text>
                    </TouchableOpacity>
                </View>

                <View style={[styles.actionsGrid, { marginTop: 16 }]}>
                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('SavingsGoals')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#FFF8E1' }]}>
                            <Ionicons name="trophy-outline" size={28} color="#FFC107" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Goals</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('CategoryBudget')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#E0F7FA' }]}>
                            <Ionicons name="pie-chart-outline" size={28} color="#00BCD4" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>Budgets</Text>
                    </TouchableOpacity>
                </View>

                <View style={[styles.actionsGrid, { marginTop: 16 }]}>
                    <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.cardBg }]}
                        onPress={() => navigation.navigate('FinancialStrategist')}
                    >
                        <View style={[styles.iconCircle, { backgroundColor: '#E3F2FD' }]}>
                            <Ionicons name="bulb-outline" size={28} color="#1565C0" />
                        </View>
                        <Text style={[styles.actionText, { color: colors.textDark }]}>AI Strategist</Text>
                    </TouchableOpacity>

                    {/* Placeholder to balance grid */}
                    <View style={{ flex: 1 }} />
                </View>
            </ScrollView>

            {/* AI Assistant FAB */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('AIChat')}
            >
                <Ionicons name="chatbubbles" size={28} color="#FFF" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 24,
        paddingBottom: 120,
    },
    header: {
        marginBottom: 30,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    logoutBtn: {
        padding: 8,
        backgroundColor: '#FFEBEE',
        borderRadius: 8,
    },
    logoutText: {
        fontWeight: '700',
        fontSize: 12,
    },
    greeting: {
        fontSize: 18,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
    },
    card: {
        padding: 24,
        borderRadius: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 8,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardLabel: {
        fontWeight: '700',
        fontSize: 14,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    balance: {
        fontSize: 42,
        fontWeight: '700',
        marginBottom: 4,
    },
    insightCard: {
        padding: 24,
        borderRadius: 24,
        marginBottom: 30,
        borderWidth: 1,
    },
    paceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        marginBottom: 16,
    },
    paceCol: {
        flex: 1, // distribute space equally
        alignItems: 'center',
    },
    historyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginBottom: 24,
        padding: 5,
    },
    historyText: {
        fontWeight: '600',
        fontSize: 14,
        marginRight: 4,
    },
    mediumNum: {
        fontSize: 22,
        fontWeight: '700',
        letterSpacing: -0.5,
    },
    smallLabel: {
        fontSize: 10,
        textAlign: 'center',
        marginTop: 4,
    },
    divider: {
        width: 1,
        height: 30,
        marginHorizontal: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 16,
    },
    actionsGrid: {
        flexDirection: 'row',
        gap: 16,
    },
    actionBtn: {
        flex: 1,
        padding: 16,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    iconCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    actionText: {
        fontWeight: '700',
        fontSize: 13,
    },
    warningBanner: {
        backgroundColor: '#FFEBEE',
        padding: 16,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#FFCDD2',
    },
    warningTitle: {
        color: '#C62828',
        fontWeight: '700',
        fontSize: 16,
        marginBottom: 4,
    },
    warningText: {
        color: '#B71C1C',
        fontSize: 13,
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        zIndex: 100,
    }
});

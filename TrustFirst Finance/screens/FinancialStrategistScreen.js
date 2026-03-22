
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { getUserProfile, getWalletBalance, calculateSpendingPace } from '../utils/storage';

export default function FinancialStrategistScreen({ navigation }) {
    const { colors } = useTheme();
    const [loading, setLoading] = useState(true);
    const [report, setReport] = useState(null);

    useFocusEffect(
        useCallback(() => {
            analyzeFinances();
        }, [])
    );

    const analyzeFinances = async () => {
        setLoading(true);
        // 1. Fetch Data
        const profile = await getUserProfile();
        const wallet = await getWalletBalance();
        const pace = await calculateSpendingPace();

        const income = parseFloat(profile.income) || 0;
        const currentBalance = wallet.total;

        // Fixed Costs (Bills + SIPs + Subs)
        const bills = parseFloat(profile.bills) || 0;
        const sips = parseFloat(profile.sips) || 0;
        const subs = parseFloat(profile.subscriptions) || 0;
        const fixedCosts = bills + sips + subs;

        // Analysis Rules
        const insights = [];
        let status = 'Stable';
        let statusColor = colors.success;

        // Rule 1: Safety First
        const cashSafeLimit = 5000;
        if (currentBalance < cashSafeLimit) {
            insights.push({
                type: 'danger',
                title: '⚠️ CRITICAL: Low Emergency Fund',
                message: `Your balance (₹${currentBalance.toLocaleString()}) is below the safe limit of ₹5,000. Stop discretionary spending immediately.`
            });
            status = 'Critical';
            statusColor = colors.danger;
        } else {
            insights.push({
                type: 'success',
                title: '✅ Safety Check Passed',
                message: `You have >₹5,000 liquid cash. Your emergency baseline is covered.`
            });
        }

        // Rule 2: Spending Power & Investment
        const surplus = currentBalance - fixedCosts;
        let investmentSuggestion = 0;
        if (surplus > 0) {
            investmentSuggestion = Math.round(surplus * 0.20);
            insights.push({
                type: 'info',
                title: '💰 Investment Opportunity',
                message: `You have a surplus of ₹${surplus.toLocaleString()} after bills. We suggest investing ₹${investmentSuggestion.toLocaleString()} (20%).`
            });
        }

        // Rule 3: Spending < 70% Income
        const projectedSpend = pace.projectedMonthly;
        const spendRatio = income > 0 ? (projectedSpend / income) * 100 : 0;

        if (spendRatio > 70) {
            insights.push({
                type: 'warning',
                title: '📉 Overspending Risk',
                message: `You are on track to spend ${spendRatio.toFixed(0)}% of your income. Try to keep this under 70% (₹${(income * 0.7).toLocaleString()}).`
            });
            if (status !== 'Critical') {
                status = 'At Risk';
                statusColor = colors.warning;
            }
        }

        // Daily Safe Spend Limit
        // (Income - FixedCosts - SavingsTarget) / 30
        // Let's assume Savings Target is 20% of Income
        const savingsTarget = income * 0.20;
        const dailyLimit = Math.max(0, (income - fixedCosts - savingsTarget) / 30);

        setReport({
            income,
            balance: currentBalance,
            fixedCosts,
            insights,
            status,
            statusColor,
            dailyLimit: Math.round(dailyLimit)
        });
        setLoading(false);
    };

    if (loading) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={{ marginTop: 20, color: colors.textGrey }}>Analyzing your finances...</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>TrustFirst AI Strategist</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Status Card */}
                <View style={[styles.statusCard, { backgroundColor: report.statusColor + '20', borderColor: report.statusColor }]}>
                    <Text style={[styles.statusLabel, { color: report.statusColor }]}>FINANCIAL HEALTH</Text>
                    <Text style={[styles.statusValue, { color: report.statusColor }]}>{report.status.toUpperCase()}</Text>
                </View>

                {/* Safe Daily Spend */}
                <View style={[styles.card, { backgroundColor: colors.cardBg }]}>
                    <Text style={[styles.cardTitle, { color: colors.textGrey }]}>RECOMMENDED DAILY SPEND</Text>
                    <Text style={[styles.bigNumber, { color: colors.primary }]}>₹ {report.dailyLimit.toLocaleString()}</Text>
                    <Text style={[styles.cardSub, { color: colors.textGrey }]}>
                        To save 20% of your income after bills.
                    </Text>
                </View>

                {/* Insights List */}
                <Text style={[styles.sectionTitle, { color: colors.textDark }]}>Strategy Report</Text>
                {report.insights.map((item, index) => (
                    <View key={index} style={[styles.insightRow, { backgroundColor: colors.cardBg }]}>
                        <View style={[styles.iconBox, { backgroundColor: item.type === 'danger' ? '#FFEBEE' : item.type === 'warning' ? '#FFF3E0' : '#E8F5E9' }]}>
                            <Ionicons
                                name={item.type === 'danger' ? 'warning' : item.type === 'warning' ? 'alert-circle' : 'checkmark-circle'}
                                size={24}
                                color={item.type === 'danger' ? '#D32F2F' : item.type === 'warning' ? '#F57C00' : '#388E3C'}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.insightTitle, { color: colors.textDark }]}>{item.title}</Text>
                            <Text style={[styles.insightBody, { color: colors.textGrey }]}>{item.message}</Text>
                        </View>
                    </View>
                ))}

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, justifyContent: 'space-between' },
    title: { fontSize: 18, fontWeight: '700' },
    content: { padding: 24 },
    statusCard: { padding: 24, borderRadius: 20, marginBottom: 24, alignItems: 'center', borderWidth: 1 },
    statusLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 8 },
    statusValue: { fontSize: 28, fontWeight: '800' },
    card: { padding: 24, borderRadius: 20, marginBottom: 32, alignItems: 'center' },
    cardTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 12 },
    bigNumber: { fontSize: 48, fontWeight: '800', marginBottom: 8 },
    cardSub: { fontSize: 14, textAlign: 'center' },
    sectionTitle: { fontSize: 20, fontWeight: '700', marginBottom: 16 },
    insightRow: { flexDirection: 'row', padding: 16, borderRadius: 16, marginBottom: 16, alignItems: 'center' },
    iconBox: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    insightTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
    insightBody: { fontSize: 14, lineHeight: 20 }
});

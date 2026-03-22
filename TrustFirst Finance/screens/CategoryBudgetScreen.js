
import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import {
    getUserProfile,
    getCategories,
    getCategoryBudgets,
    saveCategoryBudgets,
    calculateSpendingPace
} from '../utils/storage';

export default function CategoryBudgetScreen({ navigation }) {
    const { colors } = useTheme();
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [budgets, setBudgets] = useState({});
    const [spending, setSpending] = useState({});
    const [income, setIncome] = useState(0);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        setLoading(true);
        const cats = await getCategories();
        const buds = await getCategoryBudgets();
        const profile = await getUserProfile();
        const pace = await calculateSpendingPace(); // This runs spending calculation

        setCategories(cats);
        setBudgets(buds);
        setIncome(parseFloat(profile.income) || 0);

        // Extract monthly category totals
        // calculateSpendingPace doesn't return raw category breakdwon publicly in 'pace' object usually, 
        // but we can re-derive it or update storage.js. 
        // For now, let's implement a quick aggregator here as 'calculateSpendingPace' returns specific alert data but not the full map.
        // Actually, let's look at storage.js code. It does: 
        // `const monthTxs = txs.filter(...)`
        // We should probably expose `getCategorySpendingThisMonth`? 
        // Using a fast internal re-implementation here to avoid changing storage again unnecessarily.

        // Wait, for visuals we need the ACTUAL spent amount per category.
        // I will trust that the user adds transactions.
        // Let's use `calculateMonthlySavings` which returns 'expenses' total, but not breakdown.
        // I'll assume we pass 'categoryAlerts' which has 'spent' for problematic ones, but not safe ones.
        // Let's fetch transactions directly.
        const { getTransactions } = require('../utils/storage');
        const txs = await getTransactions();
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const catMap = {};
        txs.filter(t => {
            const d = new Date(t.date);
            return d >= startOfMonth && d <= now && t.type === 'expense';
        }).forEach(t => {
            const c = t.category || 'Other';
            catMap[c] = (catMap[c] || 0) + (parseFloat(t.amount) || 0);
        });
        setSpending(catMap);

        setLoading(false);
    };

    const handleSave = async () => {
        await saveCategoryBudgets(budgets);
        Alert.alert("Success", "Budgets updated!");
        navigation.goBack();
    };

    const updateBudget = (cat, val) => {
        setBudgets(prev => ({ ...prev, [cat]: parseFloat(val) || 0 }));
    };

    const handleAutoAllocate = () => {
        if (!income || income <= 0) {
            Alert.alert("No Income", "Please set your Income in Profile first.");
            return;
        }

        Alert.alert(
            "Auto-Allocate Budget?",
            `We'll distribute roughly 70% of your ₹${income.toLocaleString()} income into category limits based on standard guidelines (50/30/20 Rule).\n\nExisting budgets will be overwritten.`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Allocate",
                    onPress: () => {
                        const newBudgets = {};
                        // Weights (Total ~70-80% of income leaving room for savings)
                        // Food: 15%, Bills: 30%, Transport: 10%, Shopping: 10%, Entertainment: 10%
                        const alloc = (pct) => Math.round(income * (pct / 100));

                        categories.forEach(c => {
                            if (c.includes('Food') || c.includes('Groceries')) newBudgets[c] = alloc(15);
                            else if (c.includes('Bill') || c.includes('Utilities') || c.includes('Rent')) newBudgets[c] = alloc(30);
                            else if (c.includes('Transport') || c.includes('Fuel')) newBudgets[c] = alloc(10);
                            else if (c === 'Shopping') newBudgets[c] = alloc(10);
                            else if (c === 'Entertainment') newBudgets[c] = alloc(5);
                            else newBudgets[c] = alloc(5); // Others
                        });
                        setBudgets(newBudgets);
                        Alert.alert("Allocated!", "Review the suggested numbers and tap Save.");
                    }
                }
            ]
        );
    };

    const getProgressColor = (spent, budget) => {
        if (!budget) return colors.textGrey;
        const pct = (spent / budget) * 100;
        if (pct >= 100) return colors.danger;
        if (pct >= 80) return colors.warning;
        return colors.success;
    };

    if (loading) {
        return (
            <SafeAreaView style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>Category Budgets</Text>
                <TouchableOpacity onPress={handleAutoAllocate}>
                    <Ionicons name="sparkles" size={24} color={colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={[styles.infoBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <Text style={[styles.infoText, { color: colors.textGrey }]}>
                        Monthly Income: <Text style={{ fontWeight: '700', color: colors.success }}>₹{income.toLocaleString()}</Text>
                    </Text>
                    <Text style={[styles.infoSub, { color: colors.textGrey }]}>
                        Tap the <Ionicons name="sparkles" size={12} color={colors.primary} /> icon to auto-calculate budgets.
                    </Text>
                </View>

                {categories.map(cat => {
                    const spent = spending[cat] || 0;
                    const budget = budgets[cat] || 0;
                    const progress = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
                    const color = getProgressColor(spent, budget);

                    return (
                        <View key={cat} style={[styles.budgetCard, { backgroundColor: colors.cardBg }]}>
                            <View style={styles.cardHeader}>
                                <Text style={[styles.catTitle, { color: colors.textDark }]}>{cat}</Text>
                                <View style={styles.inputContainer}>
                                    <Text style={[styles.currSymbol, { color: colors.textGrey }]}>₹</Text>
                                    <TextInput
                                        style={[styles.budgetInput, { color: colors.textDark, borderBottomColor: colors.border }]}
                                        placeholder="0"
                                        placeholderTextColor={colors.textGrey}
                                        keyboardType="numeric"
                                        value={budget > 0 ? budget.toString() : ''}
                                        onChangeText={(val) => updateBudget(cat, val)}
                                    />
                                </View>
                            </View>

                            {/* Progress Bar */}
                            <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
                                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: color }]} />
                            </View>
                            <View style={styles.progressLabels}>
                                <Text style={[styles.progressText, { color: color }]}>
                                    {spent.toLocaleString()} spent
                                </Text>
                                <Text style={[styles.progressText, { color: colors.textGrey }]}>
                                    {progress.toFixed(0)}%
                                </Text>
                            </View>
                        </View>
                    );
                })}

                <View style={{ height: 100 }} />
            </ScrollView>

            <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
                <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                    <Text style={styles.saveBtnText}>Save Budgets</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, justifyContent: 'space-between' },
    title: { fontSize: 20, fontWeight: '700' },
    content: { padding: 24, paddingTop: 0 },
    infoBox: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 24, alignItems: 'center' },
    infoText: { fontSize: 16, marginBottom: 4 },
    infoSub: { fontSize: 12 },
    budgetCard: { padding: 16, borderRadius: 16, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    catTitle: { fontSize: 16, fontWeight: '600' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', width: 100 },
    currSymbol: { fontSize: 16, marginRight: 4 },
    budgetInput: { flex: 1, fontSize: 16, fontWeight: '700', borderBottomWidth: 1, paddingVertical: 4, textAlign: 'right' },
    progressBg: { height: 8, borderRadius: 4, width: '100%', overflow: 'hidden', marginBottom: 8 },
    progressFill: { height: '100%', borderRadius: 4 },
    progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
    progressText: { fontSize: 12, fontWeight: '600' },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, borderTopWidth: 1 },
    saveBtn: { padding: 18, borderRadius: 16, alignItems: 'center' },
    saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 16 }
});

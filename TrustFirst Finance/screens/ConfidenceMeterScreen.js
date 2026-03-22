import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, Image, Dimensions, TouchableOpacity, Animated, Easing, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { getUserProfile, getWalletBalance, getTransactions } from '../utils/storage';

const { width } = Dimensions.get('window');

export default function ConfidenceMeterScreen() {
    const { colors } = useTheme();
    const [price, setPrice] = useState('');
    const [disposable, setDisposable] = useState(0);
    const [analysis, setAnalysis] = useState(null);
    const [itemName, setItemName] = useState('');
    const [detailedAdvice, setDetailedAdvice] = useState(null); // Detailed opinion
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isThinkingDetailed, setIsThinkingDetailed] = useState(false);

    // Animation Value (0 to 100)
    const meterAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        loadProfile();
    }, []);

    useEffect(() => {
        if (analysis) {
            // Run Animation
            Animated.timing(meterAnim, {
                toValue: analysis.ratio * 100,
                duration: 800,
                useNativeDriver: false, // width is not supported by native driver
                easing: Easing.out(Easing.exp)
            }).start();
        } else {
            meterAnim.setValue(0);
        }
    }, [analysis]);

    const [metrics, setMetrics] = useState({
        monthlyIncome: 0,
        monthlyFixed: 0,
        currentBalance: 0,
        dailyVariable: 0,
        pendingFixed: 0
    });

    const loadProfile = async () => {
        const profile = await getUserProfile();
        const balances = await getWalletBalance();
        const txs = await getTransactions();

        // Safe parsing helper
        const parse = (val) => {
            if (!val) return 0;
            if (typeof val === 'number') return val;
            return parseFloat(val.toString().replace(/,/g, '')) || 0;
        };

        const income = parse(profile.income);
        const bills = parse(profile.bills);
        const sips = parse(profile.sips);
        const subs = parse(profile.subscriptions);

        // 1. Total Monthly Fixed Commitments
        const monthlyFixed = bills + sips + subs;

        // 2. Calculate Pending Fixed Expenses (Paid vs Budgeted)
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const paidFixedItems = txs.filter(t => {
            const d = new Date(t.date);
            const isFixedCat = t.category && (
                t.category.toLowerCase().includes('bill') ||
                t.category.toLowerCase().includes('rent') ||
                t.category.toLowerCase().includes('emi') ||
                t.category.toLowerCase().includes('sip') ||
                t.category.toLowerCase().includes('subscription')
            );
            return d >= startOfMonth && d <= now && t.type === 'expense' && isFixedCat;
        });

        const totalPaidFixed = paidFixedItems.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
        const pendingFixed = Math.max(0, monthlyFixed - totalPaidFixed);

        // 3. Calculate True Daily Variable Spend (Discretionary)
        // We want to exclude "Fixed" categories from this average to avoid double counting
        const daysPassed = Math.max(1, now.getDate());

        const variableTxs = txs.filter(t => {
            const d = new Date(t.date);
            if (d < startOfMonth || t.type !== 'expense') return false;

            // Exclude Fixed Categories
            const cat = (t.category || '').toLowerCase();
            const isFixed = cat.includes('bill') || cat.includes('rent') || cat.includes('emi') || cat.includes('sip') || cat.includes('subscription');

            return !isFixed;
        });

        const totalVariableSpend = variableTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
        const dailyVariable = totalVariableSpend / daysPassed;

        setMetrics({
            monthlyIncome: income,
            monthlyFixed: monthlyFixed,
            currentBalance: balances.total,
            dailyVariable: dailyVariable,
            pendingFixed: pendingFixed
        });

        // Set Disposable to (Current Balance - Pending Bills)
        setDisposable(balances.total - pendingFixed);
    };

    // Helper: Clamp value between min and max
    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

    // SIMULATED AI ANALYST - V2 (Context Aware)
    // AI ANALYST - Backend Call
    const fetchAIExplanation = async (name, price, income, disposalIncome, savings, detailed = false) => {
        try {
            const response = await fetch('http://10.200.94.147:3000/explain-confidence', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    itemPrice: price,
                    disposable: income, // Sending monthly income as disposable base for now, or use metrics.monthlyIncome
                    savings: savings || 0,
                    itemName: name,
                    detailed: detailed
                })
            });
            const data = await response.json();

            // Determine icon based on text analysis or random for now since backend returns plain text
            // We can improve backend to return type/icon. For now, use generic robot.
            return {
                type: 'ai',
                text: data.explanation,
                icon: '🤖'
            };

        } catch (error) {
            console.error("AI Explanation Error:", error);
            return {
                type: 'error',
                text: "AI is offline. Trust your gut.",
                icon: '🔌'
            };
        }
    };

    const calculateRisk = async (text) => {
        // 1. Sanitize: Remove all non-numeric chars
        const cleanText = text.replace(/[^0-9]/g, '');

        // 2. Format as Indian Currency for Display
        let formattedText = '';
        if (cleanText) {
            formattedText = new Intl.NumberFormat('en-IN').format(parseInt(cleanText));
        }

        setPrice(formattedText);

        // 3. Use raw number for calculation
        const purchaseAmount = parseFloat(cleanText) || 0;

        if (!purchaseAmount || metrics.monthlyIncome === 0) {
            setAnalysis(null);
            setDetailedAdvice(null);
            return;
        }

        // TRIGGER AI ANALYSIS with Context
        if (itemName.length > 2) {
            setDetailedAdvice(null); // Reset detailed advice on new calculation logic
        }

        // --- NEW CONFIDENCE FORMULA WITH SMART PENDING LOGIC ---

        const { monthlyFixed, currentBalance, dailyVariable, monthlyIncome, pendingFixed } = metrics;

        // 1. Disposable Balance (DB) = Current Balance - Pending Fixed
        // We now have pendingFixed pre-calculated in metrics
        const DB = currentBalance - pendingFixed;

        // 3. Purchase Ratio: Ratio = Purchase / DB
        let purchaseRatio = 0;
        if (DB > 0) {
            purchaseRatio = purchaseAmount / DB;
        } else {
            // If DB is 0 or negative (and purchase > 0), Ratio is infinite => Unsafe
            purchaseRatio = 999;
        }

        let finalScore = 0;
        let analysisStatus = '';
        let analysisColor = '';

        // 4. Confidence Score Rules
        if (purchaseRatio <= 1) {
            // IF Purchase_Ratio <= 1 -> Use Normal Confidence Formula
            // (We keep our existing 4-factor weighed model for "Affine/Safe" zone)

            // ... Existing 4-Factor Model ...
            const dailyNet = (monthlyIncome / 30) - (monthlyFixed / 30) - dailyVariable;
            const dailyFixed = monthlyFixed / 30;

            // CashFlow
            const cashFlowScore = clamp(dailyNet / (dailyFixed + 1), -1, 1);
            // Impact (Purchase vs DB)
            const impactScore = clamp(1 - purchaseRatio, 0, 1);
            // Buffer
            const safeBuffer = Math.max(3000, 0.1 * monthlyIncome);
            const bufferScore = clamp((DB - purchaseAmount) / safeBuffer, 0, 1);
            // Recovery
            const recoveryDays = purchaseAmount / Math.max(dailyNet, 1);
            const recoveryScore = clamp(1 - (recoveryDays / 30), 0, 1);

            let rawScore = (0.30 * impactScore) + (0.25 * bufferScore) + (0.25 * recoveryScore) + (0.20 * cashFlowScore);
            if (purchaseAmount / monthlyIncome < 0.001) rawScore = Math.max(rawScore, 0.95); // Micro-item correction

            finalScore = Math.round(clamp(rawScore, 0, 1) * 100);

        } else {
            // IF Purchase_Ratio > 1 -> Penalty Formula
            // Score = 20 - 2 * (Purchase_Ratio - 1)
            // Example: Ratio=2 (Double DB) -> 20 - 2(1) = 18
            // Example: Ratio=6 (6x DB) -> 20 - 2(5) = 10
            let penaltyScore = 20 - 2 * (purchaseRatio - 1);

            // Floor Condition: Score >= 2
            if (penaltyScore < 2) penaltyScore = 2;

            finalScore = Math.round(penaltyScore);
        }

        // Clamp Range 2 to 100
        finalScore = clamp(finalScore, 2, 100);

        // 5. Interpretation (Updated Ranges)
        let message = '';

        if (finalScore >= 80) {
            analysisStatus = 'safe';
            message = 'Safe decision';
            analysisColor = colors.success;
        } else if (finalScore >= 60) {
            analysisStatus = 'safe';
            message = 'Affordable but noticeable';
            analysisColor = colors.success;
        } else if (finalScore >= 40) {
            analysisStatus = 'warning';
            message = 'Think once';
            analysisColor = colors.warning;
        } else if (finalScore >= 20) {
            analysisStatus = 'danger';
            message = 'Risky decision';
            analysisColor = colors.danger;
        } else {
            // 2 to 19
            analysisStatus = 'danger';
            message = 'High stress, not recommended';
            analysisColor = '#D32F2F'; // Darker red
        }

        // Recovery Days Calc
        const dailyNet = (monthlyIncome - monthlyFixed) / 30 - dailyVariable;
        const recoveryDays = purchaseAmount / Math.max(dailyNet, 1);

        setAnalysis({
            ratio: finalScore / 100,
            score: finalScore,
            status: analysisStatus,
            message,
            color: analysisColor,
            daysOfWork: Math.ceil(recoveryDays)
        });
    };

    const animatedWidth = meterAnim.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '100%']
    });

    const handleAskAI = () => {
        console.log("Ask AI Pressed. Item:", itemName);
        setIsThinkingDetailed(true);
        // Clean price
        const cleanText = price.replace(/[^0-9]/g, '');
        const purchaseAmount = parseFloat(cleanText) || 0;

        fetchAIExplanation(
            itemName,
            purchaseAmount,
            metrics.monthlyIncome,
            metrics.currentBalance - metrics.pendingFixed,
            metrics.currentBalance,
            true // detailed = true
        ).then(insight => {
            setDetailedAdvice(insight);
            setIsThinkingDetailed(false);
        });
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Text style={[styles.title, { color: colors.primary }]}>Confidence Meter</Text>
                <Text style={[styles.subtitle, { color: colors.textGrey }]}>Check affordability in seconds.</Text>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>What are you buying?</Text>
                    <TextInput
                        style={[styles.input, { fontSize: 24, color: colors.primary }]}
                        placeholder="e.g. iPhone 16"
                        value={itemName}
                        onChangeText={(text) => {
                            setItemName(text);
                            // Reset analysis if name changes until price re-triggered or generic debouncing
                            // For MVP, simplistic
                        }}
                        placeholderTextColor={colors.textGrey}
                    />
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Price (₹)</Text>
                    <TextInput
                        style={[styles.input, { color: colors.primary }]}
                        placeholder="0"
                        keyboardType="numeric"
                        value={price}
                        onChangeText={calculateRisk}
                        placeholderTextColor={colors.textGrey}
                    />
                </View>

                <Text style={[styles.contextText, { color: colors.textGrey }]}>Based on your disposable income: ₹{disposable}</Text>

                {/* AI ADVICE CARD */}
                {isAnalyzing && (
                    <View style={[styles.aiCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                        <Text style={[styles.aiText, { color: colors.textDark }]}>🤖 AI Analyst is thinking...</Text>
                    </View>
                )}

                {analysis && (
                    <View style={[styles.resultCard, { borderColor: analysis.color, backgroundColor: colors.cardBg }]}>
                        <Text style={[styles.statusTitle, { color: analysis.color }]}>
                            {analysis.message}
                        </Text>

                        <View style={[styles.meterContainer, { backgroundColor: colors.border }]}>
                            <Animated.View
                                style={[
                                    styles.meterFill,
                                    { width: animatedWidth, backgroundColor: analysis.color }
                                ]}
                            />
                        </View>

                        <Text style={[styles.impactText, { color: colors.textDark }]}>
                            Confidence Score: <Text style={{ fontWeight: '800', fontSize: 18 }}>{analysis.score}/100</Text>
                        </Text>

                        <View style={[styles.badge, { backgroundColor: colors.background }]}>
                            <Text style={[styles.badgeText, { color: colors.textDark }]}>≈ {analysis.daysOfWork} Days to Recover Cost</Text>
                        </View>
                    </View>
                )}

                {/* detailed AI section */}
                {(analysis && !detailedAdvice) && (
                    <TouchableOpacity
                        style={[styles.askAiButton, { backgroundColor: colors.primary }]}
                        onPress={handleAskAI}
                        disabled={isThinkingDetailed}
                    >
                        <Text style={styles.askAiButtonText}>
                            {isThinkingDetailed ? "Thinking... 🧠" : "Ask AI Opinion 🤖"}
                        </Text>
                    </TouchableOpacity>
                )}

                {detailedAdvice && (
                    <View style={[styles.detailedAiCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                        <Text style={[styles.detailedAiTitle, { color: colors.primary }]}>TrustFirst Opinion 🧠</Text>
                        <Text style={[styles.detailedAiText, { color: colors.text }]}>{detailedAdvice.text}</Text>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 24,
        paddingBottom: 100, // Extra space for keyboard
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        marginBottom: 8,
    },
    subtitle: {
        marginBottom: 30,
    },
    inputGroup: {
        padding: 24,
        borderRadius: 20,
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        fontSize: 40,
        fontWeight: '700',
    },
    contextText: {
        textAlign: 'center',
        marginBottom: 40,
    },
    resultCard: {
        padding: 24,
        borderRadius: 20,
        borderWidth: 2,
        alignItems: 'center',
    },
    statusTitle: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 20,
    },
    meterContainer: {
        width: '100%',
        height: 12,
        borderRadius: 6,
        marginBottom: 20,
        overflow: 'hidden',
    },
    meterFill: {
        height: '100%',
        borderRadius: 6,
    },
    impactText: {
        fontSize: 16,
        marginBottom: 16,
    },
    badge: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 12,
    },
    badgeText: {
        fontWeight: '600',
    },
    aiCard: {
        marginBottom: 20,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    aiHeader: {
        fontSize: 14,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    aiText: {
        fontSize: 15,
        lineHeight: 22,
        flex: 1,
    },
    askAiButton: {
        padding: 16,
        borderRadius: 16,
        alignItems: 'center',
        marginTop: 20,
    },
    askAiButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
    detailedAiCard: {
        marginTop: 24,
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
    },
    detailedAiTitle: {
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 12,
    },
    detailedAiText: {
        fontSize: 16,
        lineHeight: 24,
    }
});

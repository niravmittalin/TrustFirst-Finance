import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity, LayoutAnimation, Platform, UIManager, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getTransactions, getSavingsHistory, getUserProfile } from '../utils/storage';
import { PieChart, LineChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

export default function StatisticsScreen({ navigation }) {
    const { colors } = useTheme();
    const [activeIndex, setActiveIndex] = useState(0); // 0=7days, 1=30days, 2=90days
    const [savingsHistory, setSavingsHistory] = useState([]);

    // Store all pre-calculated data to avoid re-computing on scroll
    const [viewData, setViewData] = useState({
        0: { spend: null, savings: null, total: 0, pie: [] }, // Week
        1: { spend: null, savings: null, total: 0, pie: [] }, // Month
        2: { spend: null, savings: null, total: 0, pie: [] }, // 3 Months
    });

    const scrollRef = useRef(null);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        const txs = await getTransactions();
        const history = await getSavingsHistory();
        setSavingsHistory(history);

        const profile = await getUserProfile();
        const monthlyIncome = parseFloat(profile.income || 0);
        const dailyIncome = monthlyIncome / 30;

        const now = new Date();
        now.setHours(23, 59, 59, 999);

        // --- Helper: Generate everything for a timeframe ---
        const processTimeframe = (days, timeframeType) => {
            // 1. Filter Transactions
            const past = new Date();
            past.setDate(now.getDate() - days);
            past.setHours(0, 0, 0, 0);

            const filteredTxs = txs.filter(t => {
                const d = new Date(t.date);
                return d >= past && d <= now && t.type === 'expense';
            });

            // 2. Total Spent
            const total = filteredTxs.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

            // 3. Pie Data
            const catMap = {};
            filteredTxs.forEach(t => {
                const c = t.category || 'Other';
                catMap[c] = (catMap[c] || 0) + (parseFloat(t.amount) || 0);
            });
            const chartColors = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#C9CBCF'];
            const pie = Object.keys(catMap).map((c, i) => ({
                name: c, population: catMap[c], color: chartColors[i % chartColors.length], legendFontColor: colors.textDark, legendFontSize: 12
            })).sort((a, b) => b.population - a.population);

            // 4. Chart Data
            const labels = [];
            const values = [];
            const savingsValues = [];
            const incomeValues = [];

            if (timeframeType === '7days') {
                for (let i = 6; i >= 0; i--) {
                    const d = new Date(); d.setDate(now.getDate() - i);
                    labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
                    const dStart = new Date(d); dStart.setHours(0, 0, 0, 0);
                    const dEnd = new Date(d); dEnd.setHours(23, 59, 59, 999);
                    const sum = txs.filter(t => {
                        const td = new Date(t.date); return td >= dStart && td <= dEnd && t.type === 'expense';
                    }).reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);
                    values.push(sum);
                    savingsValues.push(Math.round(dailyIncome - sum));
                    incomeValues.push(Math.round(dailyIncome));
                }
            } else if (timeframeType === '30days') {
                for (let i = 0; i < 6; i++) {
                    const factorStart = (5 - i) * 5 + 5;
                    const factorEnd = (5 - i) * 5;
                    const dEnd = new Date(now); dEnd.setDate(now.getDate() - factorEnd);
                    labels.push(dEnd.getDate().toString());

                    const dStart = new Date(now); dStart.setDate(now.getDate() - factorStart); dStart.setHours(0, 0, 0, 0);
                    dEnd.setHours(23, 59, 59, 999);

                    const sum = txs.filter(t => {
                        const td = new Date(t.date); return td >= dStart && td <= dEnd && t.type === 'expense';
                    }).reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);
                    values.push(sum);
                    savingsValues.push(Math.round((dailyIncome * 5) - sum));
                    incomeValues.push(Math.round(dailyIncome * 5));
                }
            } else { // 90 days
                for (let i = 0; i < 6; i++) {
                    const factorStart = (5 - i) * 15 + 15;
                    const factorEnd = (5 - i) * 15;
                    const dEnd = new Date(now); dEnd.setDate(now.getDate() - factorEnd);
                    labels.push(dEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));

                    const dStart = new Date(now); dStart.setDate(now.getDate() - factorStart); dStart.setHours(0, 0, 0, 0);
                    dEnd.setHours(23, 59, 59, 999);

                    const sum = txs.filter(t => {
                        const td = new Date(t.date); return td >= dStart && td <= dEnd && t.type === 'expense';
                    }).reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);
                    values.push(sum);
                    savingsValues.push(Math.round((dailyIncome * 15) - sum));
                    incomeValues.push(Math.round(dailyIncome * 15));
                }
            }

            return {
                spend: { labels, datasets: [{ data: values.length ? values : [0], color: (opacity = 1) => colors.primary, strokeWidth: 2 }] },
                savings: { labels, datasets: [{ data: savingsValues.length ? savingsValues : [0], color: (opacity = 1) => colors.success, strokeWidth: 2 }] },
                incomeValues,
                total,
                pie
            };
        };

        const weekData = processTimeframe(7, '7days');
        const monthData = processTimeframe(30, '30days');
        const months3Data = processTimeframe(90, '90days');

        setViewData({
            0: weekData,
            1: monthData,
            2: months3Data
        });
    };

    const handleScroll = (event) => {
        const slideSize = event.nativeEvent.layoutMeasurement.width;
        const index = event.nativeEvent.contentOffset.x / slideSize;
        const roundIndex = Math.round(index);

        // Only update if index changed to avoid thrashing
        if (roundIndex !== activeIndex) {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setActiveIndex(roundIndex);
        }
    };

    const scrollTo = (index) => {
        if (scrollRef.current) {
            scrollRef.current.scrollTo({ x: index * width, animated: true });
        }
    };

    const renderChartPage = (data) => {
        if (!data || !data.spend) return <View style={{ width }}><Text>Loading...</Text></View>;
        return (
            <View style={{ width: width, paddingHorizontal: 24 }}>
                <Text style={[styles.sectionTitle, { color: colors.textDark }]}>Spending Trend</Text>
                <LineChart
                    data={data.spend}
                    width={width - 48}
                    height={220}
                    chartConfig={{
                        backgroundColor: colors.cardBg,
                        backgroundGradientFrom: colors.cardBg,
                        backgroundGradientTo: colors.cardBg,
                        decimalPlaces: 0,
                        color: (opacity = 1) => colors.primary,
                        labelColor: (opacity = 1) => colors.textGrey,
                        style: { borderRadius: 16 },
                        propsForDots: { r: "6", strokeWidth: "2", stroke: colors.cardBg }
                    }}
                    bezier
                    style={styles.chart}
                    withInnerLines={false} // Performance boost
                    withOuterLines={false} // Performance boost
                />

                {/* Smart Insight Card */}
                {(() => {
                    const currentData = viewData[0]; // Logic typically focuses on current week for immediate feedback, or active index
                    // Let's use activeIndex data for context
                    const activeData = viewData[activeIndex];
                    if (!activeData || !activeData.incomeValues) return null;

                    const totalIncome = activeData.incomeValues.reduce((a, b) => a + b, 0);
                    const totalSpend = activeData.spend.datasets[0].data.reduce((a, b) => a + b, 0);
                    const diff = totalIncome - totalSpend;
                    const isPositive = diff >= 0;

                    return (
                        <View style={[styles.insightCard, { backgroundColor: isPositive ? colors.success + '15' : colors.danger + '15', borderColor: isPositive ? colors.success : colors.danger }]}>
                            <Ionicons name={isPositive ? "trending-up" : "alert-circle"} size={32} color={isPositive ? colors.success : colors.danger} />
                            <View style={{ flex: 1, marginLeft: 16 }}>
                                <Text style={[styles.insightTitle, { color: colors.textDark }]}>
                                    {isPositive ? "On Track!" : "Over Budget"}
                                </Text>
                                <Text style={[styles.insightDesc, { color: colors.textGrey }]}>
                                    {isPositive
                                        ? `You've saved ₹${diff.toLocaleString('en-IN')} in this period.`
                                        : `You've spent ₹${Math.abs(diff).toLocaleString('en-IN')} more than your estimated income.`}
                                </Text>
                            </View>
                        </View>
                    );
                })()}

                <Text style={[styles.sectionTitle, { color: colors.textDark, marginTop: 24 }]}>Income vs Expense</Text>
                <LineChart
                    data={{
                        labels: data.savings.labels,
                        datasets: [
                            {
                                data: data.incomeValues || [0],
                                color: (opacity = 1) => `rgba(76, 175, 80, ${opacity})`, // Green (Income)
                                strokeWidth: 3
                            },
                            {
                                data: data.spend.datasets[0].data,
                                color: (opacity = 1) => `rgba(244, 67, 54, ${opacity})`, // Red (Expense)
                                strokeWidth: 3
                            }
                        ],
                        legend: ["Income", "Expense"]
                    }}
                    width={width - 48}
                    height={240}
                    chartConfig={{
                        backgroundColor: colors.cardBg,
                        backgroundGradientFrom: colors.cardBg,
                        backgroundGradientTo: colors.cardBg,
                        decimalPlaces: 0,
                        color: (opacity = 1) => colors.primary,
                        labelColor: (opacity = 1) => colors.textGrey,
                        style: { borderRadius: 20 },
                        propsForDots: { r: "5", strokeWidth: "3", stroke: colors.cardBg },
                        propsForBackgroundLines: { strokeDasharray: "" } // Solid lines look cleaner
                    }}
                    bezier
                    style={[styles.chart, { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 }]}
                    withInnerLines={true}
                    withOuterLines={false}
                />
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>Statistics</Text>
                <View style={{ width: 24 }} />
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                {['Week', 'Month', '3 Months'].map((t, i) => (
                    <TouchableOpacity
                        key={t}
                        style={[styles.tab, activeIndex === i && { backgroundColor: colors.primary }]}
                        onPress={() => scrollTo(i)}
                    >
                        <Text style={[styles.tabText, { color: activeIndex === i ? '#fff' : colors.textGrey }]}>{t}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 50 }} scrollEnabled={true}>
                {/* Total Summary (Changes with active tab - read from viewData) */}
                <View style={{ paddingHorizontal: 24 }}>
                    <View style={[styles.summaryCard, { backgroundColor: colors.cardBg }]}>
                        <Text style={[styles.summaryLabel, { color: colors.textGrey }]}>Total Spent</Text>
                        <Text style={[styles.summaryValue, { color: colors.danger }]}>
                            ₹{viewData[activeIndex]?.total?.toLocaleString('en-IN') || '0'}
                        </Text>
                    </View>
                </View>

                {/* Horizontal Paging Charts */}
                <View style={{ height: 750 }}>
                    <ScrollView
                        ref={scrollRef}
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onMomentumScrollEnd={handleScroll}
                        scrollEventThrottle={16}
                        removeClippedSubviews={true} // Performance boost
                    >
                        {renderChartPage(viewData[0])}
                        {renderChartPage(viewData[1])}
                        {renderChartPage(viewData[2])}
                    </ScrollView>
                </View>

                {/* Pie Chart (Changes with active tab) */}
                <View style={{ paddingHorizontal: 24 }}>
                    <Text style={[styles.sectionTitle, { color: colors.textDark, marginTop: 0 }]}>Category Breakdown</Text>
                    {viewData[activeIndex]?.pie?.length > 0 ? (
                        <PieChart
                            data={viewData[activeIndex].pie}
                            width={width - 48}
                            height={220}
                            chartConfig={{ color: (opacity = 1) => `rgba(26, 255, 146, ${opacity})` }}
                            accessor={"population"}
                            backgroundColor={"transparent"}
                            paddingLeft={"15"}
                            absolute
                        />
                    ) : (
                        <Text style={{ color: colors.textGrey, textAlign: 'center', marginTop: 20 }}>No expenses in this period.</Text>
                    )}

                    <Text style={[styles.sectionTitle, { color: colors.textDark, marginTop: 24 }]}>Monthly Savings History</Text>
                    <View style={{ marginBottom: 20 }}>
                        {savingsHistory.map((item, index) => {
                            let growthMsg = null;
                            let growthColor = colors.textGrey;

                            if (index < savingsHistory.length - 1) {
                                const prevItem = savingsHistory[index + 1];
                                const prevSavings = prevItem.savings;
                                const currentSavings = item.savings;

                                if (prevSavings !== 0) {
                                    const diff = currentSavings - prevSavings;
                                    const percent = (diff / Math.abs(prevSavings)) * 100;
                                    const absPercent = Math.abs(percent).toFixed(1);

                                    if (percent > 0) {
                                        growthMsg = `▲ ${absPercent}% vs last month`;
                                        growthColor = colors.success;
                                    } else if (percent < 0) {
                                        growthMsg = `▼ ${absPercent}% vs last month`;
                                        growthColor = colors.danger;
                                    } else {
                                        growthMsg = `• No change vs last month`;
                                        growthColor = colors.textGrey;
                                    }
                                } else if (currentSavings !== 0) {
                                    // Previous was 0, current is something -> 100% growth
                                    growthMsg = `▲ 100% vs last month`;
                                    growthColor = colors.success;
                                }
                            }

                            return (
                                <View key={index} style={[styles.historyItem, { borderBottomColor: colors.border }]}>
                                    <View>
                                        <Text style={[styles.historyMonth, { color: colors.textDark }]}>{item.month} {item.year}</Text>
                                        <Text style={[styles.historySub, { color: colors.textGrey }]}>Income: ₹{item.income.toLocaleString('en-IN')}</Text>
                                        {growthMsg && (
                                            <Text style={{ fontSize: 13, color: growthColor, marginTop: 6, fontWeight: '700' }}>
                                                {growthMsg}
                                            </Text>
                                        )}
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={[
                                            styles.historyAmount,
                                            { color: item.savings >= 0 ? colors.success : colors.danger }
                                        ]}>
                                            {item.savings >= 0 ? '+' : ''}₹{item.savings.toLocaleString('en-IN')}
                                        </Text>
                                        <Text style={[styles.historySub, { color: colors.textGrey }]}>Saved</Text>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, justifyContent: 'space-between' },
    title: { fontSize: 20, fontWeight: '700' },
    tabs: { flexDirection: 'row', justifyContent: 'center', marginBottom: 16 },
    tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, marginHorizontal: 4, backgroundColor: 'rgba(0,0,0,0.05)' },
    tabText: { fontWeight: '600' },
    summaryCard: { padding: 24, borderRadius: 20, alignItems: 'center', marginBottom: 24 },
    summaryLabel: { fontSize: 14, marginBottom: 4 },
    summaryValue: { fontSize: 32, fontWeight: '700' },
    sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
    chart: { borderRadius: 16, marginVertical: 8 },
    historyItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1 },
    historyMonth: { fontSize: 16, fontWeight: '600' },
    historyAmount: { fontSize: 16, fontWeight: '700' },
    historySub: { fontSize: 12, marginTop: 2 },
    insightCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        borderRadius: 20,
        marginTop: 10,
        borderWidth: 1,
    },
    insightTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    insightDesc: {
        fontSize: 13,
    }
});

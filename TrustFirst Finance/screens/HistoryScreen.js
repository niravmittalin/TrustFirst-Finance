import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getTransactions } from '../utils/storage';

export default function HistoryScreen({ navigation }) {
    const { colors } = useTheme();
    const [transactions, setTransactions] = useState([]);

    useFocusEffect(
        useCallback(() => {
            loadTxs();
        }, [])
    );

    const loadTxs = async () => {
        const txs = await getTransactions();
        // Sort by date descending
        txs.sort((a, b) => new Date(b.date) - new Date(a.date));
        setTransactions(txs);
    };

    const renderItem = ({ item }) => (
        <View style={[styles.txItem, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <View style={[styles.iconBox, { backgroundColor: item.type === 'income' ? '#E8F5E9' : '#FFEBEE' }]}>
                <Ionicons
                    name={item.type === 'income' ? "arrow-down" : "arrow-up"}
                    size={24}
                    color={item.type === 'income' ? colors.success : colors.danger}
                />
            </View>
            <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={[styles.txTitle, { color: colors.textDark }]}>{item.title}</Text>
                <Text style={[styles.txDate, { color: colors.textGrey }]}>{new Date(item.date).toLocaleDateString()} • {item.category || 'General'}</Text>
            </View>
            <Text style={[
                styles.txAmount,
                { color: item.type === 'income' ? colors.success : colors.textDark }
            ]}>
                {item.type === 'income' ? '+' : '-'} ₹{parseFloat(item.amount).toLocaleString('en-IN')}
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>Transaction History</Text>
                <View style={{ width: 24 }} />
            </View>

            <FlatList
                data={transactions}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={[styles.emptyText, { color: colors.textGrey }]}>No transactions yet.</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 24,
        paddingBottom: 10,
        justifyContent: 'space-between',
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
    },
    list: {
        padding: 24,
    },
    txItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    txTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    txDate: {
        fontSize: 12,
    },
    txAmount: {
        fontSize: 16,
        fontWeight: '700',
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
    },
    emptySub: {
        marginTop: 8,
    }
});

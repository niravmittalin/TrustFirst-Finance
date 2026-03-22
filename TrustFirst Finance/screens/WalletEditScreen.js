import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { getWalletBalance, updateWalletBalance, getUserProfile, saveUserProfile } from '../utils/storage';

export default function WalletEditScreen({ navigation }) {
    const { colors } = useTheme();
    const [cashBalance, setCashBalance] = useState('');
    const [bankBalance, setBankBalance] = useState('');
    const [minCash, setMinCash] = useState('');

    // Helper for Indian Number System
    const formatToIndian = (numStr) => {
        if (!numStr) return '';
        const x = numStr.replace(/,/g, '');
        const lastThree = x.substring(x.length - 3);
        const otherNumbers = x.substring(0, x.length - 3);
        if (otherNumbers !== '') {
            return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
        }
        return lastThree;
    };

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const b = await getWalletBalance();
        setCashBalance(formatToIndian(b.cash.toString()));
        setBankBalance(formatToIndian(b.bank.toString()));

        const p = await getUserProfile();
        if (p.minCash) {
            setMinCash(formatToIndian(p.minCash.toString()));
        }
    };

    const handleSave = async () => {
        const c = parseFloat(cashBalance.replace(/,/g, '')) || 0;
        const b = parseFloat(bankBalance.replace(/,/g, '')) || 0;
        const m = parseFloat(minCash.replace(/,/g, '')) || 0;

        await updateWalletBalance(c, 'cash');
        await updateWalletBalance(b, 'bank');

        // Update Profile for Min Cash
        const p = await getUserProfile();
        const newProfile = { ...p, minCash: m };
        await saveUserProfile(newProfile);

        Alert.alert("Success", "Balances & Settings updated!");
        navigation.goBack();
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Text style={[styles.title, { color: colors.primary }]}>Update Wallet</Text>
            <Text style={[styles.subtitle, { color: colors.textGrey }]}>Calibrate your balances and safety limits.</Text>

            <View style={[styles.card, { backgroundColor: colors.cardBg }]}>
                <Text style={[styles.label, { color: colors.textGrey }]}>Physical Cash (₹)</Text>
                <TextInput
                    style={[styles.input, { color: colors.primary, borderBottomColor: colors.border }]}
                    keyboardType="numeric"
                    value={cashBalance}
                    onChangeText={(text) => {
                        const cleaned = text.replace(/[^0-9]/g, '');
                        setCashBalance(formatToIndian(cleaned));
                    }}
                />

                <Text style={[styles.label, { color: colors.textGrey }]}>UPI / Bank Balance (₹)</Text>
                <TextInput
                    style={[styles.input, { color: colors.primary, borderBottomColor: colors.border }]}
                    keyboardType="numeric"
                    value={bankBalance}
                    onChangeText={(text) => {
                        const cleaned = text.replace(/[^0-9]/g, '');
                        setBankBalance(formatToIndian(cleaned));
                    }}
                />

                <Text style={[styles.label, { marginTop: 10, color: colors.secondary }]}>Minimum Safe Cash Limit (₹)</Text>
                <TextInput
                    style={[styles.input, { borderColor: colors.secondary, color: colors.textDark, borderBottomColor: colors.secondary }]}
                    keyboardType="numeric"
                    placeholder="e.g. 2000"
                    placeholderTextColor={colors.textGrey}
                    value={minCash}
                    onChangeText={(text) => {
                        const cleaned = text.replace(/[^0-9]/g, '');
                        setMinCash(formatToIndian(cleaned));
                    }}
                />

                <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                    <Text style={[styles.btnText, { color: colors.white }]}>Update All</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
    },
    subtitle: {
        marginBottom: 30,
    },
    card: {
        padding: 24,
        borderRadius: 20,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        fontSize: 32,
        fontWeight: '700',
        borderBottomWidth: 1,
        paddingVertical: 12,
        marginBottom: 24,
    },
    saveBtn: {
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
    },
    btnText: {
        fontWeight: '700',
        fontSize: 16,
    },
});

import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { addTransaction, updateWalletBalance, getWalletBalance, addCategory } from '../utils/storage';

export default function ManualExpenseScreen({ navigation }) {
    const { colors } = useTheme();
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('');
    const [customCategory, setCustomCategory] = useState('');
    const [isCustom, setIsCustom] = useState(false);
    const [dateText, setDateText] = useState(''); // DD/MM/YYYY

    const handleDateChange = (text) => {
        // Remove existing slashes to get raw numbers
        const cleaned = text.replace(/[^0-9]/g, '');
        let formatted = cleaned;

        // Add first slash after DD
        if (cleaned.length > 2) {
            formatted = cleaned.substring(0, 2) + '/' + cleaned.substring(2);
        }

        // Add second slash after MM (total 4 digits)
        if (cleaned.length > 4) {
            formatted = formatted.substring(0, 5) + '/' + formatted.substring(5, 9);
        }

        if (formatted.length > 10) {
            formatted = formatted.substring(0, 10);
        }

        setDateText(formatted);
    };

    // Load categories (simplified for MVP)

    // Load categories (simplified for MVP)
    const [allCategories] = useState(['Food', 'Travel', 'Bills', 'Shopping']);

    const handleSave = async () => {
        if (!title || !amount) {
            Alert.alert("Error", "Please fill title and amount");
            return;
        }

        const finalCategory = isCustom ? customCategory : category;
        if (!finalCategory) {
            Alert.alert("Error", "Please select or enter a category");
            return;
        }

        const val = parseFloat(amount.replace(/,/g, ''));
        if (isNaN(val)) {
            Alert.alert("Error", "Invalid amount");
            return;
        }

        // 1. Deduct from Wallet (Assuming Cash for manual entry)
        const balances = await getWalletBalance();
        const newCash = (balances.cash || 0) - val;
        await updateWalletBalance(newCash, 'cash');

        // 2. Add Transaction
        await addTransaction({
            title,
            amount: val,
            type: 'expense',
            category: finalCategory,
            mode: 'cash',
            date: parseDate(dateText) // Pass parsed date
        });

        // 3. Save Custom Category if new
        if (isCustom && customCategory.trim()) {
            await addCategory(customCategory);
        }

        Alert.alert("Success", "Expense Logged!");
        navigation.goBack();
    };

    // Helper to parse DD/MM/YYYY to ISO string
    const parseDate = (text) => {
        if (!text || text.trim() === '') return new Date().toISOString();
        const parts = text.split('/');
        if (parts.length === 3) {
            // DD/MM/YYYY -> YYYY-MM-DD
            const day = parts[0];
            const month = parts[1];
            const year = parts[2];
            // Basic validation
            if (day.length <= 2 && month.length <= 2 && year.length === 4) {
                const d = new Date(`${year}-${month}-${day}`);
                if (!isNaN(d.getTime())) {
                    return d.toISOString();
                }
            }
        }
        return new Date().toISOString(); // Fallback to now
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <Text style={[styles.title, { color: colors.primary }]}>Log Expense</Text>

            <View style={[styles.form, { backgroundColor: colors.cardBg }]}>
                <ScrollView showsVerticalScrollIndicator={false}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>What was it for?</Text>
                    <TextInput
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                        placeholder="e.g. Samosa Payment"
                        placeholderTextColor={colors.textGrey}
                        value={title}
                        onChangeText={setTitle}
                    />

                    <Text style={[styles.label, { color: colors.textGrey }]}>Amount (₹)</Text>
                    <TextInput
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                        placeholder="0"
                        placeholderTextColor={colors.textGrey}
                        keyboardType="numeric"
                        value={amount}
                        onChangeText={setAmount}
                    />

                    <Text style={[styles.label, { color: colors.textGrey }]}>Date (Optional)</Text>
                    <TextInput
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border, fontSize: 16 }]}
                        placeholder="DD/MM/YYYY (Leave empty for Today)"
                        placeholderTextColor={colors.textGrey}
                        placeholderTextColor={colors.textGrey}
                        value={dateText}
                        onChangeText={handleDateChange}
                        keyboardType="numeric"
                        maxLength={10}
                    />

                    <Text style={[styles.label, { color: colors.textGrey }]}>Category</Text>
                    <View style={styles.catContainer}>
                        {allCategories.map(cat => (
                            <TouchableOpacity
                                key={cat}
                                style={[
                                    styles.catChip,
                                    category === cat && !isCustom && { backgroundColor: colors.primary },
                                    category !== cat && { borderColor: colors.border, borderWidth: 1 }
                                ]}
                                onPress={() => { setCategory(cat); setIsCustom(false); }}
                            >
                                <Text style={[
                                    styles.catText,
                                    category === cat && !isCustom ? { color: colors.white } : { color: colors.textGrey }
                                ]}>{cat}</Text>
                            </TouchableOpacity>
                        ))}
                        <TouchableOpacity
                            style={[
                                styles.catChip,
                                isCustom && { backgroundColor: colors.primary },
                                !isCustom && { borderColor: colors.border, borderWidth: 1 }
                            ]}
                            onPress={() => setIsCustom(true)}
                        >
                            <Text style={[
                                styles.catText,
                                isCustom ? { color: colors.white } : { color: colors.textGrey }
                            ]}>+ Custom</Text>
                        </TouchableOpacity>
                    </View>

                    {isCustom && (
                        <TextInput
                            style={[styles.input, { marginTop: 10, color: colors.textDark, borderBottomColor: colors.border }]}
                            placeholder="Enter category name"
                            placeholderTextColor={colors.textGrey}
                            value={customCategory}
                            onChangeText={setCustomCategory}
                        />
                    )}

                    <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                        <Text style={[styles.btnText, { color: colors.white }]}>Save Expense</Text>
                    </TouchableOpacity>
                </ScrollView>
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
        marginBottom: 24,
    },
    form: {
        padding: 24,
        borderRadius: 20,
        flex: 1,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        fontSize: 18,
        fontWeight: '600',
        borderBottomWidth: 1,
        paddingVertical: 8,
        marginBottom: 24,
    },
    catContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 24,
    },
    catChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    catText: {
        fontSize: 14,
        fontWeight: '600',
    },
    saveBtn: {
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20,
    },
    btnText: {
        fontWeight: '700',
        fontSize: 16,
    },
});

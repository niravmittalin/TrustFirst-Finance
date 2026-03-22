import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { getUserProfile, updateWalletBalance, getWalletBalance, addTransaction, getPaidCommitments, markCommitmentAsPaid, unmarkCommitmentAsPaid, getManualCommitments, saveManualCommitment, deleteManualCommitment } from '../utils/storage';

export default function CommitmentsScreen({ navigation }) {
    const { colors } = useTheme();
    const [commitments, setCommitments] = useState([]);

    useEffect(() => {
        loadCommitments();
    }, []);

    const loadCommitments = async () => {
        const profile = await getUserProfile();
        const paidItems = await getPaidCommitments();  // NEW
        const manualItems = await getManualCommitments(); // NEW

        // In a real app, these would be individual line items. 
        // For MVP, we generate dummy items based on the "Total" they entered.
        const items = [];
        if (profile.bills && parseFloat(profile.bills) > 0) {
            items.push({ id: '1', title: 'Monthly Rent/Bills', amount: profile.bills, dueDay: profile.billsDate, isPaid: false });
        }
        if (profile.sips && parseFloat(profile.sips) > 0) {
            items.push({ id: '2', title: 'SIP Investments', amount: profile.sips, dueDay: profile.sipsDate, isPaid: false });
        }
        if (profile.subscriptions && parseFloat(profile.subscriptions) > 0) {
            items.push({ id: '3', title: 'Netflix & Subs', amount: profile.subscriptions, dueDay: profile.subsDate, isPaid: false });
        }
        // Default item if empty
        if (items.length === 0) {
            items.push({ id: '4', title: 'Broadband Bill', amount: '1000', dueDay: '5', isPaid: false });
        }

        // Merge Manual Items
        const allItems = [...items, ...manualItems];

        // Apply persisted paid status
        const finalItems = allItems.map(item => ({
            ...item,
            isPaid: paidItems.includes(item.id)
        }));

        setCommitments(finalItems);
    };

    const [newTitle, setNewTitle] = useState('');
    const [newAmount, setNewAmount] = useState('');
    const [newDueDay, setNewDueDay] = useState('');
    const [showAdd, setShowAdd] = useState(false);

    // Helper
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

    const handleAdd = async () => {
        if (!newTitle || !newAmount) {
            Alert.alert("Error", "Enter Name and Amount");
            return;
        }

        // Validate Day
        if (newDueDay && (parseInt(newDueDay) < 1 || parseInt(newDueDay) > 31)) {
            Alert.alert("Error", "Enter a valid day (1-31)");
            return;
        }

        const newItem = {
            id: Date.now().toString(),
            title: newTitle,
            amount: newAmount.replace(/,/g, ''),
            dueDay: newDueDay, // Save the day
            isPaid: false
        };

        await saveManualCommitment(newItem);
        await loadCommitments(); // Reload all

        setNewTitle('');
        setNewAmount('');
        setNewDueDay('');
        setShowAdd(false);
    };

    const handleDelete = (item) => {
        // Only allow deleting manual items (simple check: id length > 5)
        if (item.id.length < 5) {
            Alert.alert("Default Item", "You cannot delete default profile commitments. Go to Profile to edit.");
            return;
        }

        Alert.alert(
            "Delete Bill?",
            `Are you sure you want to remove "${item.title}"?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: 'destructive',
                    onPress: async () => {
                        await deleteManualCommitment(item.id);
                        await loadCommitments();
                        Alert.alert("Deleted", "Commitment removed.");
                    }
                }
            ]
        );
    };

    const toggleStatus = (id) => {
        const item = commitments.find(c => c.id === id);
        if (!item) return;

        if (item.isPaid) {
            // Allow unmarking without refund logic for MVP simplicity, or warn.
            Alert.alert(
                "Reset Status?",
                "This will unmark the bill as paid, but the transaction remains in your history.",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Unmark",
                        onPress: async () => {
                            await unmarkCommitmentAsPaid(id);
                            setCommitments(prev => prev.map(c => c.id === id ? { ...c, isPaid: false } : c));
                        }
                    }
                ]
            );
            return;
        }

        // Marking as PAID
        Alert.alert(
            "Confirm Payment",
            `Mark "${item.title}" as paid? \n\n₹${item.amount} will be deducted from your Bank Balance.`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Pay & Deduct",
                    onPress: async () => {
                        try {
                            const amountVal = parseFloat(item.amount.replace(/,/g, ''));

                            // 1. Deduct from Bank
                            const balances = await getWalletBalance();
                            const newBank = (balances.bank || 0) - amountVal;
                            await updateWalletBalance(newBank, 'bank');

                            // 2. Add Transaction
                            await addTransaction({
                                title: `Bill: ${item.title}`,
                                amount: amountVal,
                                type: 'expense',
                                category: 'Bills'
                            });

                            // 3. Update UI
                            await markCommitmentAsPaid(id);
                            setCommitments(prev => prev.map(c => c.id === id ? { ...c, isPaid: true } : c));
                            Alert.alert("Success", "Bill paid and balance updated!");
                        } catch (e) {
                            Alert.alert("Error", "Could not process payment.");
                        }
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.primary }]}>Your Commitments</Text>
                <TouchableOpacity onPress={() => setShowAdd(!showAdd)}>
                    <Text style={[styles.addBtnText, { color: colors.secondary }]}>{showAdd ? 'Cancel' : '+ Add New'}</Text>
                </TouchableOpacity>
            </View>
            <Text style={[styles.subtitle, { color: colors.textGrey }]}>Track your fixed obligations manually.</Text>

            {showAdd && (
                <View style={[styles.addForm, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <TextInput
                        placeholder="Bill Name (e.g. WiFi)"
                        placeholderTextColor={colors.textGrey}
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                        value={newTitle}
                        onChangeText={setNewTitle}
                    />
                    <TextInput
                        placeholder="Amount (₹)"
                        placeholderTextColor={colors.textGrey}
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                        keyboardType="numeric"
                        value={newAmount}
                        onChangeText={(text) => {
                            const cleaned = text.replace(/[^0-9]/g, '');
                            setNewAmount(formatToIndian(cleaned));
                        }}
                    />
                    <TextInput
                        placeholder="Due Day (1-31)"
                        placeholderTextColor={colors.textGrey}
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                        keyboardType="numeric"
                        maxLength={2}
                        value={newDueDay}
                        onChangeText={setNewDueDay}
                    />
                    <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAdd}>
                        <Text style={[styles.saveBtnText, { color: colors.white }]}>Save</Text>
                    </TouchableOpacity>
                </View>
            )}

            <ScrollView contentContainerStyle={styles.list}>
                {commitments.map(item => {
                    // Logic for Days Left
                    let daysLeftMsg = '';
                    let isCritical = false;

                    if (item.dueDay) {
                        const now = new Date();
                        const currentDay = now.getDate();
                        const dueDay = parseInt(item.dueDay);

                        let diff = dueDay - currentDay;
                        if (diff < 0) {
                            // Due date passed this month, so it's next month
                            // Roughly add 30 days
                            diff += 30;
                        }

                        daysLeftMsg = `${diff} days left`;
                        if (diff <= 3) isCritical = true;
                        if (diff === 0) { daysLeftMsg = 'Due Today'; isCritical = true; }
                    }

                    return (
                        <TouchableOpacity
                            key={item.id}
                            style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.border, borderWidth: 1 }]}
                            onLongPress={() => handleDelete(item)}
                            delayLongPress={500}
                            activeOpacity={0.9}
                        >
                            <View>
                                <Text style={[styles.itemTitle, { color: colors.textDark }]}>{item.title}</Text>
                                <Text style={[styles.itemAmount, { color: colors.primary }]}>₹ {item.amount}</Text>
                                {item.dueDay && (
                                    <Text style={[
                                        styles.dueText,
                                        { color: isCritical ? colors.danger : colors.textGrey, fontWeight: isCritical ? 'bold' : 'normal' }
                                    ]}>
                                        Next: {daysLeftMsg}
                                    </Text>
                                )}
                            </View>

                            <TouchableOpacity
                                style={[
                                    styles.statusBtn,
                                    item.isPaid ?
                                        { borderColor: colors.success, backgroundColor: colors.success + '15' } :
                                        { borderColor: colors.danger, backgroundColor: colors.danger + '15' }
                                ]}
                                onPress={() => toggleStatus(item.id)}
                            >
                                <Text style={[
                                    styles.btnText,
                                    { color: item.isPaid ? colors.success : colors.danger }
                                ]}>
                                    {item.isPaid ? 'PAID' : 'Pay Now'}
                                </Text>
                            </TouchableOpacity>
                        </TouchableOpacity>
                    )
                })}
            </ScrollView>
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
    list: {
        paddingBottom: 40,
    },
    card: {
        padding: 20,
        borderRadius: 16,
        marginBottom: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    itemTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    itemAmount: {
        fontSize: 18,
        fontWeight: '700',
    },
    statusBtn: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 2,
    },
    btnText: {
        fontWeight: '700',
        fontSize: 14,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    addBtnText: {
        fontWeight: '700',
        fontSize: 16,
    },
    addForm: {
        padding: 16,
        borderRadius: 16,
        marginBottom: 20,
        borderWidth: 1,
    },
    input: {
        borderBottomWidth: 1,
        paddingVertical: 8,
        marginBottom: 12,
        fontSize: 16,
    },
    saveBtn: {
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    saveBtnText: {
        fontWeight: '700',
    },
    dueText: {
        marginTop: 6,
        fontSize: 12,
    }
});

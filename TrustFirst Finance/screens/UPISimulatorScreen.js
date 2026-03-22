import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Modal, Alert, ScrollView, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import {
    addTransaction,
    updateWalletBalance,
    getWalletBalance,
    getKnownPeers,
    saveKnownPeer,
    getCategories,
    addCategory
} from '../utils/storage';

export default function UPISimulatorScreen({ navigation }) {
    const { colors } = useTheme();
    const [upiId, setUpiId] = useState('');
    const [amount, setAmount] = useState('');
    const [dateText, setDateText] = useState(''); // DD/MM/YYYY

    const handleDateChange = (text) => {
        const cleaned = text.replace(/[^0-9]/g, '');
        let formatted = cleaned;
        if (cleaned.length > 2) formatted = cleaned.substring(0, 2) + '/' + cleaned.substring(2);
        if (cleaned.length > 4) formatted = formatted.substring(0, 5) + '/' + formatted.substring(5, 9);
        if (formatted.length > 10) formatted = formatted.substring(0, 10);
        setDateText(formatted);
    };

    const [modalVisible, setModalVisible] = useState(false);
    const [modalStep, setModalStep] = useState('ask_regular'); // ask_regular | select_category | add_custom

    // Data
    const [knownPeers, setKnownPeers] = useState({});
    const [categories, setCategories] = useState([]);
    const [customCategory, setCustomCategory] = useState('');

    const [mode, setMode] = useState('send'); // send | receive

    // Load Data on Mount
    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const peers = await getKnownPeers();
        const cats = await getCategories();
        setKnownPeers(peers);
        setCategories(cats);
    };

    // Helper
    const formatToIndian = (numStr) => {
        if (!numStr) return '';
        const x = numStr.replace(/,/g, '');
        const lastThree = x.substring(x.length - 3);
        const otherNumbers = x.substring(0, x.length - 3);
        if (otherNumbers !== '') {
            return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
        }
        return lastThree; // Fixed to return lastThree instead of x if otherNumbers is empty 
        // Logic fix: previously if x was 123, otherNumbers is empty, returns 123. Correct.
    };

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

    const handleSimulatePayment = async () => {
        if (!upiId || !amount) {
            Alert.alert("Enter details", "Please fill in all fields.");
            return;
        }

        // Refresh data to be sure
        await loadData();

        const val = parseFloat(amount.replace(/,/g, ''));

        // If Receive mode, just log it immediately
        if (mode === 'receive') {
            await addTransaction({
                title: `Received from ${upiId}`,
                amount: val,
                type: 'credit',
                category: 'UPI Income',
                date: parseDate(dateText)
            });

            const balances = await getWalletBalance();
            await updateWalletBalance(balances.bank + val, 'bank');

            Alert.alert("Success", "Money received! Bank updated.");
            navigation.goBack();
            return;
        }

        // --- SEND MODE ---

        // Check if UPI ID is known
        if (knownPeers[upiId]) {
            // Auto Categorize
            const category = knownPeers[upiId];

            // Deduct
            const balances = await getWalletBalance();
            const newBank = balances.bank - val;
            await updateWalletBalance(newBank, 'bank');

            // Log
            await addTransaction({
                title: `Paid to ${upiId}`,
                amount: val,
                type: 'expense',
                category: category,
                date: parseDate(dateText)
            });

            Alert.alert(
                "Payment Successful",
                `Paid ₹${val} to ${upiId}.\n\nAuto-categorized as: ${category}`
            );
            navigation.goBack();
        } else {
            // Unknown Peer -> Trigger Learning Flow
            setModalStep('ask_regular');
            setModalVisible(true);
        }
    };

    const finalizeTransaction = async (category, isRegular) => {
        setModalVisible(false);
        const val = parseFloat(amount.replace(/,/g, ''));

        // Deduct
        const balances = await getWalletBalance();
        const newBank = balances.bank - val;
        await updateWalletBalance(newBank, 'bank');

        // Learn if regular
        if (isRegular) {
            await saveKnownPeer(upiId, category);
        }

        // Log
        await addTransaction({
            title: `Paid to ${upiId}`,
            amount: val,
            type: 'expense',
            category: category,
            date: parseDate(dateText)
        });

        Alert.alert(
            "Logged & Learned",
            `Transaction recorded under '${category}'.${isRegular ? '\nFuture payments will use this category.' : ''}`
        );
        navigation.goBack();
    };

    const handleAddCustomCategory = async () => {
        if (!customCategory.trim()) return;

        await addCategory(customCategory);
        await finalizeTransaction(customCategory, true); // Assume custom added implies regular use or at least valid category
    };

    // Render Modal Content based on Step
    const renderModalContent = () => {
        if (modalStep === 'ask_regular') {
            return (
                <>
                    <Text style={[styles.modalTitle, { color: colors.primary }]}>New Payment Detected</Text>
                    <Text style={[styles.modalText, { color: colors.textDark }]}>
                        Is <Text style={{ fontWeight: '700' }}>{upiId}</Text> a regular payment?
                    </Text>

                    <TouchableOpacity
                        style={[styles.modalBtn, { backgroundColor: colors.secondary }]}
                        onPress={() => setModalStep('select_category')}
                    >
                        <Text style={[styles.btnText, { color: colors.white }]}>Yes, I pay here often</Text>
                        <Text style={styles.btnSubText}>(Select a category to auto-remember)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.modalBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.textGrey }]}
                        onPress={() => finalizeTransaction('One-time Expense', false)}
                    >
                        <Text style={[styles.btnText, { color: colors.textDark }]}>No, One-time only</Text>
                    </TouchableOpacity>
                </>
            );
        }

        if (modalStep === 'select_category') {
            return (
                <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                        <TouchableOpacity onPress={() => setModalStep('ask_regular')} style={{ padding: 4, marginRight: 8 }}>
                            <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                        </TouchableOpacity>
                        <Text style={[styles.modalTitle, { marginBottom: 0, color: colors.primary }]}>Select Category</Text>
                    </View>

                    <Text style={[styles.modalSubTitle, { color: colors.textGrey }]}>
                        What is this payment for? We'll remember this for next time.
                    </Text>

                    <View style={{ height: 250 }}>
                        <FlatList
                            data={categories}
                            keyExtractor={(item) => item}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.categoryOption, { borderBottomColor: colors.border }]}
                                    onPress={() => finalizeTransaction(item, true)}
                                >
                                    <Text style={[styles.categoryText, { color: colors.textDark }]}>{item}</Text>
                                    <Ionicons name="chevron-forward" size={16} color={colors.textGrey} />
                                </TouchableOpacity>
                            )}
                        />
                    </View>

                    <TouchableOpacity
                        style={[styles.modalBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary, marginTop: 12 }]}
                        onPress={() => setModalStep('add_custom')}
                    >
                        <Text style={[styles.btnText, { color: colors.primary }]}>+ Add New Category</Text>
                    </TouchableOpacity>
                </>
            );
        }

        if (modalStep === 'add_custom') {
            return (
                <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                        <TouchableOpacity onPress={() => setModalStep('select_category')} style={{ padding: 4, marginRight: 8 }}>
                            <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                        </TouchableOpacity>
                        <Text style={[styles.modalTitle, { marginBottom: 0, color: colors.primary }]}>New Category</Text>
                    </View>

                    <Text style={[styles.modalSubTitle, { color: colors.textGrey }]}>
                        Enter a name for this new category (e.g., "Gym", "Subscription").
                    </Text>

                    <TextInput
                        style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                        placeholder="Category Name"
                        placeholderTextColor={colors.textGrey}
                        value={customCategory}
                        onChangeText={setCustomCategory}
                        autoFocus={true}
                    />

                    <TouchableOpacity
                        style={[styles.modalBtn, { backgroundColor: colors.primary, marginTop: 16 }]}
                        onPress={handleAddCustomCategory}
                    >
                        <Text style={[styles.btnText, { color: colors.white }]}>Save & Categorize</Text>
                    </TouchableOpacity>
                </>
            );
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 16 }}>
                    <Ionicons name="arrow-back" size={24} color={colors.primary} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.primary }]}>UPI Simulator</Text>
            </View>

            {/* Mode Toggle */}
            <View style={{ flexDirection: 'row', marginBottom: 24, backgroundColor: colors.cardBg, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: colors.border }}>
                <TouchableOpacity
                    style={{ flex: 1, padding: 12, alignItems: 'center', backgroundColor: mode === 'send' ? colors.background : 'transparent', borderRadius: 10 }}
                    onPress={() => setMode('send')}
                >
                    <Text style={{ fontWeight: '700', color: mode === 'send' ? colors.danger : colors.textGrey }}>Send (Pay)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={{ flex: 1, padding: 12, alignItems: 'center', backgroundColor: mode === 'receive' ? colors.background : 'transparent', borderRadius: 10 }}
                    onPress={() => setMode('receive')}
                >
                    <Text style={{ fontWeight: '700', color: mode === 'receive' ? colors.success : colors.textGrey }}>Receive (Get)</Text>
                </TouchableOpacity>
            </View>

            <View style={[styles.card, { backgroundColor: colors.cardBg, shadowColor: '#000' }]}>
                <Text style={[styles.label, { color: colors.textGrey }]}>{mode === 'send' ? 'Merchant UPI ID' : 'Payer UPI ID'}</Text>
                <TextInput
                    style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                    placeholder={mode === 'send' ? "shop@upi" : "friend@upi"}
                    placeholderTextColor={colors.textGrey}
                    value={upiId}
                    onChangeText={setUpiId}
                    autoCapitalize="none"
                />

                <Text style={[styles.label, { color: colors.textGrey }]}>Amount</Text>
                <TextInput
                    style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
                    placeholder="₹ 0"
                    placeholderTextColor={colors.textGrey}
                    keyboardType="numeric"
                    value={amount}
                    onChangeText={(text) => {
                        const cleaned = text.replace(/[^0-9]/g, '');
                        setAmount(formatToIndian(cleaned));
                    }}
                />

                <Text style={[styles.label, { color: colors.textGrey }]}>Date (Optional)</Text>
                <TextInput
                    style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border, fontSize: 16 }]}
                    placeholder="DD/MM/YYYY (Leave empty for Today)"
                    placeholderTextColor={colors.textGrey}
                    value={dateText}
                    onChangeText={handleDateChange}
                    keyboardType="numeric"
                    maxLength={10}
                />

                <TouchableOpacity style={[styles.payBtn, { backgroundColor: mode === 'send' ? colors.primary : colors.success }]} onPress={handleSimulatePayment}>
                    <Text style={[styles.payBtnText, { color: colors.white }]}>{mode === 'send' ? 'Simulate Payment' : 'Receive Money'}</Text>
                </TouchableOpacity>
            </View>

            {/* The Intelligence Modal */}
            <Modal transparent={true} visible={modalVisible} animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        {renderModalContent()}
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
    },
    card: {
        padding: 24,
        borderRadius: 20,
        elevation: 2,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        borderBottomWidth: 1,
        fontSize: 18,
        paddingVertical: 8,
        marginBottom: 24,
        fontWeight: '600',
    },
    payBtn: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    payBtnText: {
        fontWeight: '700',
        fontSize: 16,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        padding: 20
    },
    modalContent: {
        borderRadius: 24,
        padding: 24,
        maxHeight: '80%',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 8,
    },
    modalSubTitle: {
        fontSize: 14,
        marginBottom: 20,
        lineHeight: 20
    },
    modalText: {
        fontSize: 16,
        marginBottom: 24,
        lineHeight: 24,
    },
    modalBtn: {
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 12,
        justifyContent: 'center'
    },
    btnText: {
        fontSize: 16,
        fontWeight: '700',
    },
    btnSubText: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
    },
    categoryOption: {
        paddingVertical: 14,
        borderBottomWidth: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    categoryText: {
        fontSize: 16,
        fontWeight: '500'
    }
});

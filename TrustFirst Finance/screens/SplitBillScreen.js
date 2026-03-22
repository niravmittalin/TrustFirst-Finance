import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getSplitBills, addSplitBill, settleSplitBill, getSplitBalances } from '../utils/storage';

export default function SplitBillScreen({ navigation }) {
    const { colors } = useTheme();
    const [bills, setBills] = useState([]);
    const [balances, setBalances] = useState({ youOwe: 0, owedToYou: 0 });
    const [modalVisible, setModalVisible] = useState(false);

    // Form State
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [friendName, setFriendName] = useState('');
    const [paidBy, setPaidBy] = useState('Me'); // 'Me' or 'Friend'

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        const b = await getSplitBills();
        setBills(b);
        const bal = await getSplitBalances();
        setBalances(bal);
    };

    const [splitType, setSplitType] = useState('equal'); // 'equal' | 'custom'
    const [friendShare, setFriendShare] = useState('');

    const handleAddBill = async () => {
        if (!description || !amount || !friendName) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }

        await addSplitBill({
            description,
            amount: parseFloat(amount),
            friendName,
            paidBy,
            splitType,
            friendShare: parseFloat(friendShare)
        });

        setModalVisible(false);
        resetForm();
        loadData();
    };

    const handleSettle = async (id) => {
        Alert.alert(
            "Settle Up",
            "Mark this bill as paid?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Yes", onPress: async () => {
                        await settleSplitBill(id);
                        loadData();
                    }
                }
            ]
        );
    };

    const handleRemind = (name) => {
        Alert.alert("Reminder Sent", `A reminder notification has been sent to ${name}! 🔔`);
    };

    const resetForm = () => {
        setDescription('');
        setAmount('');
        setFriendName('');
        setPaidBy('Me');
        setSplitType('equal');
        setFriendShare('');
    };

    const renderItem = ({ item }) => {
        const isOwedToMe = item.paidBy === 'Me';

        // Calculate displayed share
        let displayAmount = 0;
        if (item.friendShare !== undefined) {
            // New Logic
            if (isOwedToMe) {
                displayAmount = item.friendShare; // Friend owes me their share
            } else {
                displayAmount = parseFloat(item.amount) - item.friendShare; // Friend paid, I owe (Total - FriendShare)
            }
        } else {
            // Fallback
            displayAmount = parseFloat(item.amount) / 2;
        }

        return (
            <View style={[styles.card, { backgroundColor: colors.cardBg, opacity: item.isSettled ? 0.6 : 1 }]}>
                <View style={{ flex: 1 }}>
                    <Text style={[styles.desc, { color: colors.textDark }]}>{item.description}</Text>
                    <Text style={[styles.sub, { color: colors.textGrey }]}>
                        with {item.friendName} • {new Date(item.date).toLocaleDateString()}
                    </Text>
                    {item.isSettled ? (
                        <View style={[styles.badge, { backgroundColor: colors.success }]}>
                            <Text style={styles.badgeText}>Settled</Text>
                        </View>
                    ) : (
                        <Text style={[styles.status, { color: isOwedToMe ? colors.success : colors.danger }]}>
                            {isOwedToMe ? `You lent ₹${displayAmount}` : `You owe ₹${displayAmount}`}
                        </Text>
                    )}
                </View>

                {!item.isSettled && (
                    <View style={styles.actions}>
                        {isOwedToMe ? (
                            <TouchableOpacity onPress={() => handleRemind(item.friendName)} style={[styles.actionBtn, { backgroundColor: colors.primary }]}>
                                <Text style={styles.actionText}>Remind</Text>
                            </TouchableOpacity>
                        ) : null}

                        <TouchableOpacity onPress={() => handleSettle(item.id)} style={[styles.actionBtn, { backgroundColor: colors.border, marginLeft: 8 }]}>
                            <Text style={[styles.actionText, { color: colors.textDark }]}>Settle</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>Split Bills</Text>
                <View style={{ width: 24 }} />
            </View>

            {/* Summary Cards */}
            <View style={styles.summaryContainer}>
                <View style={[styles.summaryCard, { backgroundColor: 'rgba(255, 99, 132, 0.1)' }]}>
                    <Text style={[styles.summaryLabel, { color: colors.textGrey }]}>You Owe</Text>
                    <Text style={[styles.summaryValue, { color: colors.danger }]}>₹{balances.youOwe}</Text>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: 'rgba(75, 192, 192, 0.1)' }]}>
                    <Text style={[styles.summaryLabel, { color: colors.textGrey }]}>Owed to You</Text>
                    <Text style={[styles.summaryValue, { color: colors.success }]}>₹{balances.owedToYou}</Text>
                </View>
            </View>

            <FlatList
                data={bills}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <Text style={{ textAlign: 'center', marginTop: 40, color: colors.textGrey }}>No split bills yet.</Text>
                }
            />

            {/* FAB */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => setModalVisible(true)}
            >
                <Ionicons name="add" size={32} color="#fff" />
            </TouchableOpacity>

            {/* Add Bill Modal */}
            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { backgroundColor: colors.cardBg }]}>
                        <Text style={[styles.modalTitle, { color: colors.textDark }]}>New Split Bill</Text>

                        <TextInput
                            placeholder="Description (e.g. Dinner)"
                            placeholderTextColor={colors.textGrey}
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            value={description}
                            onChangeText={setDescription}
                        />

                        <TextInput
                            placeholder="Total Amount"
                            placeholderTextColor={colors.textGrey}
                            keyboardType="numeric"
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            value={amount}
                            onChangeText={setAmount}
                        />

                        <TextInput
                            placeholder="Friend's Name"
                            placeholderTextColor={colors.textGrey}
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            value={friendName}
                            onChangeText={setFriendName}
                        />

                        <Text style={[styles.label, { color: colors.textGrey }]}>Who paid?</Text>
                        <View style={styles.radioContainer}>
                            <TouchableOpacity
                                style={[styles.radio, paidBy === 'Me' && { backgroundColor: colors.primary }]}
                                onPress={() => setPaidBy('Me')}
                            >
                                <Text style={{ color: paidBy === 'Me' ? '#fff' : colors.textGrey }}>Me</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.radio, paidBy === 'Friend' && { backgroundColor: colors.primary }]}
                                onPress={() => setPaidBy('Friend')}
                            >
                                <Text style={{ color: paidBy === 'Friend' ? '#fff' : colors.textGrey }}>Friend</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={[styles.label, { color: colors.textGrey }]}>Split Type</Text>
                        <View style={styles.radioContainer}>
                            <TouchableOpacity
                                style={[styles.radio, splitType === 'equal' && { backgroundColor: colors.primary }]}
                                onPress={() => setSplitType('equal')}
                            >
                                <Text style={{ color: splitType === 'equal' ? '#fff' : colors.textGrey }}>Equal (50/50)</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.radio, splitType === 'custom' && { backgroundColor: colors.primary }]}
                                onPress={() => setSplitType('custom')}
                            >
                                <Text style={{ color: splitType === 'custom' ? '#fff' : colors.textGrey }}>Custom</Text>
                            </TouchableOpacity>
                        </View>

                        {splitType === 'custom' && (
                            <View>
                                <Text style={[styles.label, { color: colors.textGrey, fontSize: 12 }]}>
                                    How much is {friendName || 'Friend'}'s share?
                                </Text>
                                <TextInput
                                    placeholder="Enter amount"
                                    placeholderTextColor={colors.textGrey}
                                    keyboardType="numeric"
                                    style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                                    value={friendShare}
                                    onChangeText={setFriendShare}
                                />
                            </View>
                        )}

                        <View style={styles.modalActions}>
                            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 10 }}>
                                <Text style={{ color: colors.textGrey }}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleAddBill} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
                                <Text style={{ color: '#fff', fontWeight: 'bold' }}>Split Bill</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', padding: 24, justifyContent: 'space-between' },
    title: { fontSize: 20, fontWeight: '700' },
    summaryContainer: { flexDirection: 'row', paddingHorizontal: 24, gap: 16, marginBottom: 16 },
    summaryCard: { flex: 1, padding: 16, borderRadius: 16, alignItems: 'center' },
    summaryLabel: { fontSize: 12, marginBottom: 4 },
    summaryValue: { fontSize: 18, fontWeight: '700' },
    list: { padding: 24, paddingBottom: 100 },
    card: { padding: 16, borderRadius: 16, marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    desc: { fontSize: 16, fontWeight: '600' },
    sub: { fontSize: 12, marginTop: 2 },
    status: { fontSize: 14, fontWeight: '700', marginTop: 4 },
    badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, alignSelf: 'flex-start', marginTop: 4 },
    badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
    actions: { flexDirection: 'row' },
    actionBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
    actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
    fab: { position: 'absolute', bottom: 30, right: 30, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 5 },
    modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
    modalContent: { padding: 24, borderRadius: 20 },
    modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 20, textAlign: 'center' },
    input: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 16, fontSize: 16 },
    label: { marginBottom: 8 },
    radioContainer: { flexDirection: 'row', gap: 12, marginBottom: 24 },
    radio: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#ccc' },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 16 },
    saveBtn: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12 }
});

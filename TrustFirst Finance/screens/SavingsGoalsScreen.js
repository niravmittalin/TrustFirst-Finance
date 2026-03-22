
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getSavingsGoals, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal } from '../utils/storage';

export default function SavingsGoalsScreen({ navigation }) {
    const { colors } = useTheme();
    const [goals, setGoals] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [addMoneyModalVisible, setAddMoneyModalVisible] = useState(false);

    // New Goal Form
    const [title, setTitle] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [savedAmount, setSavedAmount] = useState('');
    const [icon, setIcon] = useState('gift');

    // Add Money Form
    const [selectedGoal, setSelectedGoal] = useState(null);
    const [moneyToAdd, setMoneyToAdd] = useState('');

    useFocusEffect(
        useCallback(() => {
            loadGoals();
        }, [])
    );

    const loadGoals = async () => {
        const g = await getSavingsGoals();
        setGoals(g);
    };

    const handleCreateGoal = async () => {
        if (!title || !targetAmount) {
            Alert.alert("Error", "Please fill title and target amount");
            return;
        }

        await addSavingsGoal({
            title,
            targetAmount: parseFloat(targetAmount),
            savedAmount: savedAmount ? parseFloat(savedAmount) : 0,
            icon,
            color: colors.primary
        });

        setModalVisible(false);
        resetForm();
        loadGoals();
    };

    const handleAddMoney = async () => {
        if (!moneyToAdd || !selectedGoal) return;

        await updateSavingsGoal(selectedGoal.id, moneyToAdd);
        setAddMoneyModalVisible(false);
        setMoneyToAdd('');
        setSelectedGoal(null);
        loadGoals();
        Alert.alert("Awesome!", `Added ₹${moneyToAdd} to ${selectedGoal.title}`);
    };

    const handleDelete = (id) => {
        Alert.alert("Delete Goal", "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                    await deleteSavingsGoal(id);
                    loadGoals();
                }
            }
        ]);
    };

    const resetForm = () => {
        setTitle('');
        setTargetAmount('');
        setSavedAmount('');
    };

    const calculateProgress = (saved, target) => {
        if (!target) return 0;
        return Math.min(100, (saved / target) * 100);
    };

    const ICONS = ['gift', 'airplane', 'car', 'home', 'laptop', 'phone-portrait', 'game-controller', 'school'];

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>Savings Goals</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
                {goals.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="trophy-outline" size={64} color={colors.textGrey} style={{ opacity: 0.5 }} />
                        <Text style={[styles.emptyText, { color: colors.textGrey }]}>No active goals.</Text>
                        <Text style={[styles.emptySub, { color: colors.textGrey }]}>Set a target for your dream purchase!</Text>
                    </View>
                ) : (
                    goals.map(goal => {
                        const progress = calculateProgress(goal.savedAmount, goal.targetAmount);
                        return (
                            <View key={goal.id} style={[styles.goalCard, { backgroundColor: colors.cardBg }]}>
                                <View style={styles.cardHeader}>
                                    <View style={[styles.iconBox, { backgroundColor: colors.secondary + '20' }]}>
                                        <Ionicons name={goal.icon || 'gift'} size={24} color={colors.secondary} />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: 16 }}>
                                        <Text style={[styles.goalTitle, { color: colors.textDark }]}>{goal.title}</Text>
                                        <Text style={[styles.goalAmount, { color: colors.textGrey }]}>
                                            ₹{goal.savedAmount.toLocaleString()} / ₹{goal.targetAmount.toLocaleString()}
                                        </Text>
                                    </View>
                                    <TouchableOpacity onPress={() => handleDelete(goal.id)}>
                                        <Ionicons name="trash-outline" size={20} color={colors.textGrey} />
                                    </TouchableOpacity>
                                </View>

                                {/* Progress Bar */}
                                <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
                                    <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: progress >= 100 ? colors.success : colors.primary }]} />
                                </View>
                                <Text style={[styles.progressText, { color: colors.primary }]}>{progress.toFixed(0)}% Achieved</Text>

                                <TouchableOpacity
                                    style={[styles.addMoneyBtn, { borderColor: colors.primary }]}
                                    onPress={() => {
                                        setSelectedGoal(goal);
                                        setAddMoneyModalVisible(true);
                                    }}
                                >
                                    <Text style={[styles.addMoneyText, { color: colors.primary }]}>+ Add Money</Text>
                                </TouchableOpacity>
                            </View>
                        );
                    })
                )}
            </ScrollView>

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => setModalVisible(true)}
            >
                <Ionicons name="add" size={32} color="#FFF" />
            </TouchableOpacity>

            {/* Create Goal Modal */}
            <Modal visible={modalVisible} animationType="slide" transparent>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.cardBg }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: colors.textDark }]}>New Savings Goal</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color={colors.textGrey} />
                            </TouchableOpacity>
                        </View>

                        <Text style={[styles.label, { color: colors.textGrey }]}>Goal Name</Text>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            placeholder="e.g. New Laptop"
                            placeholderTextColor={colors.textGrey}
                            value={title}
                            onChangeText={setTitle}
                        />

                        <Text style={[styles.label, { color: colors.textGrey }]}>Target Amount (₹)</Text>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            placeholder="50000"
                            placeholderTextColor={colors.textGrey}
                            keyboardType="numeric"
                            value={targetAmount}
                            onChangeText={setTargetAmount}
                        />

                        <Text style={[styles.label, { color: colors.textGrey }]}>Current Savings (Optional)</Text>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            placeholder="0"
                            placeholderTextColor={colors.textGrey}
                            keyboardType="numeric"
                            value={savedAmount}
                            onChangeText={setSavedAmount}
                        />

                        <Text style={[styles.label, { color: colors.textGrey }]}>Icon</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
                            {ICONS.map(i => (
                                <TouchableOpacity
                                    key={i}
                                    style={[styles.iconOption, icon === i && { backgroundColor: colors.primary + '20', borderColor: colors.primary }]}
                                    onPress={() => setIcon(i)}
                                >
                                    <Ionicons name={i} size={24} color={icon === i ? colors.primary : colors.textGrey} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleCreateGoal}>
                            <Text style={styles.saveBtnText}>Create Goal</Text>
                        </TouchableOpacity>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Add Money Modal */}
            <Modal visible={addMoneyModalVisible} animationType="fade" transparent>
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.cardBg, height: 'auto' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={[styles.modalTitle, { color: colors.textDark }]}>Add to {selectedGoal?.title}</Text>
                            <TouchableOpacity onPress={() => setAddMoneyModalVisible(false)}>
                                <Ionicons name="close" size={24} color={colors.textGrey} />
                            </TouchableOpacity>
                        </View>

                        <Text style={[styles.label, { color: colors.textGrey }]}>Amount to add (₹)</Text>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, borderColor: colors.border }]}
                            placeholder="1000"
                            placeholderTextColor={colors.textGrey}
                            keyboardType="numeric"
                            value={moneyToAdd}
                            onChangeText={setMoneyToAdd}
                            autoFocus
                        />

                        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAddMoney}>
                            <Text style={styles.saveBtnText}>Add Funds</Text>
                        </TouchableOpacity>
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
    goalCard: { padding: 20, borderRadius: 20, marginBottom: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    iconBox: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    goalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
    goalAmount: { fontSize: 14 },
    progressBg: { height: 12, borderRadius: 6, width: '100%', overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 6 },
    progressText: { fontSize: 12, fontWeight: '700', marginTop: 8, textAlign: 'right' },
    addMoneyBtn: { marginTop: 16, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
    addMoneyText: { fontWeight: '700' },
    fab: { position: 'absolute', bottom: 24, right: 24, width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', elevation: 8 },
    emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 100 },
    emptyText: { fontSize: 20, fontWeight: '700', marginTop: 16 },
    emptySub: { marginTop: 8 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    modalTitle: { fontSize: 20, fontWeight: '700' },
    label: { fontSize: 14, marginBottom: 8, fontWeight: '600' },
    input: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16, marginBottom: 20 },
    iconOption: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 1, borderColor: 'transparent' },
    saveBtn: { padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 10 },
    saveBtnText: { color: '#FFF', fontWeight: '700', fontSize: 16 }
});

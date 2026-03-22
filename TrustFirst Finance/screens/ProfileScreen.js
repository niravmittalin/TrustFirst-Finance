import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Image, Dimensions, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import {
    getUserProfile,
    saveUserProfile,
    getCategories,
    getCategoryBudgets,
    saveCategoryBudgets
} from '../utils/storage';

const { width } = Dimensions.get('window');

export default function ProfileScreen({ navigation }) {
    const [commitments, setCommitments] = useState([]);
    const [editDateId, setEditDateId] = useState(null);
    const [openDateModal, setOpenDateModal] = useState(false);

    // Category Budgets
    const [categories, setCategories] = useState([]);
    const [budgets, setBudgets] = useState({});
    const [showBudgetSection, setShowBudgetSection] = useState(false);

    const { colors, theme, toggleTheme } = useTheme();
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        income: '',
        bills: '',
        billsDate: '',
        sips: '',
        sipsDate: '',
        subscriptions: '',
        subsDate: '',
        minCash: ''
    });

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        setLoading(true);
        const profile = await getUserProfile();
        // Format numbers for display if they exist
        const format = (val) => val ? val.toLocaleString('en-IN') : '';

        setFormData({
            name: profile.name || '',
            income: format(profile.income),
            bills: format(profile.bills),
            billsDate: profile.billsDate || '',
            sips: format(profile.sips),
            sipsDate: profile.sipsDate || '',
            subscriptions: format(profile.subscriptions),
            subsDate: profile.subsDate || '',
            minCash: format(profile.minCash)
        });
        setLoading(false);
    };

    const handleChange = (key, text) => {
        // Date formatting: Just numbers, max 2 chars is simplified
        if (key.includes('Date')) {
            const raw = text.replace(/[^0-9]/g, '').slice(0, 2);
            setFormData(prev => ({ ...prev, [key]: raw }));
            return;
        }

        // Allow formatting while typing
        const raw = text.replace(/[^0-9]/g, '');
        let display = raw;

        // Don't format 'name' obviously
        if (key === 'name') {
            setFormData(prev => ({ ...prev, [key]: text }));
            return;
        }

        if (raw) {
            display = new Intl.NumberFormat('en-IN').format(parseInt(raw));
        }
        setFormData(prev => ({ ...prev, [key]: display }));
    };

    const handleSave = async () => {
        // Convert back to raw numbers for storage
        const parse = (str) => parseFloat(str.replace(/,/g, '')) || 0;

        const updates = {
            name: formData.name,
            income: parse(formData.income),
            bills: parse(formData.bills),
            billsDate: formData.billsDate,
            sips: parse(formData.sips),
            sipsDate: formData.sipsDate,
            subscriptions: parse(formData.subscriptions),
            subsDate: formData.subsDate,
            minCash: parse(formData.minCash),
            onboardingComplete: true // Ensure this stays true
        };

        await saveUserProfile(updates);
        // Save budgets
        await saveCategoryBudgets(budgets);

        Alert.alert("Success", "Profile & Budgets updated!");
        navigation.goBack();
    };

    const updateBudget = (category, amount) => {
        setBudgets(prev => ({ ...prev, [category]: amount }));
    };

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <Text style={[styles.title, { color: colors.textDark }]}>Edit Profile</Text>
                {/* Theme Toggle */}
                <TouchableOpacity onPress={toggleTheme} style={{ padding: 5 }}>
                    <Ionicons
                        name={theme === 'light' ? "moon" : "sunny"}
                        size={24}
                        color={colors.textDark}
                    />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Theme Switch Row (Alternative UI) */}
                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                    <View>
                        <Text style={[styles.label, { color: colors.textGrey }]}>App Theme</Text>
                        <Text style={[styles.input, { color: colors.textDark, fontSize: 16 }]}>{theme === 'light' ? 'Light Mode' : 'Dark Mode'}</Text>
                    </View>
                    <Switch
                        value={theme === 'dark'}
                        onValueChange={toggleTheme}
                        trackColor={{ false: '#767577', true: colors.primary }}
                        thumbColor={'#f4f3f4'}
                    />
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Your Name</Text>
                    <TextInput
                        style={[styles.input, { color: colors.textDark }]}
                        value={formData.name}
                        onChangeText={(t) => handleChange('name', t)}
                        placeholder="John Doe"
                        placeholderTextColor={colors.textGrey}
                    />
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Monthly Income (₹)</Text>
                    <TextInput
                        style={[styles.input, { color: colors.textDark }]}
                        value={formData.income}
                        onChangeText={(t) => handleChange('income', t)}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={colors.textGrey}
                    />
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.danger }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Fixed Bills (Rent, EMI, etc.)</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, flex: 1 }]}
                            value={formData.bills}
                            onChangeText={(t) => handleChange('bills', t)}
                            keyboardType="numeric"
                            placeholder="Amount"
                            placeholderTextColor={colors.textGrey}
                        />
                        <TextInput
                            style={[styles.input, { color: colors.textDark, width: 80, borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 10 }]}
                            value={formData.billsDate}
                            onChangeText={(t) => handleChange('billsDate', t)}
                            keyboardType="numeric"
                            maxLength={2}
                            placeholder="Day"
                            placeholderTextColor={colors.textGrey}
                        />
                    </View>
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.success }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>SIPs / Investments</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, flex: 1 }]}
                            value={formData.sips}
                            onChangeText={(t) => handleChange('sips', t)}
                            keyboardType="numeric"
                            placeholder="Amount"
                            placeholderTextColor={colors.textGrey}
                        />
                        <TextInput
                            style={[styles.input, { color: colors.textDark, width: 80, borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 10 }]}
                            value={formData.sipsDate}
                            onChangeText={(t) => handleChange('sipsDate', t)}
                            keyboardType="numeric"
                            maxLength={2}
                            placeholder="Day"
                            placeholderTextColor={colors.textGrey}
                        />
                    </View>
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.warning }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Subscriptions (Netflix, Gym, etc.)</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                        <TextInput
                            style={[styles.input, { color: colors.textDark, flex: 1 }]}
                            value={formData.subscriptions}
                            onChangeText={(t) => handleChange('subscriptions', t)}
                            keyboardType="numeric"
                            placeholder="Amount"
                            placeholderTextColor={colors.textGrey}
                        />
                        <TextInput
                            style={[styles.input, { color: colors.textDark, width: 80, borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 10 }]}
                            value={formData.subsDate}
                            onChangeText={(t) => handleChange('subsDate', t)}
                            keyboardType="numeric"
                            maxLength={2}
                            placeholder="Day"
                            placeholderTextColor={colors.textGrey}
                        />
                    </View>
                </View>

                <View style={[styles.inputGroup, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Minimum Safe Cash Limit</Text>
                    <Text style={[styles.subLabel, { color: colors.textGrey }]}>We'll warn you if cash drops below this.</Text>
                    <TextInput
                        style={[styles.input, { color: colors.textDark }]}
                        value={formData.minCash}
                        onChangeText={(t) => handleChange('minCash', t)}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={colors.textGrey}
                    />
                </View>

                <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
                    <Text style={[styles.saveBtnText, { color: colors.white }]}>Save Changes</Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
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
    content: {
        padding: 24,
    },
    inputGroup: {
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
        borderWidth: 1,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
    },
    subLabel: {
        fontSize: 12,
        marginBottom: 8,
        fontStyle: 'italic',
    },
    input: {
        fontSize: 18,
        fontWeight: '600',
    },
    saveBtn: {
        padding: 20,
        borderRadius: 20,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    saveBtnText: {
        fontWeight: '700',
        fontSize: 18,
    },
});

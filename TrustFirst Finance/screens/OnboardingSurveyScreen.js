import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { saveUserProfile } from '../utils/storage';

const QUESTIONS = [
    { id: 'income', label: 'Monthly Income', placeholder: 'e.g. 50000' },
    { id: 'sips', label: 'SIPs / Investments', placeholder: 'e.g. 10000' },
    { id: 'bills', label: 'Fixed Bills (Rent/EMI)', placeholder: 'e.g. 15000' },
    { id: 'subscriptions', label: 'Subscriptions (Netflix, Gym)', placeholder: 'e.g. 500' },
];

export default function OnboardingSurveyScreen({ navigation }) {
    const { colors } = useTheme();
    const [answers, setAnswers] = useState({});
    const [currentStep, setCurrentStep] = useState(0);

    // Helper for Indian Number System
    const formatToIndian = (numStr) => {
        if (!numStr) return '';
        const x = numStr.replace(/,/g, ''); // strip existing commas
        const lastThree = x.substring(x.length - 3);
        const otherNumbers = x.substring(0, x.length - 3);
        if (otherNumbers !== '') {
            return otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
        }
        return lastThree;
    };

    const updateAnswer = (text) => {
        // Remove spaces and non-numeric chars (except decimal if needed, but assuming int for now)
        const cleaned = text.replace(/[^0-9]/g, '');
        const formatted = formatToIndian(cleaned);
        setAnswers({ ...answers, [QUESTIONS[currentStep].id]: formatted });
    };

    const handleNext = async (skip = false) => {
        // Validation Logic
        if (!skip && currentStep > 0) {
            const incomeStr = (answers['income'] || '').replace(/,/g, ''); // Clean commas
            const income = parseFloat(incomeStr) || 0;

            // If they skipped income, we can't validate, so just proceed
            if (income > 0) {
                const currentId = QUESTIONS[currentStep].id;
                const currentValStr = (answers[currentId] || '').replace(/,/g, ''); // Clean commas
                const currentVal = parseFloat(currentValStr) || 0;

                // 1. Individual Check
                if (currentVal > income) {
                    Alert.alert("Improbable Amount", `This expense (₹${currentVal}) exceeds your total Income (₹${income}). Please check.`);
                    return;
                }

                // 2. Cumulative Check
                let totalExpenses = currentVal;
                ['sips', 'bills', 'subscriptions'].forEach(key => {
                    if (key !== currentId) { // don't double count current
                        const valStr = (answers[key] || '').replace(/,/g, '');
                        totalExpenses += (parseFloat(valStr) || 0);
                    }
                });

                if (totalExpenses > income) {
                    Alert.alert("Over Budget", `Total expenses (₹${totalExpenses}) cannot exceed Income (₹${income}).`);
                    return;
                }
            }
        }

        if (currentStep < QUESTIONS.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            // FINISH
            // Save logic
            await saveUserProfile(answers);
            navigation.replace('Home');
        }
    };

    const question = QUESTIONS[currentStep];

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                <View style={[styles.progressFill, { width: `${((currentStep + 1) / QUESTIONS.length) * 100}%`, backgroundColor: colors.secondary }]} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.header}>
                    <Text style={[styles.stepText, { color: colors.textGrey }]}>Question {currentStep + 1} of {QUESTIONS.length}</Text>
                    <Text style={styles.privacyBadge}>🔒 Private & Optional</Text>
                </View>

                <Text style={[styles.questionLabel, { color: colors.primary }]}>What is your {question.label}?</Text>
                <Text style={[styles.subtext, { color: colors.textGrey }]}>You can skip this if you want.</Text>

                <TextInput
                    style={[styles.input, { backgroundColor: colors.cardBg, color: colors.textDark, borderColor: colors.border }]}
                    placeholder={question.placeholder}
                    keyboardType="numeric"
                    value={answers[question.id] || ''}
                    onChangeText={updateAnswer}
                    placeholderTextColor={colors.textGrey}
                />

                <View style={styles.actions}>
                    <TouchableOpacity style={[styles.btnNext, { backgroundColor: colors.primary }]} onPress={() => handleNext(false)}>
                        <Text style={[styles.btnTextWhite, { color: colors.white }]}>{currentStep === QUESTIONS.length - 1 ? 'Finish' : 'Next'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.btnSkip} onPress={() => handleNext(true)}>
                        <Text style={[styles.btnTextLink, { color: colors.textGrey }]}>Skip this question</Text>
                        {question.id === 'income' && <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>(Some features may not be available)</Text>}
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );

}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    progressBar: {
        height: 4,
        width: '100%',
    },
    progressFill: {
        height: '100%',
    },
    content: {
        padding: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 40,
        marginTop: 20,
    },
    stepText: {
        fontWeight: '600',
    },
    privacyBadge: {
        backgroundColor: '#E8F5E9',
        color: '#388E3C', // Keep static green for verification
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        fontSize: 12,
        fontWeight: '700',
    },
    questionLabel: {
        fontSize: 28,
        fontWeight: '800',
        marginBottom: 8,
    },
    subtext: {
        fontSize: 16,
        marginBottom: 40,
    },
    input: {
        padding: 20,
        borderRadius: 16,
        fontSize: 24,
        fontWeight: '600',
        marginBottom: 40,
        borderWidth: 1,
    },
    actions: {
        gap: 16,
    },
    btnNext: {
        paddingVertical: 18,
        borderRadius: 50,
        alignItems: 'center',
    },
    btnSkip: {
        paddingVertical: 18,
        alignItems: 'center',
    },
    btnTextWhite: {
        fontSize: 18,
        fontWeight: '600',
    },
    btnTextLink: {
        fontSize: 16,
        fontWeight: '600',
    },
});

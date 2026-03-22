import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen({ navigation }) {
    const { colors } = useTheme();
    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={[styles.logo, { color: colors.primary }]}>TrustFirst Finance</Text>
                    <Text style={[styles.tagline, { color: colors.textGrey }]}>Money management, reimagined.</Text>
                </View>

                <View style={[styles.card, { backgroundColor: colors.cardBg }]}>
                    <Text style={[styles.cardTitle, { color: colors.textDark }]}>Your Data is Yours.</Text>
                    <Text style={[styles.cardText, { color: colors.textDark }]}>
                        We believe in clarity, not surveillance.
                        {"\n\n"}
                        • No bank logins required{"\n"}
                        • No tracking without permission{"\n"}
                        • You are in full control
                    </Text>
                </View>

                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={[styles.buttonPrimary, { backgroundColor: colors.primary }]}
                        onPress={() => navigation.navigate('OnboardingSurvey')}
                    >
                        <Text style={[styles.buttonText, { color: colors.white }]}>Get Started</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        padding: 24,
        justifyContent: 'space-between',
    },
    header: {
        marginTop: 60,
    },
    logo: {
        fontSize: 32,
        fontWeight: '800',
        marginBottom: 8,
    },
    tagline: {
        fontSize: 18,
    },
    card: {
        padding: 30,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    cardTitle: {
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 16,
    },
    cardText: {
        fontSize: 16,
        lineHeight: 24,
    },
    buttonContainer: {
        marginBottom: 20,
    },
    buttonPrimary: {
        paddingVertical: 18,
        borderRadius: 50,
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 18,
        fontWeight: '600',
    },
});

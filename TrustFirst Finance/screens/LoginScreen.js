import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { verifyUser, setCurrentUser, getUserProfile } from '../utils/storage';

export default function LoginScreen({ navigation }) {
    const { colors } = useTheme();
    const [method, setMethod] = useState('mobile');
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = async () => {
        if (!identifier || !password) {
            Alert.alert("Error", "Please fill in all fields");
            return;
        }

        try {
            const isValid = await verifyUser(identifier, password);

            if (isValid) {
                // Set Active Session
                await setCurrentUser(identifier);

                // Check if THIS user has onboarded (by checking if they have a profile)
                const profile = await getUserProfile();

                // If profile has income, they likely onboarded.
                if (profile && profile.income) {
                    navigation.replace('Home');
                } else {
                    navigation.replace('Welcome');
                }
            } else {
                Alert.alert("Failed", "Invalid credentials");
            }
        } catch (e) {
            Alert.alert("Error", "Login system error");
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                <View>
                    <Text style={[styles.title, { color: colors.primary }]}>Welcome Back</Text>
                    <Text style={[styles.subtitle, { color: colors.textGrey }]}>Secure your TrustFirst Finance journey.</Text>
                </View>

                {/* Toggle */}
                <View style={[styles.toggleContainer, { backgroundColor: colors.border }]}>
                    <TouchableOpacity
                        style={[styles.toggleBtn, method === 'mobile' && { backgroundColor: colors.cardBg }]}
                        onPress={() => setMethod('mobile')}
                    >
                        <Text style={[styles.toggleText, { color: colors.textGrey }, method === 'mobile' && { color: colors.primary, fontWeight: '700' }]}>Mobile</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toggleBtn, method === 'email' && { backgroundColor: colors.cardBg }]}
                        onPress={() => setMethod('email')}
                    >
                        <Text style={[styles.toggleText, { color: colors.textGrey }, method === 'email' && { color: colors.primary, fontWeight: '700' }]}>Email</Text>
                    </TouchableOpacity>
                </View>

                {/* Inputs */}
                <View style={styles.form}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>
                        {method === 'mobile' ? 'Mobile Number' : 'Email Address'}
                    </Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: colors.cardBg, color: colors.textDark, borderColor: colors.border }]}
                        placeholder={method === 'mobile' ? '98765 43210' : 'name@example.com'}
                        keyboardType={method === 'mobile' ? 'phone-pad' : 'email-address'}
                        value={identifier}
                        onChangeText={text => setIdentifier(text.replace(/\s/g, ''))}
                        placeholderTextColor={colors.textGrey}
                    />

                    <Text style={[styles.label, { color: colors.textGrey }]}>Password</Text>
                    <TextInput
                        style={[styles.input, { backgroundColor: colors.cardBg, color: colors.textDark, borderColor: colors.border }]}
                        placeholder="••••••••"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                        placeholderTextColor={colors.textGrey}
                    />


                </View>

                <TouchableOpacity style={[styles.loginBtn, { backgroundColor: colors.primary }]} onPress={handleLogin}>
                    <Text style={[styles.loginBtnText, { color: colors.white }]}>Secure Login</Text>
                </TouchableOpacity>

                <View style={styles.footer}>
                    <Text style={[styles.footerText, { color: colors.textGrey }]}>Don't have an account? </Text>
                    <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                        <Text style={[styles.signupText, { color: colors.secondary }]}>Sign Up</Text>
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
        justifyContent: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        marginBottom: 40,
    },
    toggleContainer: {
        flexDirection: 'row',
        borderRadius: 12,
        padding: 4,
        marginBottom: 30,
    },
    toggleBtn: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 10,
    },
    toggleText: {
        fontWeight: '600',
    },
    form: {
        marginBottom: 30,
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
        fontWeight: '600',
    },
    input: {
        padding: 16,
        borderRadius: 12,
        fontSize: 16,
        marginBottom: 20,
        borderWidth: 1,
    },
    loginBtn: {
        paddingVertical: 18,
        borderRadius: 50,
        alignItems: 'center',
        marginBottom: 30,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    loginBtnText: {
        fontSize: 18,
        fontWeight: '700',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
    },
    footerText: {
        fontSize: 16,
    },
    signupText: {
        fontWeight: '700',
        fontSize: 16,
    },
});

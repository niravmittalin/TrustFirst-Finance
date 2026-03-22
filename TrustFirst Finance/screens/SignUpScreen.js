import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { registerUser, setCurrentUser, saveUserProfile } from '../utils/storage';

export default function SignUpScreen({ navigation }) {
    const { colors } = useTheme();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');

    const handleSignUp = async () => {
        if (!identifier || !password || !name) {
            Alert.alert("Error", "Please fill in all fields");
            return;
        }

        if (password.length < 4) {
            Alert.alert("Error", "Password must be at least 4 chars");
            return;
        }

        try {
            // Check & Register
            await registerUser(identifier, password);

            // Set Active Session
            await setCurrentUser(identifier);

            // Save Name to Profile
            await saveUserProfile({ name: name.trim() });

            // Proceed to Welcome
            Alert.alert("Success", "Account created!");
            navigation.replace('Welcome');
        } catch (e) {
            Alert.alert("Error", e.message || "User likely exists.");
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={styles.content}>
                <Text style={[styles.title, { color: colors.primary }]}>Create Account</Text>
                <Text style={[styles.subtitle, { color: colors.textGrey }]}>Your data stays on this device.</Text>

                <View style={[styles.form, { backgroundColor: colors.cardBg }]}>
                    <Text style={[styles.label, { color: colors.textGrey }]}>Full Name</Text>
                    <TextInput
                        style={[styles.input, { borderBottomColor: colors.border, color: colors.textDark }]}
                        placeholder="e.g. John Doe"
                        value={name}
                        onChangeText={setName}
                        placeholderTextColor={colors.textGrey}
                    />

                    <Text style={[styles.label, { color: colors.textGrey }]}>Email or Mobile</Text>
                    <TextInput
                        style={[styles.input, { borderBottomColor: colors.border, color: colors.textDark }]}
                        placeholder="e.g. user@email.com"
                        value={identifier}
                        onChangeText={text => setIdentifier(text.replace(/\s/g, ''))}
                        placeholderTextColor={colors.textGrey}
                    />

                    <Text style={[styles.label, { color: colors.textGrey }]}>Set Password</Text>
                    <TextInput
                        style={[styles.input, { borderBottomColor: colors.border, color: colors.textDark }]}
                        placeholder="••••••••"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                        placeholderTextColor={colors.textGrey}
                    />

                    <TouchableOpacity style={[styles.signupBtn, { backgroundColor: colors.secondary }]} onPress={handleSignUp}>
                        <Text style={[styles.btnText, { color: colors.white }]}>Start Journey</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                    <Text style={[styles.loginLink, { color: colors.primary }]}>Already have an account? Log In</Text>
                </TouchableOpacity>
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
        fontSize: 28,
        fontWeight: '800',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        marginBottom: 30,
    },
    form: {
        padding: 24,
        borderRadius: 20,
        marginBottom: 20,
    },
    label: {
        fontWeight: '600',
        marginBottom: 8,
    },
    input: {
        borderBottomWidth: 1,
        paddingVertical: 12,
        fontSize: 16,
        marginBottom: 24,
    },
    signupBtn: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    btnText: {
        fontWeight: '700',
        fontSize: 16,
    },
    loginLink: {
        alignSelf: 'center',
        fontWeight: '700',
        marginTop: 20,
    },
});

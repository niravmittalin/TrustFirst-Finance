import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getWalletBalance, getTransactions, calculateSpendingPace } from '../utils/storage';

// Fallback URL if .env import fails (common in Expo snack/simple setups)
const SERVER_URL = 'http://10.200.94.147:3000'; // Matched with ConfidenceMeterScreen

export default function AIChatScreen({ navigation }) {
    const { colors } = useTheme();
    const [messages, setMessages] = useState([
        { id: '1', text: "Hi! I'm TrustFirst AI. Ask me anything about your spending or budget! 💰", sender: 'ai' }
    ]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const flatListRef = useRef(null);

    const scrollToBottom = () => {
        if (flatListRef.current) {
            flatListRef.current.scrollToEnd({ animated: true });
        }
    };

    const handleSend = async () => {
        if (!inputText.trim()) return;

        const userMsg = { id: Date.now().toString(), text: inputText, sender: 'user' };
        setMessages(prev => [...prev, userMsg]);
        setInputText('');
        setLoading(true);

        try {
            // 1. Gather Context
            const balance = await getWalletBalance();
            const allTxs = await getTransactions();
            const recentTxs = allTxs.slice(0, 5); // Send last 5
            const pace = await calculateSpendingPace();

            const context = {
                balance,
                recentTxs,
                pace
            };

            // 2. Call API
            const response = await fetch(`${SERVER_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMsg.text,
                    context: context
                })
            });

            const data = await response.json();

            if (data.reply) {
                const aiMsg = { id: (Date.now() + 1).toString(), text: data.reply, sender: 'ai' };
                setMessages(prev => [...prev, aiMsg]);
            } else {
                setMessages(prev => [...prev, { id: 'err', text: "I'm having trouble thinking right now. Try again?", sender: 'ai' }]);
            }

        } catch (error) {
            console.error(error);
            setMessages(prev => [...prev, { id: 'err', text: "Connection error. Is the backend running?", sender: 'ai' }]);
        } finally {
            setLoading(false);
            setTimeout(scrollToBottom, 100);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={colors.textDark} />
                </TouchableOpacity>
                <View>
                    <Text style={[styles.title, { color: colors.textDark }]}>TrustFirst Assistant</Text>
                    <Text style={{ fontSize: 12, color: colors.success }}>● Online</Text>
                </View>
            </View>

            {/* Chat List */}
            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                onContentSizeChange={scrollToBottom}
                renderItem={({ item }) => (
                    <View style={[
                        styles.msgBubble,
                        item.sender === 'user'
                            ? { alignSelf: 'flex-end', backgroundColor: colors.primary }
                            : { alignSelf: 'flex-start', backgroundColor: colors.cardBg, borderWidth: 1, borderColor: colors.border }
                    ]}>
                        <Text style={[
                            styles.msgText,
                            { color: item.sender === 'user' ? colors.white : colors.textDark }
                        ]}>{item.text}</Text>
                    </View>
                )}
            />

            {/* Loading Indicator */}
            {loading && (
                <View style={{ padding: 10, marginLeft: 20 }}>
                    <Text style={{ color: colors.textGrey, fontStyle: 'italic' }}>Thinking...</Text>
                </View>
            )}

            {/* Input Area */}
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={10}>
                <View style={[styles.inputContainer, { backgroundColor: colors.cardBg, borderTopColor: colors.border }]}>
                    <TextInput
                        style={[styles.input, { color: colors.textDark, backgroundColor: colors.background }]}
                        placeholder="Ask about your finances..."
                        placeholderTextColor={colors.textGrey}
                        value={inputText}
                        onChangeText={setInputText}
                        onSubmitEditing={handleSend}
                    />
                    <TouchableOpacity
                        style={[styles.sendBtn, { backgroundColor: colors.primary, opacity: inputText.trim() ? 1 : 0.5 }]}
                        onPress={handleSend}
                        disabled={!inputText.trim()}
                    >
                        <Ionicons name="send" size={20} color={colors.white} />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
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
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.05)',
    },
    backBtn: {
        marginRight: 16,
        padding: 4,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
    },
    listContent: {
        padding: 16,
        paddingBottom: 20,
    },
    msgBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 12,
    },
    msgText: {
        fontSize: 16,
        lineHeight: 22,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 12,
        alignItems: 'center',
        borderTopWidth: 1,
    },
    input: {
        flex: 1,
        height: 48,
        borderRadius: 24,
        paddingHorizontal: 16,
        fontSize: 16,
        marginRight: 12,
    },
    sendBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    }
});

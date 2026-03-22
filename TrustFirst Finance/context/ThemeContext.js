import React, { createContext, useState, useEffect, useContext } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { COLORS, DARK_COLORS } from '../constants/colors';
import { getThemePreference, saveThemePreference } from '../utils/storage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState('light');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        const stored = await getThemePreference();
        if (stored) {
            setTheme(stored);
        } else {
            // Default to light for now, or detect system schem if needed
            setTheme('light');
        }
        setLoading(false);
    };

    const toggleTheme = async () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        await saveThemePreference(newTheme);
    };

    const colors = theme === 'light' ? COLORS : DARK_COLORS;

    if (loading) {
        return null; // Or a splash screen
    }

    return (
        <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);

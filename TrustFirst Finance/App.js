import 'react-native-get-random-values';
import { TextEncoder, TextDecoder } from 'text-encoding';

if (!global.TextEncoder) {
  global.TextEncoder = TextEncoder;
}
if (!global.TextDecoder) {
  global.TextDecoder = TextDecoder;
}

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider } from './context/ThemeContext';

// Screens
import WelcomeScreen from './screens/WelcomeScreen';
import OnboardingSurveyScreen from './screens/OnboardingSurveyScreen';
import HomeScreen from './screens/HomeScreen';
import ConfidenceMeterScreen from './screens/ConfidenceMeterScreen';
import UPISimulatorScreen from './screens/UPISimulatorScreen';
import CommitmentsScreen from './screens/CommitmentsScreen';
import ManualExpenseScreen from './screens/ManualExpenseScreen';
import ProfileScreen from './screens/ProfileScreen';

import LoginScreen from './screens/LoginScreen';
import WalletEditScreen from './screens/WalletEditScreen';

import SignUpScreen from './screens/SignUpScreen';
import HistoryScreen from './screens/HistoryScreen';
import StatisticsScreen from './screens/StatisticsScreen';
import AIChatScreen from './screens/AIChatScreen';
import SplitBillScreen from './screens/SplitBillScreen';
import SavingsGoalsScreen from './screens/SavingsGoalsScreen';
import FinancialStrategistScreen from './screens/FinancialStrategistScreen';
import CategoryBudgetScreen from './screens/CategoryBudgetScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <ThemeProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="OnboardingSurvey" component={OnboardingSurveyScreen} />
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="ConfidenceMeter" component={ConfidenceMeterScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="UPISimulator" component={UPISimulatorScreen} />
          <Stack.Screen name="Commitments" component={CommitmentsScreen} />
          <Stack.Screen name="ManualExpense" component={ManualExpenseScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="WalletEdit" component={WalletEditScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="History" component={HistoryScreen} />
          <Stack.Screen name="Statistics" component={StatisticsScreen} />
          <Stack.Screen name="AIChat" component={AIChatScreen} />
          <Stack.Screen name="SplitBill" component={SplitBillScreen} />
          <Stack.Screen name="SavingsGoals" component={SavingsGoalsScreen} />
          <Stack.Screen name="FinancialStrategist" component={FinancialStrategistScreen} />
          <Stack.Screen name="CategoryBudget" component={CategoryBudgetScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </ThemeProvider>
  );
}

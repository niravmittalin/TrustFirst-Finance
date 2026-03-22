// Utility to parse Bank SMS strings
// In a real app, this would process the result of `react-native-get-sms-android`

export const parseBankSMS = (messageBody) => {
    // Common patterns for Indian Banks (HDFC, SBI, ICICI)
    // Example: "Rs 500.00 debited from a/c **1234 to STARBUCKS on 24-01-26..."

    const result = {
        amount: null,
        merchant: null,
        isDebit: false
    };

    // 1. Detect Amount (Matches "Rs 500", "INR 500", "Rs. 500")
    // Regex looks for Rs/INR followed by digits
    const amountMatch = messageBody.match(/(?:Rs\.?|INR)\s*([\d,]+(?:\.\d{2})?)/i);
    if (amountMatch) {
        result.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
    }

    // 2. Detect Debit/Credit
    if (messageBody.toLowerCase().includes('debit') || messageBody.toLowerCase().includes('spent')) {
        result.isDebit = true;
    }

    // 3. Detect Merchant (Simple Heuristic: 'to' or 'at' followed by words)
    // This is tricky in regex, usually banks say "paid to MERCHANT"
    const merchantMatch = messageBody.match(/(?:to|at)\s+([A-Z0-9\s]+?)(?:\s+on|\s+ref|\.$)/i);
    if (merchantMatch) {
        result.merchant = merchantMatch[1].trim();
    } else {
        result.merchant = "Unknown Merchant";
    }

    return result;
};

// MOCK SMS for Demo (Since Expo Go can't read real inbox)
export const MOCK_SMS = [
    "HDFC Bank: Rs 1,450.00 debited from a/c **4567 to STARBUCKS COFFEE on 24-01-26. UPI Ref: 12345678.",
    "SBI: Rs 350.00 spent on ZOMATO LIMITED via Debit Card ending 9999.",
    "ICICI Bank: Acct XX123 debited with INR 2,000.00 on 24-Jan. Info: SHELL PETROL PUMP."
];

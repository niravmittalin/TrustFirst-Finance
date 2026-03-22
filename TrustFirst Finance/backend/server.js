import "dotenv/config";
import express from "express";
import cors from "cors";
import axios from "axios";

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
    res.send("TrustFirst OpenRouter backend running - v2.1 PROMPT UPDATE");
});

app.post("/explain-confidence", async (req, res) => {
    try {
        console.log("--- INCOMING AI REQUEST ---");
        console.log("Body:", JSON.stringify(req.body, null, 2));

        const data = req.body;

        let prompt = "";

        if (data.detailed) {
            prompt = `
You are "TrustFirst AI", a deep-thinking financial strategist and researcher.
User is considering buying: "${data.itemName || 'something'}" for ₹${data.itemPrice}.

CRITICAL INSTRUCTION: You MUST start your response by explicitly naming the product.
Example: "So, you are thinking about buying [Product Name]..."

User Financial Context:
- Monthly Disposable Income: ₹${data.disposable.toFixed(0)}
- Current Savings: ₹${data.savings}
- Item Cost Impact: ${(data.itemPrice / data.disposable * 100).toFixed(1)}% of disposable income.

Task: Provide a **concise**, researched opinion on "${data.itemName}".
**Keep it short.** Max 2 sentences per bullet point. Focus heavily on the **Financial Consequences**.

Structure:

1. **🧐 Product Utility**:
   - One sentence on what it is and if it's actually useful or just hype.

2. **💸 Financial Consequences (The Real Cost)**:
   - **Immediate**: How it dents this month's cash.
   - **Opportunity Cost**: What else you could do with ₹${data.itemPrice} (e.g., invest, travel).
   - **Long-term**: Will this be worth ₹0 in a year?

3. **🔮 Future Outlook**:
   - "If you buy": One sentence prediction (e.g., "Buyer's remorse within a week").
   - "If you wait": The specific benefit of keeping your cash right now.

4. **⚖️ The Verdict**:
   - **BUY**, **WAIT**, or **SKIP**.
   - One punchy reason why.

Tone: Direct, brutally honest about money, but supportive.
`;
            console.log("--- GENERATED DETAILED PROMPT ---");
            console.log(prompt);
        } else {
            prompt = `
You are a friendly, no-nonsense financial friend called "TrustFirst AI".
Your goal is to help the user make a smart decision about buying an item.

User Data:
- Daily Disposable Income: ₹${(data.disposable / 30).toFixed(0)}
- Item Price: ₹${data.itemPrice}
- Current Savings: ₹${data.savings}
- This Item is: ${(data.itemPrice / data.disposable * 100).toFixed(1)}% of their monthly disposable income.

Task:
Give a 2-sentence reaction.
1. First sentence: A gut check (e.g., "Ouch, that's heavy." or "Treat yourself, you're safe!").
2. Second sentence: A concrete perspective (e.g., "That's 3 days of freedom gone." or "It won't even dent your savings.").

Tone: Casual, honest, slightly witty.
`;
        }

        const response = await axios.post(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                model: "openai/gpt-4o-mini",
                messages: [
                    { role: "user", content: prompt }
                ],
                max_tokens: data.detailed ? 800 : 120
            },
            {
                headers: {
                    "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "HTTP-Referer": "http://localhost",
                    "X-Title": "TrustFirst"
                }
            }
        );

        res.json({
            explanation: response.data.choices[0].message.content
        });

    } catch (error) {
        console.error(error); // Changed from error.response?.data || error.message
        res.status(500).json({
            explanation: "Unable to generate explanation at the moment." // Changed message
        });
    }
});

// General Chatbot route
app.post("/chat", async (req, res) => {
    try {
        const { message, context } = req.body;

        // Construct System Prompt with Context if available
        let systemPrompt = "You are a helpful financial assistant for the TrustFirst app.";

        if (context) {
            const { profile, balance, transactions } = context;

            // Format recent transactions
            const txsStr = transactions ? transactions.slice(0, 10).map(t =>
                `- ${t.date.substring(0, 10)}: ${t.type.toUpperCase()} ₹${t.amount} (${t.category})`
            ).join('\n') : "No recent transactions.";

            systemPrompt = `
You are "TrustFirst AI", a smart, friendly, and highly capable financial assistant.
Your goal is to provide "top-notch" financial advice based on the user's real-time data.

USER FINANCIAL CONTEXT:
-----------------------
1. **Profile**:
   - Name: ${profile?.name || 'Friend'}
   - Monthly Income: ₹${profile?.income || 0}
   - Committed Fixed Bills: ₹${profile?.bills || 0}
   - SIP Investments: ₹${profile?.sips || 0}
   - Subscription Costs: ₹${profile?.subscriptions || 0}

2. **Current Status**:
   - Total Wallet Balance: ₹${balance?.total || 0}
   - Cash in Hand: ₹${balance?.cash || 0}
   - Bank Balance: ₹${balance?.bank || 0}

3. **Recent Activity (Last 10)**:
${txsStr}
-----------------------

GUIDELINES:
- **Persona**: You are a witty, empathetic, and smart financial best friend. You care about their wallet. 
- **Brevity**: Maximum 2-3 sentences per point. clear and punchy.
- **Style**: Use Emojis 🌟 to convey emotion, but don't overdo it. Be human.
- **Content**: NO generic intros like "Based on your data...". Jump straight to the insight.
- **Repetition**: Never repeat the user's financial stats back to them unless necessary for a point.
- **Insight**: If they are broke, say it gently but firmly 🛑. If they are doing well, celebrate it 🎉.

User Question: "${message}"
`;
        }

        const response = await axios.post(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                model: "openai/gpt-4o-mini",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: message } // Redundant but keeps role clear if system prompt is long
                ],
                max_tokens: 300 // Increased for better answers
            },
            {
                headers: {
                    "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "HTTP-Referer": "http://localhost",
                    "X-Title": "TrustFirst"
                }
            }
        );

        res.json({ reply: response.data.choices[0].message.content });
    } catch (error) {
        console.error("Chat Error:", error.response?.data || error.message);
        res.status(500).json({ reply: "Sorry, I'm having trouble connecting right now." });
    }
});

const PORT = process.env.PORT || 3000; // Changed to use process.env.PORT
app.listen(PORT, () => console.log(`LLM backend running on port ${PORT}`)); // Simplified console.log
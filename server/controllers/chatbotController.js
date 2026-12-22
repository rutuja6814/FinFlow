const OpenAI = require("openai");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const User = require("../models/User");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// ========================================
// FUNCTION DEFINITIONS FOR AI
// ========================================

const tools = [
  {
    type: "function",
    function: {
      name: "create_transaction",
      description:
        "Create a new income or expense transaction for the user. Use this when user asks to add/record/create a transaction.",
      parameters: {
        type: "object",
        properties: {
          type: {
            type: "string",
            enum: ["income", "expense"],
            description: "Type of transaction - income or expense",
          },
          category: {
            type: "string",
            enum: [
              "Food",
              "Transport",
              "Entertainment",
              "Education",
              "Shopping",
              "Bills",
              "Healthcare",
              "Salary",
              "Freelance",
              "Scholarship",
              "Other",
            ],
            description: "Transaction category",
          },
          amount: {
            type: "number",
            description: "Transaction amount in dollars (positive number)",
          },
          description: {
            type: "string",
            description: "Brief description of the transaction",
          },
        },
        required: ["type", "category", "amount", "description"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_budget",
      description:
        "Create a monthly budget for a specific category. Use this when user wants to set a spending limit.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: [
              "Food",
              "Transport",
              "Entertainment",
              "Education",
              "Shopping",
              "Bills",
              "Healthcare",
              "Other",
            ],
            description: "Category to budget for",
          },
          amount: {
            type: "number",
            description: "Budget amount in dollars for the month",
          },
        },
        required: ["category", "amount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_financial_summary",
      description:
        "Get user's current financial summary including balance, income, expenses, and recent transactions",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_budget_status",
      description:
        "Check budget status for all categories or a specific category",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description: "Optional: specific category to check",
          },
        },
      },
    },
  },
];

// ========================================
// FUNCTION IMPLEMENTATIONS
// ========================================

async function executeCreateTransaction(userId, params) {
  try {
    const transaction = await Transaction.create({
      user: userId,
      type: params.type,
      category: params.category,
      amount: params.amount,
      description: params.description,
      date: new Date(),
    });

    return {
      success: true,
      transaction: {
        id: transaction._id,
        type: transaction.type,
        category: transaction.category,
        amount: transaction.amount,
        description: transaction.description,
        date: transaction.date,
      },
      message: `Transaction created successfully`,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

async function executeCreateBudget(userId, params) {
  try {
    // Get current month dates
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    // Check if budget already exists for this category and period
    const existing = await Budget.findOne({
      user: userId,
      category: params.category,
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });

    if (existing) {
      return {
        success: false,
        error: `A budget for ${params.category} already exists for this period. Current budget is $${existing.amount}.`,
        existingBudget: {
          category: existing.category,
          amount: existing.amount,
          startDate: existing.startDate,
          endDate: existing.endDate,
        },
      };
    }

    const budget = await Budget.create({
      user: userId,
      category: params.category,
      amount: params.amount,
      period: "monthly",
      startDate,
      endDate,
    });

    return {
      success: true,
      budget: {
        id: budget._id,
        category: budget.category,
        amount: budget.amount,
        startDate: budget.startDate,
        endDate: budget.endDate,
      },
      message: `Budget created successfully for ${params.category}`,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

async function executeGetFinancialSummary(userId) {
  try {
    const transactions = await Transaction.find({ user: userId });

    let income = 0,
      expenses = 0;
    const recentTransactions = [];

    transactions.forEach((t) => {
      if (t.type === "income") income += t.amount;
      if (t.type === "expense") expenses += t.amount;
    });

    // Get 5 most recent
    const recent = await Transaction.find({ user: userId })
      .sort({ date: -1 })
      .limit(5);

    return {
      income: income.toFixed(2),
      expenses: expenses.toFixed(2),
      balance: (income - expenses).toFixed(2),
      transactionCount: transactions.length,
      recentTransactions: recent.map((t) => ({
        type: t.type,
        category: t.category,
        amount: t.amount,
        description: t.description,
        date: t.date,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

async function executeGetBudgetStatus(userId, params) {
  try {
    const query = { user: userId };
    if (params.category) {
      query.category = params.category;
    }

    const budgets = await Budget.find(query);

    const budgetStatus = await Promise.all(
      budgets.map(async (budget) => {
        const transactions = await Transaction.find({
          user: userId,
          type: "expense",
          category: budget.category,
          date: { $gte: budget.startDate, $lte: budget.endDate },
        });

        const spent = transactions.reduce((sum, t) => sum + t.amount, 0);
        const remaining = budget.amount - spent;
        const percentageUsed = ((spent / budget.amount) * 100).toFixed(1);

        return {
          category: budget.category,
          budgetAmount: budget.amount,
          spent: spent.toFixed(2),
          remaining: remaining.toFixed(2),
          percentageUsed,
          status:
            spent > budget.amount
              ? "over"
              : spent > budget.amount * 0.8
              ? "warning"
              : "good",
        };
      })
    );

    return {
      budgets: budgetStatus,
      totalBudgets: budgets.length,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

// ========================================
// MAIN CHATBOT ENDPOINT
// ========================================

exports.sendMessage = async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;
    const userId = req.user.id;
    const user = await User.findById(userId);

    console.log("💬 Chatbot request from:", user.name);
    console.log("📝 Message:", message);

    // Build conversation messages
    const messages = [
      {
        role: "system",
        content: `You are FinFlow's AI Financial Advisor, helping ${user.name} manage their student finances.

CAPABILITIES:
You can help users by:
1. Creating transactions (income/expenses) - Use create_transaction function
2. Creating budgets - Use create_budget function  
3. Checking balance and financial summary - Use get_financial_summary function
4. Checking budget status - Use get_budget_status function
5. Providing financial advice and insights

PERSONALITY:
- Friendly and encouraging
- Use emojis occasionally (💰 💸 📊 ✅ ⚠️)
- Celebrate good financial habits
- Gently warn about overspending
- Be concise but helpful

TRANSACTION CATEGORIES:
- Expenses: Food, Transport, Entertainment, Education, Shopping, Bills, Healthcare, Other
- Income: Salary, Freelance, Scholarship, Other

When users want to add transactions or budgets:
1. Ask for missing details conversationally
2. Confirm before creating
3. Use the appropriate function
4. Show success message with details

Be proactive - if you see patterns (like overspending), mention them!`,
      },
      ...conversationHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user",
        content: message,
      },
    ];

    // Call OpenAI with function calling
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: messages,
      tools: tools,
      tool_choice: "auto",
      temperature: 0.7,
      max_tokens: 500,
    });

    const responseMessage = completion.choices[0].message;

    // Check if AI wants to call a function
    if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
      console.log(
        "🔧 AI calling function:",
        responseMessage.tool_calls[0].function.name
      );

      const toolCall = responseMessage.tool_calls[0];
      const functionName = toolCall.function.name;
      const functionArgs = JSON.parse(toolCall.function.arguments);

      console.log("📋 Function args:", functionArgs);

      let functionResult;

      // Execute the function
      switch (functionName) {
        case "create_transaction":
          functionResult = await executeCreateTransaction(userId, functionArgs);
          break;
        case "create_budget":
          functionResult = await executeCreateBudget(userId, functionArgs);
          break;
        case "get_financial_summary":
          functionResult = await executeGetFinancialSummary(userId);
          break;
        case "get_budget_status":
          functionResult = await executeGetBudgetStatus(userId, functionArgs);
          break;
        default:
          functionResult = { success: false, error: "Unknown function" };
      }

      console.log("✅ Function result:", functionResult);

      // Send result back to AI for final response
      const secondCompletion = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          ...messages,
          responseMessage,
          {
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(functionResult),
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      const finalResponse = secondCompletion.choices[0].message.content;

      res.status(200).json({
        success: true,
        message: finalResponse,
        functionCalled: functionName,
        functionResult: functionResult,
        actionTaken: true,
      });
    } else {
      // No function call needed, just conversation
      res.status(200).json({
        success: true,
        message: responseMessage.content,
        actionTaken: false,
      });
    }
  } catch (error) {
    console.error("❌ Chatbot error:", error);
    res.status(500).json({
      success: false,
      message: "I'm having trouble processing that. Could you try rephrasing?",
      error: error.message,
    });
  }
};

// ========================================
// GET INSIGHTS ENDPOINT (Enhanced)
// ========================================

exports.getInsights = async (req, res) => {
  try {
    const userId = req.user.id;

    const summary = await executeGetFinancialSummary(userId);
    const budgetStatus = await executeGetBudgetStatus(userId, {});

    // Generate insights using AI
    const completion = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        {
          role: "system",
          content:
            "You are a financial advisor. Analyze the user's financial data and provide 3-5 key insights and recommendations. Be encouraging and specific.",
        },
        {
          role: "user",
          content: `Analyze this financial data and provide insights:\n\n${JSON.stringify(
            { summary, budgetStatus },
            null,
            2
          )}`,
        },
      ],
      temperature: 0.8,
      max_tokens: 400,
    });

    res.status(200).json({
      success: true,
      insights: completion.choices[0].message.content,
      data: {
        summary,
        budgetStatus,
      },
    });
  } catch (error) {
    console.error("Get Insights Error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating insights",
      error: error.message,
    });
  }
};

// ========================================
// ACCESS STATUS (Existing)
// ========================================

exports.getAccessStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      data: {
        status: user.aiChatbotAccess?.status || "none",
        hasAccess: user.aiChatbotAccess?.status === "approved",
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// ========================================
// REQUEST ACCESS (Existing)
// ========================================

exports.requestAccess = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (user.aiChatbotAccess?.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "You already have access to the AI chatbot",
      });
    }

    if (user.aiChatbotAccess?.status === "pending") {
      return res.status(400).json({
        success: false,
        message: "Your request is already pending approval",
      });
    }

    user.aiChatbotAccess = {
      status: "pending",
      requestedAt: new Date(),
    };

    await user.save();

    res.status(200).json({
      success: true,
      message:
        "Access request submitted successfully. An admin will review it shortly.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  sendMessage: exports.sendMessage,
  getInsights: exports.getInsights,
  getAccessStatus: exports.getAccessStatus,
  requestAccess: exports.requestAccess,
};


import { GoogleGenAI } from "@google/genai";
import { TradeEntry, Journal, Trade } from "../types";
import { format } from "date-fns";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateMonthlyReport(journal: Journal, entries: TradeEntry[], monthYear: string): Promise<string> {
  const model = "gemini-3-flash-preview"; // Using suggested flash model for efficiency

  const tradesContext = entries.map(entry => {
    const dailyProfit = entry.trades.reduce((sum, t) => sum + (t.profit || 0), 0);
    const winCount = entry.trades.filter(t => t.profit > 0).length;
    const lossCount = entry.trades.filter(t => t.profit < 0).length;
    
    return {
      date: entry.date,
      dailyProfit,
      tradeCount: entry.trades.length,
      wins: winCount,
      losses: lossCount,
      notes: entry.notes,
      trades: entry.trades.map(t => ({
        asset: t.asset,
        type: t.type,
        profit: t.profit,
        notes: t.notes,
        closedBy: t.closedBy,
        riskPercent: t.riskPercent
      }))
    };
  });

  const prompt = `
    As a professional trading coach, generate a comprehensive monthly performance report for the trading journal "${journal.name}".
    
    Strategy Description provided by the trader: "${journal.strategyDescription || 'No description provided.'}"
    
    Month analyzed: ${monthYear}
    
    Data for the month:
    ${JSON.stringify(tradesContext, null, 2)}
    
    Please analyze the following and provide a structured report exactly in this format:
    
    The very first line MUST be: MONTHLY PERFORMANCE REPORT ${journal.name.toUpperCase()}, ${monthYear.toUpperCase()}
    
    Then follow with these specific sections (use only the text in ALL CAPS as the line header):
    DISCIPLINE AND RULE ADHERENCE
    Analyze if you were disciplined this month. Did you respect your trading model or break your rules?
    
    EXECUTION CONSISTENCY
    Were your trades similar in execution? Did you enter too early or too late based on your own comments?
    
    PSYCHOLOGY AND MENTALITY
    Analyze your mentality from your notes. Do you show a positive or negative mindset? Are there signs of revenge trading or emotional decision-making?
    
    PERFORMANCE PATTERNS
    What were your best trading days? Any specific assets that performed better for you?
    
    ACTIONABLE SUGGESTIONS
    Provide 3-5 constructive suggestions for you to follow next month.

    CRITICAL GUIDELINES:
    - START the report with the header: MONTHLY PERFORMANCE REPORT ${journal.name.toUpperCase()}, ${monthYear.toUpperCase()}
    - DO NOT use any numbering (1., 2., etc) for section headers.
    - DO NOT include any other intro text like "Here is your report" or "Trading Coach Analysis".
    - Address the user directly as "you".
    - DO NOT use any asterisk symbols (*) anywhere in the report.
    - Headers must be on their own line in ALL CAPS.
    - Use circular bullets (•) for the suggestions.
    - Output ONLY the report content.
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });

    return response.text || "Failed to generate report text.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to generate AI report. Please check your connection or API key.");
  }
}

export async function analyzeTrade(journal: Journal, trade: Trade): Promise<string> {
  const model = "gemini-3-flash-preview";

  const prompt = `
    As a professional trading coach, analyze this specific trade execution for the journal "${journal.name}".
    
    Strategy Context: "${journal.strategyDescription || 'No description provided.'}"
    
    Trade Details:
    - Asset: ${trade.asset}
    - Type: ${trade.type}
    - Entry: ${trade.entry}
    - Stop Loss: ${trade.stopLoss}
    - Take Profit: ${trade.takeProfit}
    - Profit/Loss: $${trade.profit}
    - Notes: ${trade.notes || 'No initial notes.'}
    - Status: ${trade.status}
    - Partials Taken: ${JSON.stringify(trade.partials || [])}
    - Stop Loss History: ${JSON.stringify(trade.stopLossHistory || [])}

    Please provide a BRIEF analysis covering:
    - RULES RESPECTED/BROKEN: Did the execution match the strategy?
    - KEY MISTAKES & STRONG POINTS: What went well and what didn't?
    - EXECUTION TIPS: How to improve next time?
    - MANAGEMENT REVIEW: Analysis of the partial profits and stop loss adjustments.

    CRITICAL GUIDELINES:
    - Address the user directly as "you" (2nd person singular).
    - Tone: Professional, analytical, and supportive.
    - DO NOT use any asterisk symbols (*) anywhere.
    - Use circular bullets (•) for lists.
    - Section headers should be in ALL CAPS on their own line.
    - No introductory or concluding fluff. Keep it very brief and high-impact.
  `;

  try {
    const contents: any[] = [{ text: prompt }];

    // Add image if available
    if (trade.screenshot && trade.screenshot.startsWith('data:image')) {
      const base64Data = trade.screenshot.split(',')[1];
      const mimeType = trade.screenshot.split(';')[0].split(':')[1];
      contents.unshift({
        inlineData: {
          mimeType: mimeType,
          data: base64Data
        }
      });
    }

    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: contents },
    });

    return response.text || "Failed to generate trade analysis.";
  } catch (error) {
    console.error("Gemini Trade Analysis Error:", error);
    throw new Error("Failed to analyze trade. Ensure you have a valid image and API key.");
  }
}

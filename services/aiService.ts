
import { GoogleGenAI, Type } from "@google/genai";


export interface ExtractedTradeInfo {
  entry: number;
  stopLoss: number;
  takeProfit: number;
}

export async function analyzeChartImage(base64Image: string): Promise<ExtractedTradeInfo | null> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  try {
    // Remove data:image/xxx;base64, prefix if present
    const base64Data = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            mimeType: "image/png",
            data: base64Data,
          },
        },
        {
          text: "Analyze this trading chart and extract the Entry price, Stop Loss (SL) price, and Take Profit (TP) price. Look for price levels marked on the chart, usually indicated by horizontal lines or labels. Return the values in JSON format. If a value is not visible, return 0 for it.",
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            entry: { type: Type.NUMBER },
            stopLoss: { type: Type.NUMBER },
            takeProfit: { type: Type.NUMBER },
          },
          required: ["entry", "stopLoss", "takeProfit"],
        },
      },
    });

    const text = response.text;
    if (!text) return null;

    return JSON.parse(text) as ExtractedTradeInfo;
  } catch (error) {
    console.error("Error analyzing chart image:", error);
    return null;
  }
}

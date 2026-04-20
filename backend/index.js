const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(cors({ origin: ["http://localhost:5174", "http://localhost:3000","*"] }));
app.use(express.json());

// Gemini Setup - Using the correct SDK
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model:"gemini-3-flash-preview" });

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ reply: "Message is required" });

    // Generating content
    const result = await model.generateContent(`You are a helpful voice assistant. Keep replies concise for voice interaction.\nUser: ${message}`);
    const response = await result.response;
    const text = response.text();

    console.log(`[${new Date().toISOString()}] User: ${message} | AI: ${text}`);
    res.json({ reply: text });

  } catch (error) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ reply: "I'm having trouble thinking right now. Try again?" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🤖 Model: Gemini 1.5 Flash Active`);
});
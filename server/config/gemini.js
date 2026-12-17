/*
 * SOLACE - Gemini Configuration
 * Handles connection to the Google Gemini API.
 */

const { GoogleGenAI } = require("@google/genai");

// Initialise Gemini client
const gemini = new GoogleGenAI({
    apiKey: process.env.SOLACE_GEMINI_API_KEY
});

// Export Gemini client
module.exports = gemini;
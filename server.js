/*
 * SOLACE - Backend Server
 * Main entry point for the SOLACE application.
 */

// Import required packages and configuration
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

// Import Supabase client
const supabase = require("./server/config/supabase");

// Initialise Express application
const app = express();

// Define server port
const PORT = process.env.PORT || 5000;


/* =========================================
   MIDDLEWARE
========================================= */

// Enable Cross-Origin Resource Sharing
app.use(cors());

// Allow the server to receive JSON request bodies
app.use(express.json());

// Serve frontend static files
// Serve frontend files using an absolute directory path
app.use(express.static(path.join(__dirname, "public")));

/* =========================================
   API ROUTES
========================================= */

// Root route - confirms that the API is running
app.get("/", (req, res) => {
  res.send("SOLACE API is running!");
});


// Health check - checks whether the backend is operational
app.get("/api/health", (req, res) => {
  res.json({
    status: "success",
    message: "SOLACE backend is healthy!"
  });
});


// Public Supabase configuration
// Provides only the URL and Publishable Key to the frontend.
// The Secret Key is NEVER exposed through this route.
app.get("/api/config", (req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL,
    supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY
  });
});

/* =========================================
   START SERVER
========================================= */

// Start listening for incoming requests
// Export Express application for Vercel
module.exports = app;

// Start local server during development
if (require.main === module) {
    app.listen(PORT, () => {
        console.log("------------------------------------");
        console.log("       SOLACE BACKEND SERVER        ");
        console.log("------------------------------------");
        console.log(`Server running on port: ${PORT}`);
        console.log(`Local URL: http://localhost:${PORT}`);
        console.log("------------------------------------");
    });
}

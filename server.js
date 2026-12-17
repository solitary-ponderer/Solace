
/*
 * SOLACE - Backend Server
 * Main entry point for the SOLACE application.
 */

// Import required packages and configuration
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

// Import API routes
const chatRoutes = require("./server/routes/chat");

// Initialise Express application
const app = express();

// Define server port
const PORT = process.env.PORT || 5000;

// Define frontend directory
const PUBLIC_DIRECTORY = path.join(__dirname, "public");


/* =========================================
   CONFIGURATION
========================================= */

// Configure allowed frontend origins.
// Set FRONTEND_ORIGINS in production as a comma-separated list.
const allowedOrigins = new Set(
    (
        process.env.FRONTEND_ORIGINS ||
        [
            "http://localhost:5000",
            "http://127.0.0.1:5000",
            "https://solace-amber-xi.vercel.app"
        ].join(",")
    )
        .split(",")
        .map(origin => origin.trim())
        .filter(Boolean)
);


/* =========================================
   MIDDLEWARE
========================================= */

// Enable restricted Cross-Origin Resource Sharing.
app.use(cors({

    origin: (origin, callback) => {

        // Allow requests without an Origin header.
        // This includes same-origin and certain server-side requests.
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error("This origin is not allowed to access SOLACE.")
        );

    },

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    credentials: false

}));

// Allow the server to receive JSON request bodies.
// Restrict body size to reduce unnecessary resource usage.
app.use(express.json({
    limit: "32kb"
}));


/* =========================================
   STATIC FRONTEND FILES
========================================= */

// Serve frontend files.
// Express automatically serves public/index.html at "/".
app.use(express.static(PUBLIC_DIRECTORY));


/* =========================================
   API ROUTES
========================================= */

// Health check - checks whether the backend is operational.
app.get("/api/health", (req, res) => {

    res.json({
        status: "success",
        message: "SOLACE backend is healthy!"
    });

});


// Public Supabase configuration.
// Only the URL and Publishable Key are exposed.
// The Secret Key is NEVER exposed through this route.
app.get("/api/config", (req, res) => {

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabasePublishableKey =
        process.env.SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabasePublishableKey) {

        return res.status(500).json({
            error: "Supabase configuration is missing."
        });

    }

    res.json({
        supabaseUrl,
        supabasePublishableKey
    });

});


// Authenticated AI chat endpoint.
app.use("/api/chat", chatRoutes);


/* =========================================
   ERROR HANDLING
========================================= */

// Handle malformed JSON and unexpected middleware errors.
app.use((error, req, res, next) => {

    console.error("SOLACE SERVER ERROR:", error);

    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {

        return res.status(400).json({
            error: "The request contains invalid JSON."
        });

    }

    if (
        error.message ===
        "This origin is not allowed to access SOLACE."
    ) {

        return res.status(403).json({
            error: "This origin is not allowed."
        });

    }

    return res.status(500).json({
        error: "An unexpected server error occurred."
    });

});


/* =========================================
   START SERVER
========================================= */

// Export Express application for Vercel.
module.exports = app;

// Start local server during development.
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

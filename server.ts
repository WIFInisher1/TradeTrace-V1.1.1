import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import firebaseConfig from "./firebase-applet-config.json" with { type: "json" };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let firestoreDb: admin.firestore.Firestore | null = null;
function getDb() {
  if (!firestoreDb) {
    if (!admin.apps.length) {
      admin.initializeApp({
        projectId: firebaseConfig.projectId,
      });
    }
    firestoreDb = admin.firestore();
    firestoreDb.settings({ ignoreUndefinedProperties: true });
  }
  return firestoreDb;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Security Headers
  app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for easier iframe integration in dev
  }));

  // Rate Limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/", limiter);

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // API Route: Gumroad Webhook
  app.post("/api/webhooks/gumroad", async (req, res) => {
    // Gumroad sends data as application/x-www-form-urlencoded
    const payload = req.body;
    
    // Log for debugging (optional)
    console.log("Gumroad Webhook Payload:", JSON.stringify(payload, null, 2));

    // 0. Verify the Gumroad Ping Secret (if configured)
    // This prevents spoofed requests from malicious actors
    const pingSecret = process.env.GUMROAD_PING_SECRET;
    if (pingSecret && payload.verification_key !== pingSecret) {
      console.error("Gumroad Webhook: Invalid verification key");
      return res.status(401).send("Unauthorized: Invalid verification key");
    }

    // 1. Verify the resource type
    const isSale = payload.resource_name === "sale";
    const isRefund = payload.resource_name === "refund";
    const isSubscriptionEnded = payload.resource_name === "subscription_ended";
    const isSubscriptionCancelled = payload.resource_name === "subscription_cancelled";
    const isSubscriptionRestarted = payload.resource_name === "subscription_restarted";

    // 2. Extract userId from custom fields
    // Gumroad echoes back URL parameters as custom fields
    const userId = payload.userId || payload["custom_fields[userId]"];
    
    if (!userId) {
      console.error("Gumroad Webhook: No userId found in payload");
      return res.status(400).send("No userId provided");
    }

    try {
      const db = getDb();
      const userRef = db.collection("users").doc(userId);

      if (isSale || isSubscriptionRestarted) {
        // Update user to basic plan
        await userRef.update({
          subscription: "basic plan",
          hasHadSubscription: true,
          gumroad_sale_id: payload.sale_id || payload.subscription_id,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log(`User ${userId} subscription active (Sale/Restart)`);
      } else if (isRefund || isSubscriptionEnded || isSubscriptionCancelled) {
        // Revert to no subscription on refund or expiration
        await userRef.update({
          subscription: "no subscription",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log(`User ${userId} subscription inactive (Refund/End/Cancel)`);
      }

      res.status(200).send("OK");
    } catch (error: any) {
      console.error("Gumroad Webhook Error:", error);
      res.status(500).send("Internal Server Error");
    }
  });

  // 404 handler for unrecognized API routes
  app.all("/api/*all", (req, res) => {
    res.status(404).json({ error: "API route not found" });
  });

  // Handle _service-worker.js for Google AI Studio preview bridge
  app.get("/_service-worker.js", (req, res) => {
    res.status(200).type("application/javascript").send("");
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    
    // Explicitly serve index.html for known frontend routes
    const frontendRoutes = ["/", "/success", "/failure"];
    app.get(frontendRoutes, (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });

    // Explicit 404 for any other GET requests in production
    app.get("*all", (req, res) => {
      res.status(404).send("404 Not Found");
    });
  }

  // Global 404 for any other unrecognized paths/methods
  app.use((req, res) => {
    res.status(404).json({ 
      error: "Not Found", 
      path: req.path,
      message: "The requested resource could not be found on this server."
    });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import admin from "firebase-admin";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import crypto from "crypto";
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

async function logWebhook(method: string, payload: any, status: string, error?: string) {
  try {
    const db = getDb();
    await db.collection("webhook_logs").add({
      method,
      payload,
      event: payload?.action || payload?.type || "unknown",
      status,
      error: error || null,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error("Failed to log webhook to Firestore:", err);
  }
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

  // API Route: Whop Webhook
  app.all("/api/webhooks/whop", async (req, res) => {
    const method = req.method;
    const body = req.body;
    const query = req.query;
    const payload = method === "POST" ? body : query;

    console.log(`Whop Webhook (${method}):`, JSON.stringify(payload, null, 2));

    // For GET requests (often used for verification or test triggers), we just log and return 200
    if (method === "GET") {
      await logWebhook("GET", payload, "verified");
      return res.status(200).send("OK: Webhook verified");
    }

    if (method !== "POST") {
      return res.status(405).send("Method Not Allowed");
    }

    const sig = req.headers["x-whop-signature"];
    const secret = process.env.WHOP_WEBHOOK_SECRET;

    // 1. Verify Signature
    if (secret && sig) {
      const hmac = crypto.createHmac("sha256", secret);
      const digest = hmac.update(JSON.stringify(req.body)).digest("hex");
      if (sig !== digest) {
        console.error("Whop Webhook: Invalid signature");
        await logWebhook("POST", payload, "error", "Invalid signature");
        return res.status(401).send("Unauthorized: Invalid signature");
      }
    }

    const event = req.body;
    const action = event.action || event.type; // Whop uses both action and type
    const data = event.data || {};
    
    // Normalize dots to underscores (e.g., payment.succeeded -> payment_succeeded)
    const normalizedAction = (action || "").replace(/\./g, "_");

    // Robust userId extraction from metadata and custom fields
    let userId = data.metadata?.custom_userId || 
                 data.custom_userId || 
                 data.metadata?.userId || 
                 data.userId || 
                 payload.userId;

    // Fallback: If no userId is found, we can try to find the user by their Whop email
    const userEmail = data.user?.email || data.email;

    try {
      const db = getDb();
      
      // If we don't have a userId but we have an email, try to find the user in Firestore
      if (!userId && userEmail) {
        console.log(`Whop Webhook: No userId found, searching by email ${userEmail}...`);
        const usersSnapshot = await db.collection("users").where("email", "==", userEmail).limit(1).get();
        if (!usersSnapshot.empty) {
          userId = usersSnapshot.docs[0].id;
          console.log(`Whop Webhook: Linked email ${userEmail} to userId ${userId}`);
        }
      }

      if (!userId) {
        console.warn("Whop Webhook: No userId found in metadata or by email fallback.");
        await logWebhook("POST", payload, "ignored", "No userId found");
        return res.status(200).send("OK: No userId");
      }

      const userRef = db.collection("users").doc(userId);

      if (normalizedAction === "membership_activated" || normalizedAction === "payment_succeeded") {
        await userRef.update({
          subscription: "basic plan",
          hasHadSubscription: true,
          whop_membership_id: data.id || data.membership_id,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log(`User ${userId} subscription activated via Whop (${normalizedAction})`);
      } else if (normalizedAction === "membership_deactivated" || normalizedAction === "refund_created" || normalizedAction === "payment_failed") {
        await userRef.update({
          subscription: "no subscription",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        console.log(`User ${userId} subscription deactivated via Whop (${normalizedAction})`);
      }

      await logWebhook("POST", payload, "processed");
      res.status(200).send("OK");
    } catch (error: any) {
      console.error("Whop Webhook Error:", error);
      await logWebhook("POST", payload, "error", error.message);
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

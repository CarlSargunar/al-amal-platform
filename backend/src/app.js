import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import otpRoutes from "./routes/otpRoutes.js";
import roleRouter from "./routes/roleRouter.js";
import donorRoutes from "./routes/donorRoutes.js";
import organizationRoutes from "./routes/organization-routes.js";
import { errorHandler } from "./middlewares/error.js";
import patientRoutes from "./routes/PatientRoutes.js";
import campaignRoutes from "./routes/campaign-routes.js";
import authRoutes from "./routes/authRoutes.js";
import requestRoutes from "./routes/request-routes.js";
import prostheticRouter from "./routes/prosthetic_routes.js";
import { handleStripeWebhook } from "./controllers/stripe-webhook.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const isLocal =
        process.env.NODE_ENV === "development" &&
        /^http:\/\/localhost:\d+$/.test(origin);
      // Without the CORS headers, the browser keeps the response from the page.
      callback(null, isLocal || allowedOrigins.includes(origin));
    },
    credentials: true,
  })
);

// Before express.json(): the signature covers the raw body.
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

app.use(express.json());
app.use(cookieParser());

app.use("/uploads", express.static("uploads"));

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/organizations", organizationRoutes);

app.use("/api/otp", otpRoutes);

app.use("/api/roles", roleRouter);

app.use("/api/donor", donorRoutes);

app.use("/api/logout", authRoutes);

app.use("/api/patient", patientRoutes);

app.use("/api/requests", requestRoutes);
app.use("/api/prosthetics", prostheticRouter);
app.use("/api/campaigns", campaignRoutes);
app.use(errorHandler);
export default app;

import { app } from "./app.js";
import { config } from "./config.js";
import { db } from "./db.js";

try {
  await db.collection("users").limit(1).get();
  console.log("Connected to Cloud Firestore.");
} catch (error) {
  console.error("Unable to connect to Cloud Firestore:", error);
  try {
    await db.terminate();
  } catch (closeError) {
    console.error("Failed to close Firestore after startup failure:", closeError);
  }
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  const server = app.listen(config.PORT, () => {
    console.log(`Leave Management API listening on port ${config.PORT}.`);
  });

  async function shutdown(signal) {
    console.log(`${signal} received; closing server.`);
    server.close(async () => {
      try {
        await db.terminate();
        process.exit(0);
      } catch (error) {
        console.error("Failed to close Firestore cleanly:", error);
        process.exit(1);
      }
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

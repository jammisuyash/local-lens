import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";

admin.initializeApp();
const db = admin.firestore();

/* =========================
   HEALTH CHECK
========================= */
export const healthCheck = functions.https.onRequest((req, res) => {
  res.send("LocalLens backend is running 🚀");
});

/* =========================
   AI URGENCY ANALYSIS
========================= */
export const analyzeUrgency = functions.https.onCall(
  async (data: any, context: functions.https.CallableContext) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "Login required"
      );
    }

    const text = `${data.title ?? ""} ${data.description ?? ""}`.toLowerCase();

    let urgency = "Low";
    if (text.includes("accident") || text.includes("danger")) urgency = "High";
    else if (text.includes("leak") || text.includes("blocked")) urgency = "Medium";

    return { urgency };
  }
);

/* =========================
   CREATE POST
========================= */
export const createPost = functions.https.onCall(
  async (data: any, context: functions.https.CallableContext) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "Login required"
      );
    }

    const post = {
      ...data,
      createdBy: context.auth.uid,
      status: "Open",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const ref = await db.collection("posts").add(post);
    return { postId: ref.id };
  }
);

/* =========================
   MARK RESOLVED
========================= */
export const markResolved = functions.https.onCall(
  async (data: any, context: functions.https.CallableContext) => {
    if (!context.auth) {
      throw new functions.https.HttpsError(
        "unauthenticated",
        "Login required"
      );
    }

    await db.collection("posts").doc(data.postId).update({
      status: "Resolved",
      resolvedBy: context.auth.uid,
      resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true };
  }
);


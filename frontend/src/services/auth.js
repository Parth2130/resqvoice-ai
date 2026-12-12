import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "firebase/auth";
import api from "./api";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseClientConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let firebaseAuth = null;
if (isFirebaseClientConfigured) {
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  firebaseAuth = getAuth(app);
}

export async function getAuthConfig() {
  const { data } = await api.get("/api/auth/config");
  return data;
}

export async function registerUser(payload) {
  if (isFirebaseClientConfigured && firebaseAuth) {
    const cred = await createUserWithEmailAndPassword(
      firebaseAuth,
      payload.email,
      payload.password
    );
    const idToken = await cred.user.getIdToken();
    localStorage.setItem("rqv_token", idToken);
    const { data: user } = await api.post("/api/auth/firebase-sync", {
      full_name: payload.full_name,
      phone: payload.phone,
      preferred_language: payload.preferred_language,
    });
    return { access_token: idToken, auth_mode: "firebase", user };
  }
  const { data } = await api.post("/api/auth/register", payload);
  return data;
}

export async function loginUser({ email, password }) {
  if (isFirebaseClientConfigured && firebaseAuth) {
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
    const idToken = await cred.user.getIdToken();
    localStorage.setItem("rqv_token", idToken);
    const { data: user } = await api.get("/api/auth/me");
    return { access_token: idToken, auth_mode: "firebase", user };
  }
  const { data } = await api.post("/api/auth/login", { email, password });
  return data;
}

export async function requestPasswordReset(email) {
  if (isFirebaseClientConfigured && firebaseAuth) {
    await sendPasswordResetEmail(firebaseAuth, email);
    return { status: "firebase_sent", message: "Password reset email sent via Firebase." };
  }
  const { data } = await api.post("/api/auth/forgot-password", { email });
  return data;
}

export async function completePasswordReset(payload) {
  const { data } = await api.post("/api/auth/reset-password", payload);
  return data;
}

export async function logoutUser() {
  if (firebaseAuth) {
    try {
      await signOut(firebaseAuth);
    } catch {
      // ignore signOut errors
    }
  }
  localStorage.removeItem("rqv_token");
}

export async function fetchMe() {
  const { data } = await api.get("/api/auth/me");
  return data;
}

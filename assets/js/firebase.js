// Firebase initialization for the Amicale TSA site
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDaDqh4fHbkVoyNxCP1dAexoqxZcpWqhVU",
  authDomain: "amicale-tsa.firebaseapp.com",
  projectId: "amicale-tsa",
  storageBucket: "amicale-tsa.firebasestorage.app",
  messagingSenderId: "715648971299",
  appId: "1:715648971299:web:95226af14fc605607ef796",
  measurementId: "G-2VCYZK84MX"
};

// Initialise Firebase app
const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);

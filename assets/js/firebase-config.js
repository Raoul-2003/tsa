import { getApp, getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

export const firebaseConfig = {
    apiKey: "AIzaSyDaDqh4fHbkVoyNxCP1dAexoqxZcpWqhVU",
    authDomain: "amicale-tsa.firebaseapp.com",
    projectId: "amicale-tsa",
    storageBucket: "amicale-tsa.firebasestorage.app",
    messagingSenderId: "715648971299",
    appId: "1:715648971299:web:95226af14fc605607ef796"
};

export const firebaseEnabled = Object.values(firebaseConfig).every(Boolean);

export const firebaseApp = firebaseEnabled
    ? (getApps().length ? getApp() : initializeApp(firebaseConfig))
    : null;

export const auth = firebaseApp ? getAuth(firebaseApp) : null;
export const db = firebaseApp ? getFirestore(firebaseApp) : null;

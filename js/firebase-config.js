// js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCvvhWK9XkjRFHwDeNcZBC6PMnNh0gW5d4",
  authDomain: "smart-bus-ticket-5e1fa.firebaseapp.com",
  projectId: "smart-bus-ticket-5e1fa",
  storageBucket: "smart-bus-ticket-5e1fa.firebasestorage.app",
  messagingSenderId: "715445432024",
  appId: "1:715445432024:web:dc73380d363e460c1571ad",
  measurementId: "G-RP8HSTL12R"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);


import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyAYOaDNb7OvjyRpewoTaXgQrkkMpM1-x00",
  authDomain: "tradetracedatabase.firebaseapp.com",
  projectId: "tradetracedatabase",
  storageBucket: "gs://tradetracedatabase.firebasestorage.app",
  messagingSenderId: "493189047008",
  appId: "1:493189047008:web:7471f91cc7e6c6460da685",
  measurementId: "G-C2FEWXF5LL"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);

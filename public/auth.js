import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCRZQWG4wRjV-pw878-Gl2F0Jhl5tZ2mQs",
  authDomain: "zentix-search-app.firebaseapp.com",
  projectId: "zentix-search-app",
  storageBucket: "zentix-search-app.firebasestorage.app",
  messagingSenderId: "27651249477",
  appId: "1:27651249477:web:3918c2144661c128ab1a2c",
  measurementId: "G-9E5KXXCKG3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// عدّل المسار حسب مكان الصفحة الحالية بالنسبة لـ index.html
const LOGIN_PAGE_URL = "../index.html";
let isRedirecting = false;

function redirectToLogin() {
  if (isRedirecting) return;
  isRedirecting = true;
  window.location.replace(LOGIN_PAGE_URL);
}

// إخفاء المحتوى مؤقتاً حتى يتم التحقق من حالة تسجيل الدخول
if (document.body) {
  document.body.style.visibility = "hidden";
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    redirectToLogin();
    return;
  }
  if (document.body) {
    document.body.style.visibility = "visible";
  }
});

// تفعيل زر تسجيل الخروج
const logoutBtn = document.getElementById("logout-btn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
      await signOut(auth);
      redirectToLogin();
    } catch (error) {
      logoutBtn.disabled = false;
      alert("حدث خطأ أثناء تسجيل الخروج: " + error.message);
    }
  });
}

// تعطيل قائمة كليك يمين
document.addEventListener("contextmenu", (e) => e.preventDefault());

// تعطيل اختصارات F12 و Ctrl+Shift+I/J و Ctrl+U
document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (
    e.key === "F12" ||
    (e.ctrlKey && e.shiftKey && (key === "i" || key === "j")) ||
    (e.ctrlKey && !e.shiftKey && !e.altKey && key === "u")
  ) {
    e.preventDefault();
  }
});

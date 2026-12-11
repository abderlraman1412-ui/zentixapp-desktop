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

// حماية الصفحة: طرد المستخدم إذا لم يكن مسجلاً دخول
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.replace("../index.html");
  }
});

// تفعيل زر تسجيل الخروج
const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    try {
      await signOut(auth);
      window.location.replace("../index.html"); // العودة مجلد للخلف للوصول لصفحة تسجيل الدخول الرئيسية
    } catch (error) {
      alert("حدث خطأ أثناء تسجيل الخروج: " + error.message);
    }
  });
}

// تعطيل قائمة كليك يمين
document.addEventListener('contextmenu', e => e.preventDefault());

// تعطيل اختصارات F12 و Ctrl+Shift+I و Ctrl+U
document.addEventListener('keydown', e => {
  if (
    e.key === 'F12' ||
    (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) ||
    (e.ctrlKey && e.key === 'u')
  ) {
    e.preventDefault();
  }
});

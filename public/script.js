import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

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

// تعريف عناصر الصفحة أولاً
const container = document.getElementById('container');
const registerBtn = document.getElementById('register');
const loginBtn = document.getElementById('login');
const signupForm = document.getElementById('signup-form');
const signinForm = document.getElementById('signin-form');
const forgotBtn = document.getElementById('forgot-password');

let isSigningUp = false; // متغير لمنع التضارب أثناء التسجيل

// التحقق من حالة المستخدم
onAuthStateChanged(auth, (user) => {
  if (isSigningUp) return; // انتظر حتى ينتهي تحديث الاسم أولاً

  if (user) {
    window.location.replace("zentix/mainpage-zentixapp.html");
  } else {
    document.getElementById('loading-screen').style.display = 'none';
    container.style.display = 'flex';
  }
});

// أكواد التحريك الأصلية
registerBtn.addEventListener('click', () => {
  container.classList.add('active');
});

loginBtn.addEventListener('click', () => {
  container.classList.remove('active');
});

// 1. إنشاء حساب جديد (نسخة واحدة نظيفة)
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  isSigningUp = true;

  const name = document.getElementById('signup-name').value;
  const email = document.getElementById('signup-email').value;
  const password = document.getElementById('signup-password').value;

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(userCredential.user, { displayName: name });
    window.location.replace("zentix/mainpage-zentixapp.html");
  } catch (error) {
    isSigningUp = false;
    if (auth.currentUser) {
      window.location.replace("zentix/mainpage-zentixapp.html");
      return;
    }

    if (error.code === 'auth/email-already-in-use') {
      alert("هذا البريد الإلكتروني مسجل بالفعل!");
      container.classList.remove('active');
    } else if (error.code === 'auth/weak-password') {
      alert("كلمة المرور ضعيفة، يجب أن تكون 6 أحرف أو أرقام على الأقل.");
    } else if (error.code === 'auth/network-request-failed') {
      alert("تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.");
    } else {
      alert("حدث خطأ: " + error.message);
    }
  }
});

// 2. تسجيل الدخول
signinForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById('signin-email').value;
  const password = document.getElementById('signin-password').value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    window.location.replace("zentix/mainpage-zentixapp.html");
  } catch (error) {
    alert("البريد الإلكتروني أو كلمة المرور غير صحيحة!");
  }
});

// 3. استعادة كلمة المرور
forgotBtn.addEventListener('click', async (e) => {
  e.preventDefault();
  const email = document.getElementById('signin-email').value;
  if (!email) {
    alert("اكتب بريدك الإلكتروني في خانة الإيميل أولاً ثم اضغط هنا.");
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    alert("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.");
  } catch (error) {
    alert("تأكد من كتابة البريد الإلكتروني بشكل صحيح.");
  }
});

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


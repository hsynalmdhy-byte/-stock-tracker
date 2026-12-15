const cdn = "https://www." + "https://gstatic.com";
const { initializeApp } = await import(cdn + "firebase-app.js");
const { getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, signOut } = await import(cdn + "firebase-auth.js");

const firebaseConfig = {
    apiKey: "AIzaSyBo4aQTuUWwyIpaDqWw54PueyhNxZX2E-A",
    authDomain: "sahm-app-84dd4." + "firebaseapp.com",
    projectId: "sahm-app-84dd4",
    storageBucket: "sahm-app-84dd4." + "firebasestorage.app",
    messagingSenderId: "25398522832",
    appId: "1:25398522832:web:f8589f55bedc30abacffd5"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'ar';

let confirmationResult = null;
let isRegister = false;

window.toggleAuthMode = function() {
    isRegister = !isRegister;
    document.getElementById('name-group').style.display = isRegister ? 'block' : 'none';
    document.getElementById('otp-group').style.display = 'none';
    document.getElementById('auth-title').textContent = isRegister ? '📱 إنشاء حساب جديد' : '📈 تسجيل الدخول بالجوال';
    document.getElementById('auth-submit').textContent = 'إرسال كود التحقق SMS';
    document.getElementById('auth-switch').textContent = isRegister ? 'لديك حساب بالفعل؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابك الآن';
    document.getElementById('auth-msg').style.display = 'none';
    confirmationResult = null;
};

window.submitAuth = async function() {
    const rawPhone = document.getElementById('auth-phone').value.trim();
    const name = document.getElementById('auth-name').value.trim();
    const otpInput = document.getElementById('auth-otp').value.trim();
    const msg = document.getElementById('auth-msg');

    let formattedPhone = rawPhone;
    if (/^05\d{8}$/.test(rawPhone)) {
        formattedPhone = '+966' + rawPhone.substring(1);
    } else if (!/^\+\d{10,15}$/.test(rawPhone)) {
        msg.textContent = 'أدخل رقم جوال صحيح يبدأ بـ 05 (مثال: 0501234567)';
        msg.style.color = '#ef4444';
        msg.style.display = 'block';
        return;
    }

    if (!confirmationResult) {
        if (isRegister && !name) {
            msg.textContent = 'الرجاء إدخال الاسم الكامل';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
            return;
        }
        msg.textContent = 'جاري إرسال رسالة SMS إلى جوالك...';
        msg.style.color = '#38bdf8';
        msg.style.display = 'block';

        try {
            if (!window.recaptchaVerifier) {
                window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { 'size': 'invisible' });
            }
            confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, window.recaptchaVerifier);
            document.getElementById('otp-group').style.display = 'block';
            document.getElementById('auth-submit').textContent = 'تأكيد الكود والدخول';
            msg.textContent = '✅ تم إرسال كود التحقق برسالة نصية إلى جوالك!';
            msg.style.color = '#10b981';
        } catch (error) {
            msg.textContent = 'تعذر الإرسال: ' + error.message;
            msg.style.color = '#ef4444';
        }
    } else {
        try {
            await confirmationResult.confirm(otpInput);
            if (name) localStorage.setItem('name_' + formattedPhone, name);
        } catch (error) {
            msg.textContent = 'الكود المدخل غير صحيح، تأكد من الرسالة';
            msg.style.color = '#ef4444';
        }
    }
};

window.logoutUser = () => signOut(auth).then(() => { localStorage.removeItem('current_user'); location.reload(); });

onAuthStateChanged(auth, (user) => {
    if (user) {
        const savedName = localStorage.getItem('name_' + user.phoneNumber) || user.phoneNumber;
        localStorage.setItem('current_user', JSON.stringify({ name: savedName, email: user.phoneNumber }));
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('app-content').style.display = 'block';
        document.getElementById('welcome-user').textContent = 'مرحباً، ' + savedName;
    } else {
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('app-content').style.display = 'none';
    }
});

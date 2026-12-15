function loadScript(src) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

async function startAuthSystem() {
    const base = 'https://' + 'www.' + 'gstatic.' + 'com/firebasejs/10.12.2/';
    await loadScript(base + 'firebase-app-compat.js');
    await loadScript(base + 'firebase-auth-compat.js');

    const firebaseConfig = {
        apiKey: "AIzaSyBo4aQTuUWwyIpaDqWw54PueyhNxZX2E-A",
        authDomain: "sahm-app-84dd4." + "firebaseapp." + "com",
        projectId: "sahm-app-84dd4",
        storageBucket: "sahm-app-84dd4." + "firebasestorage." + "app",
        messagingSenderId: "25398522832",
        appId: "1:25398522832:web:f8589f55bedc30abacffd5"
    };

    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    auth.languageCode = 'ar';
    let isRegister = false;

    window.toggleAuthMode = function() {
        isRegister = !isRegister;
        document.getElementById('name-group').style.display = isRegister ? 'block' : 'none';
        document.getElementById('auth-title').textContent = isRegister ? '✨ إنشاء حساب جديد' : '📈 تسجيل الدخول';
        document.getElementById('auth-sub').textContent = isRegister ? 'أنشئ حسابك وستصلك رسالة تفعيل على بريدك' : 'أدخل بريدك الإلكتروني وكلمة المرور';
        document.getElementById('auth-submit').textContent = isRegister ? 'إنشاء الحساب وإرسال التفعيل' : 'دخول للمنصة';
        document.getElementById('auth-switch').textContent = isRegister ? 'لديك حساب بالفعل؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابك الآن';
        document.getElementById('auth-msg').style.display = 'none';
    };

    window.submitAuth = function() {
        const email = document.getElementById('auth-email').value.trim();
        const pass = document.getElementById('auth-pass').value.trim();
        const name = document.getElementById('auth-name').value.trim();
        const msg = document.getElementById('auth-msg');

        if (!email || !pass || (isRegister && !name)) {
            msg.textContent = 'الرجاء تعبئة جميع الحقول المطلوبة';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
            return;
        }

        msg.textContent = 'جاري المعالجة...';
        msg.style.color = '#38bdf8';
        msg.style.display = 'block';

        if (isRegister) {
            auth.createUserWithEmailAndPassword(email, pass)
                .then(function(cred) {
                    return cred.user.updateProfile({ displayName: name }).then(() => cred.user);
                })
                .then(function(user) {
                    return user.sendEmailVerification();
                })
                .then(function() {
                    auth.signOut();
                    msg.textContent = '📩 تم إرسال رابط التفعيل إلى بريدك الإلكتروني! افتح رسائلك واضغط الرابط ثم سجّل الدخول.';
                    msg.style.color = '#10b981';
                })
                .catch(function() {
                    msg.textContent = 'تعذر إنشاء الحساب: تأكد من صحة البريد وأن كلمة المرور 6 أحرف فأكثر.';
                    msg.style.color = '#ef4444';
                });
        } else {
            auth.signInWithEmailAndPassword(email, pass)
                .then(function(cred) {
                    if (!cred.user.emailVerified) {
                        cred.user.sendEmailVerification();
                        auth.signOut();
                        msg.textContent = '⚠️ حسابك غير مفعّل! أرسلنا لك رابط التفعيل الآن، يرجى فتح بريدك وتأكيده أولاً.';
                        msg.style.color = '#fbbf24';
                    }
                })
                .catch(function() {
                    msg.textContent = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
                    msg.style.color = '#ef4444';
                });
        }
    };

    window.logoutUser = function() {
        auth.signOut().then(function() { localStorage.removeItem('current_user'); location.reload(); });
    };

    auth.onAuthStateChanged(function(user) {
        if (user && user.emailVerified) {
            const uName = user.displayName || user.email.split('@')[0];
            localStorage.setItem('current_user', JSON.stringify({ name: uName, email: user.email }));
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('app-content').style.display = 'block';
            document.getElementById('welcome-user').textContent = 'مرحباً، ' + uName;
        } else {
            document.getElementById('login-screen').style.display = 'flex';
            document.getElementById('app-content').style.display = 'none';
        }
    });
}

startAuthSystem();

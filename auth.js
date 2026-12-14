let isRegister = false;

function toggleAuthMode() {
    isRegister = !isRegister;
    document.getElementById('name-group').style.display = isRegister ? 'block' : 'none';
    document.getElementById('auth-title').textContent = isRegister ? '✨ إنشاء حساب جديد' : '📈 تسجيل الدخول';
    document.getElementById('auth-sub').textContent = isRegister ? 'أنشئ حسابك مجاناً لمتابعة الأسهم والشارتات' : 'أهلاً بعودتك، سجّل الدخول للمتابعة';
    document.getElementById('auth-submit').textContent = isRegister ? 'إنشاء الحساب والدخول' : 'دخول للمنصة';
    document.getElementById('auth-switch').textContent = isRegister ? 'لديك حساب بالفعل؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابك الآن';
    document.getElementById('auth-msg').style.display = 'none';
}

function submitAuth() {
    const email = document.getElementById('auth-email').value.trim().toLowerCase();
    const pass = document.getElementById('auth-pass').value.trim();
    const name = document.getElementById('auth-name').value.trim();
    const msg = document.getElementById('auth-msg');

    if (!email || !pass || (isRegister && !name)) {
        showMsg('الرجاء تعبئة جميع الحقول المطلوبة', true);
        return;
    }

    let users = JSON.parse(localStorage.getItem('platform_users') || '{}');

    if (isRegister) {
        if (users[email]) {
            showMsg('هذا البريد الإلكتروني مسجل مسبقاً، قم بتسجيل الدخول', true);
            return;
        }
        users[email] = { name: name, pass: pass };
        localStorage.setItem('platform_users', JSON.stringify(users));
        loginSuccess(name, email);
    } else {
        if (users[email] && users[email].pass === pass) {
            loginSuccess(users[email].name, email);
        } else {
            showMsg('البريد الإلكتروني أو كلمة المرور غير صحيحة', true);
        }
    }
}

function showMsg(text, isError) {
    const msg = document.getElementById('auth-msg');
    msg.textContent = text;
    msg.style.color = isError ? '#ef4444' : '#10b981';
    msg.style.display = 'block';
}

function loginSuccess(name, email) {
    localStorage.setItem('current_user', JSON.stringify({ name: name, email: email }));
    unlockPlatform(name);
}

function unlockPlatform(name) {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-content').style.display = 'block';
    document.getElementById('welcome-user').textContent = 'مرحباً، ' + name;
}

function logoutUser() {
    localStorage.removeItem('current_user');
    location.reload();
}

const savedUser = JSON.parse(localStorage.getItem('current_user') || 'null');
if (savedUser && savedUser.name) {
    unlockPlatform(savedUser.name);
}

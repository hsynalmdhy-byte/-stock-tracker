
window.isRegister = false;

window.toggleAuthMode = function() {
    window.isRegister = !window.isRegister;
    document.getElementById('name-group').style.display = window.isRegister ? 'block' : 'none';
    document.getElementById('auth-title').textContent = window.isRegister ? '✨ إنشاء حساب جديد' : '📈 تسجيل الدخول';
    document.getElementById('auth-sub').textContent = window.isRegister ? 'أنشئ حسابك مجاناً لمتابعة الأسهم' : 'أهلاً بعودتك، سجّل الدخول للمتابعة';
    document.getElementById('auth-submit').textContent = window.isRegister ? 'إنشاء الحساب والدخول' : 'دخول للمنصة';
    document.getElementById('auth-switch').textContent = window.isRegister ? 'لديك حساب بالفعل؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابك الآن';
    document.getElementById('auth-msg').style.display = 'none';
};

window.submitAuth = function() {
    const email = document.getElementById('auth-email').value.trim().toLowerCase();
    const pass = document.getElementById('auth-pass').value.trim();
    const name = document.getElementById('auth-name').value.trim();
    const msg = document.getElementById('auth-msg');

    if (!email || !pass || (window.isRegister && !name)) {
        msg.textContent = 'الرجاء تعبئة جميع الحقول المطلوبة';
        msg.style.color = '#ef4444';
        msg.style.display = 'block';
        return;
    }

    let users = JSON.parse(localStorage.getItem('platform_users') || '{}');

    if (window.isRegister) {
        if (users[email]) {
            msg.textContent = 'هذا البريد مسجل مسبقاً، قم بتسجيل الدخول';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
            return;
        }
        users[email] = { name: name, pass: pass };
        localStorage.setItem('platform_users', JSON.stringify(users));
        window.loginSuccess(name, email);
    } else {
        if (users[email] && users[email].pass === pass) {
            window.loginSuccess(users[email].name, email);
        } else {
            msg.textContent = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
        }
    }
};

window.loginSuccess = function(name, email) {
    localStorage.setItem('current_user', JSON.stringify({ name: name, email: email }));
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-content').style.display = 'block';
    document.getElementById('welcome-user').textContent = 'مرحباً، ' + name;
};

window.logoutUser = function() {
    localStorage.removeItem('current_user');
    location.reload();
};

const savedUser = JSON.parse(localStorage.getItem('current_user') || 'null');
if (savedUser && savedUser.name) {
    window.loginSuccess(savedUser.name, savedUser.email);
}

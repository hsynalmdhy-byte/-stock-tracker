let isRegister = false;
let generatedOTP = "";
let pendingUser = null;

window.toggleAuthMode = function() {
    isRegister = !isRegister;
    document.getElementById('name-group').style.display = isRegister ? 'block' : 'none';
    document.getElementById('otp-group').style.display = 'none';
    document.getElementById('auth-title').textContent = isRegister ? '📱 إنشاء حساب برقم الجوال' : '📈 تسجيل الدخول';
    document.getElementById('auth-sub').textContent = isRegister ? 'أدخل رقم جوالك لاستلام كود التحقق' : 'أدخل رقم جوالك وكلمة المرور';
    document.getElementById('auth-submit').textContent = isRegister ? 'إرسال كود التحقق' : 'دخول للمنصة';
    document.getElementById('auth-switch').textContent = isRegister ? 'لديك حساب بالفعل؟ سجّل الدخول' : 'مستخدم جديد؟ أنشئ حسابك برقم الجوال';
    document.getElementById('auth-msg').style.display = 'none';
};

window.submitAuth = function() {
    const phone = document.getElementById('auth-phone').value.trim();
    const pass = document.getElementById('auth-pass').value.trim();
    const name = document.getElementById('auth-name').value.trim();
    const otpInput = document.getElementById('auth-otp').value.trim();
    const msg = document.getElementById('auth-msg');

    if (!/^05\d{8}$/.test(phone)) {
        msg.textContent = 'الرجاء إدخال رقم جوال سعودي صحيح يبدأ بـ 05 (10 أرقام)';
        msg.style.color = '#ef4444';
        msg.style.display = 'block';
        return;
    }

    let users = JSON.parse(localStorage.getItem('platform_users') || '{}');

    if (isRegister) {
        if (pendingUser) {
            if (otpInput === generatedOTP) {
                users[pendingUser.phone] = { name: pendingUser.name, pass: pendingUser.pass };
                localStorage.setItem('platform_users', JSON.stringify(users));
                window.loginSuccess(pendingUser.name, pendingUser.phone);
            } else {
                msg.textContent = 'كود التحقق غير صحيح، حاول مرة أخرى';
                msg.style.color = '#ef4444';
                msg.style.display = 'block';
            }
            return;
        }

        if (!name || !pass) {
            msg.textContent = 'الرجاء إدخال الاسم الكامل وكلمة المرور';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
            return;
        }
        if (users[phone]) {
            msg.textContent = 'رقم الجوال مسجل مسبقاً، قم بتسجيل الدخول';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
            return;
        }

        generatedOTP = Math.floor(1000 + Math.random() * 9000).toString();
        pendingUser = { phone: phone, name: name, pass: pass };
        document.getElementById('otp-group').style.display = 'block';
        document.getElementById('auth-submit').textContent = 'تأكيد الكود والدخول';
        msg.textContent = `📩 كود التحقق الخاص بك هو: ${generatedOTP}`;
        msg.style.color = '#10b981';
        msg.style.display = 'block';
    } else {
        if (users[phone] && users[phone].pass === pass) {
            window.loginSuccess(users[phone].name, phone);
        } else {
            msg.textContent = 'رقم الجوال أو كلمة المرور غير صحيحة';
            msg.style.color = '#ef4444';
            msg.style.display = 'block';
        }
    }
};

window.loginSuccess = function(name, phone) {
    localStorage.setItem('current_user', JSON.stringify({ name: name, email: phone }));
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

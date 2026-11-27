const messageEl = document.getElementById("message");

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
}

// Handle Sign Up
const signupForm = document.getElementById("signup-form");
if (signupForm) {
  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const userData = {
      name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      password: document.getElementById("password").value
    };

    console.log("Signup Payload Ready:", userData);
    showMessage("Signup form validated! Ready to connect to backend API.", "success");
    signupForm.reset();
  });
}

// Handle Login
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("login-password").value;

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    const isPhone = /^[0-9]{10}$/.test(identifier);

    if (!isEmail && !isPhone) {
      showMessage("Please enter a valid email address or 10-digit phone number.", "error");
      return;
    }

    const loginData = {
      emailOrPhone: identifier,
      password: password
    };

    console.log("Login Payload Ready:", loginData);
    showMessage("Login form validated! Ready to connect to backend API.", "success");
    loginForm.reset();
  });
}
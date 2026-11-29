const API_BASE_URL = "http://localhost:3000/api/auth";
const messageEl = document.getElementById("message");

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
}

// Handle Sign Up
const signupForm = document.getElementById("signup-form");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const userData = {
      name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      password: document.getElementById("password").value
    };

    try {
      const response = await axios.post(`${API_BASE_URL}/signup`, userData);
      showMessage(response.data.message, "success");
      signupForm.reset();

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1500);
    } catch (error) {
      const errMsg = error.response?.data?.message || "Signup failed. Please try again.";
      showMessage(errMsg, "error");
    }
  });
}

// Handle Login
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("login-password").value;

    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
    const isPhone = /^[0-9]{10}$/.test(identifier);

    if (!isEmail && !isPhone) {
      showMessage("Please enter a valid email address or 10-digit phone number.", "error");
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/login`, {
        emailOrPhone: identifier,
        password
      });

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      showMessage(response.data.message, "success");
      loginForm.reset();
      setTimeout(()=>{
        window.location.href="chat.html";
      },1500)
    } catch (error) {
      const errMsg = error.response?.data?.message || "Login failed. Please check your credentials.";
      showMessage(errMsg, "error");
    }
  });
}
const messagesContainer = document.getElementById("messages-container");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const currentUserNameEl = document.getElementById("current-user-name");
const currentUserAvatarEl = document.getElementById("current-user-avatar");
const logoutBtn = document.getElementById("logout-btn");
const groupItems = document.querySelectorAll(".group-item");
const activeGroupNameEl = document.getElementById("active-group-name");
const activeGroupAvatarEl = document.getElementById("active-group-avatar");

// Load logged-in user info from localStorage (fallback to "Guest" if opened directly)
const storedUser = JSON.parse(localStorage.getItem("user"));
const userName = storedUser?.name || "You";
currentUserNameEl.textContent = userName;
currentUserAvatarEl.textContent = userName.charAt(0).toUpperCase();

// Scroll chat container to bottom
function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Format current time (e.g., "02:30 PM")
function getCurrentTime() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

// Append a message bubble safely (prevents HTML injection)
function appendMessage({ text, sender, type, time }) {
  const msgDiv = document.createElement("div");
  msgDiv.className = `message ${type}`;

  if (type === "received" && sender) {
    const senderSpan = document.createElement("span");
    senderSpan.className = "sender-name";
    senderSpan.textContent = sender;
    msgDiv.appendChild(senderSpan);
  }

  const textP = document.createElement("p");
  textP.className = "message-text";
  textP.textContent = text;

  const timeSpan = document.createElement("span");
  timeSpan.className = "timestamp";
  timeSpan.textContent = time || getCurrentTime();

  msgDiv.appendChild(textP);
  msgDiv.appendChild(timeSpan);

  messagesContainer.appendChild(msgDiv);
  scrollToBottom();
}

// Handle sending a new message
messageForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  appendMessage({
    text,
    type: "sent",
    time: getCurrentTime()
  });

  // Update active group's last message preview in sidebar
  const activePreview = document.querySelector(".group-item.active .group-preview");
  if (activePreview) {
    activePreview.textContent = `You: ${text}`;
  }

  messageInput.value = "";
  messageInput.focus();
});

// Switch active group highlight in sidebar
groupItems.forEach((item) => {
  item.addEventListener("click", () => {
    groupItems.forEach((el) => el.classList.remove("active"));
    item.classList.add("active");

    const groupName = item.querySelector(".group-name").textContent;
    const avatarText = item.querySelector(".group-avatar").textContent;

    activeGroupNameEl.textContent = groupName;
    activeGroupAvatarEl.textContent = avatarText;
  });
});

// Logout handler
logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "login.html";
});

// Ensure view starts scrolled to the latest message
scrollToBottom();
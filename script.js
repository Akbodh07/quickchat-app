const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const messagesContainer = document.getElementById("messages");

const emojiBtn = document.getElementById("emoji-btn");
const emojiPicker = document.getElementById("emoji-picker");

const photoBtn = document.getElementById("photo-btn");
const photoInput = document.getElementById("photo-input");

// Common emojis ki list (zaroorat ke hisaab se aur add kar sakte ho)
const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😎", "🤔",
  "👍", "👎", "🙏", "❤️", "🔥", "🎉",
  "😢", "😡", "🤩", "👏", "🤝", "💯",
  "😊", "🤗", "😴", "🥳", "😅", "✨"
];

// Emoji buttons bana kar popup mein bhar rahe hain
EMOJIS.forEach((emoji) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.classList.add("emoji-item");
  btn.textContent = emoji;

  btn.addEventListener("click", () => {
    messageInput.value += emoji;
    messageInput.focus();
  });

  emojiPicker.appendChild(btn);
});

// Emoji button click par popup open/close
emojiBtn.addEventListener("click", (event) => {
  event.stopPropagation(); // Document click handler ko turant trigger hone se rokta hai
  emojiPicker.hidden = !emojiPicker.hidden;
});

// Popup ke bahar click karne par band ho jaaye
document.addEventListener("click", (event) => {
  if (!emojiPicker.contains(event.target) && event.target !== emojiBtn) {
    emojiPicker.hidden = true;
  }
});

// Current time helper
function getCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Text ya Photo dono ke liye reusable message function
function addMessage({ text = "", imageUrl = "", type = "sent" }) {
  const messageDiv = document.createElement("div");
  messageDiv.classList.add("message", type);

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = "Shared photo";
    img.classList.add("chat-photo");
    messageDiv.appendChild(img);
  }

  if (text) {
    const textP = document.createElement("p");
    textP.textContent = text; // Safe against script injection
    messageDiv.appendChild(textP);
  }

  const timeSpan = document.createElement("span");
  timeSpan.classList.add("time");
  timeSpan.textContent = getCurrentTime();
  messageDiv.appendChild(timeSpan);

  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Text message send
chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  addMessage({ text, type: "sent" });
  messageInput.value = "";
  emojiPicker.hidden = true;
  messageInput.focus();
});

// Photo button click par hidden file picker kholo
photoBtn.addEventListener("click", () => {
  photoInput.click();
});

// Jab user photo select kare
photoInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  // Validation 1: Sirf image files allow karo
  if (!file.type.startsWith("image/")) {
    alert("Please sirf image file select karo.");
    photoInput.value = "";
    return;
  }

  // Validation 2: 5 MB max size limit
  if (file.size > 5 * 1024 * 1024) {
    alert("Photo 5 MB se chhoti honi chahiye.");
    photoInput.value = "";
    return;
  }

  const caption = messageInput.value.trim();
  const reader = new FileReader();

  reader.onload = function (e) {
    addMessage({
      text: caption,
      imageUrl: e.target.result,
      type: "sent"
    });
    messageInput.value = "";
  };

  reader.readAsDataURL(file);
  photoInput.value = ""; // Reset taaki same photo dobara select ho sake
});
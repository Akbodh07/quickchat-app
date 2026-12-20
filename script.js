import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  onValue,
  remove,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// 1. Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyAHsRH4Qnmr6PmqSJofhKeb2s9vaDEMgwA",
  authDomain: "quickchat-app-c5ab9.firebaseapp.com",
  databaseURL: "https://quickchat-app-c5ab9-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "quickchat-app-c5ab9",
  storageBucket: "quickchat-app-c5ab9.firebasestorage.app",
  messagingSenderId: "943868549613",
  appId: "1:943868549613:web:2e7fd46147df1d63dcafe4"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// 2. HTML Elements
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const messagesContainer = document.getElementById("messages");
const roomLabel = document.getElementById("room-label");
const copyLinkBtn = document.getElementById("copy-link-btn");
const clearChatBtn = document.getElementById("clear-chat-btn");
const emojiBtn = document.getElementById("emoji-btn");
const emojiPicker = document.getElementById("emoji-picker");
const photoBtn = document.getElementById("photo-btn");
const photoInput = document.getElementById("photo-input");

// 3. Unique Room ID URL se padho (ya naya banao)
const params = new URLSearchParams(window.location.search);
let roomId = params.get("room");
if (!roomId) {
  roomId = "room-" + Math.random().toString(36).substring(2, 8);
  params.set("room", roomId);
  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState({}, "", newUrl);
}
roomLabel.textContent = `Room: ${roomId}`;

// 4. Har user device ka apna unique senderId (taaki green/white bubbles sahi rahein)
let senderId = localStorage.getItem("quickchat_sender_id");
if (!senderId) {
  senderId = "user-" + Math.random().toString(36).substring(2, 10);
  localStorage.setItem("quickchat_sender_id", senderId);
}

const roomMessagesRef = ref(db, `rooms/${roomId}/messages`);

// 5. Emoji Picker
const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😎", "🤔",
  "👍", "👎", "🙏", "❤️", "🔥", "🎉",
  "😢", "😡", "🤩", "👏", "🤝", "💯",
  "😊", "🤗", "😴", "🥳", "😅", "✨"
];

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

emojiBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  emojiPicker.hidden = !emojiPicker.hidden;
});

document.addEventListener("click", (event) => {
  if (!emojiPicker.contains(event.target) && event.target !== emojiBtn) {
    emojiPicker.hidden = true;
  }
});

// 6. Time Helper
function formatTime(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date();
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// 7. Single Message Screen par Dikhana
function renderMessage(msg) {
  const messageDiv = document.createElement("div");
  const isMine = msg.senderId === senderId;
  messageDiv.classList.add("message", isMine ? "sent" : "received");

  if (msg.imageUrl) {
    const img = document.createElement("img");
    img.src = msg.imageUrl;
    img.alt = "Shared photo";
    img.classList.add("chat-photo");
    messageDiv.appendChild(img);
  }

  if (msg.text) {
    const textP = document.createElement("p");
    textP.textContent = msg.text;
    messageDiv.appendChild(textP);
  }

  const timeSpan = document.createElement("span");
  timeSpan.classList.add("time");
  timeSpan.textContent = formatTime(msg.timestamp);
  messageDiv.appendChild(timeSpan);

  messagesContainer.appendChild(messageDiv);
}

// 8. Real-time Listener: Firebase mein kuch bhi change ho, turant screen update!
onValue(roomMessagesRef, (snapshot) => {
  messagesContainer.innerHTML = "";

  if (!snapshot.exists()) {
    const empty = document.createElement("p");
    empty.classList.add("empty-state");
    empty.textContent = "Abhi koi message nahi hai. Link copy karke kisi ko bhejo aur chat shuru karo!";
    messagesContainer.appendChild(empty);
    return;
  }

  snapshot.forEach((childSnapshot) => {
    renderMessage(childSnapshot.val());
  });

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
});

// 9. Message Firebase mein Save Karna
async function sendMessage({ text = "", imageUrl = "" }) {
  try {
    await push(roomMessagesRef, {
      text,
      imageUrl,
      senderId,
      timestamp: serverTimestamp()
    });
  } catch (err) {
    alert("Message send nahi hua: " + err.message);
  }
}

// Text send
chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;

  messageInput.value = "";
  emojiPicker.hidden = true;
  await sendMessage({ text });
  messageInput.focus();
});

// 10. Photo Compress & Send
function compressImage(file, maxWidth = 640, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

photoBtn.addEventListener("click", () => photoInput.click());

photoInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please sirf image file select karo.");
    photoInput.value = "";
    return;
  }

  const caption = messageInput.value.trim();
  messageInput.value = "";

  try {
    const compressedUrl = await compressImage(file);
    await sendMessage({ text: caption, imageUrl: compressedUrl });
  } catch (err) {
    alert("Photo process nahi hui: " + err.message);
  }

  photoInput.value = "";
});

// 11. Copy Invite Link
copyLinkBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    const oldText = copyLinkBtn.textContent;
    copyLinkBtn.textContent = "✅ Copied";
    setTimeout(() => (copyLinkBtn.textContent = oldText), 1500);
  } catch {
    prompt("Yeh link copy kar lo:", window.location.href);
  }
});

// 12. Clear Chat (Delete confirmation ke saath)
clearChatBtn.addEventListener("click", async () => {
  const ok = confirm("Is room ke saare messages delete karein?");
  if (!ok) return;
  await remove(roomMessagesRef);
});
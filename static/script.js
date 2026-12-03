(function () {
  "use strict";

  // ---------- Elements ----------
  var app = document.getElementById("app");
  var feed = document.getElementById("feed");
  var welcome = document.getElementById("welcome");
  var messageList = document.getElementById("messageList");
  var form = document.getElementById("composerForm");
  var input = document.getElementById("composerInput");
  var sendBtn = document.getElementById("sendBtn");
  var clearBtn = document.getElementById("clearBtn");
  var themeBtn = document.getElementById("themeBtn");
  var iconMoon = document.getElementById("iconMoon");
  var iconSun = document.getElementById("iconSun");
  var disclaimer = document.getElementById("disclaimer");
  var dismissBtn = document.getElementById("dismissBtn");

  // ---------- State ----------
  var isLoading = false;
  var currentRequest = null; // AbortController
  var messageCount = 0;

  var STETHOSCOPE_SVG =
    '<svg viewBox="0 0 24 24"><path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/></svg>';
  var RETRY_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';

  // ---------- Helpers ----------
  function formatTime() {
    return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date());
  }

  function scrollToBottom() {
    feed.scrollTo({ top: feed.scrollHeight, behavior: "smooth" });
  }

  function updateControls() {
    var hasText = input.value.trim().length > 0;
    sendBtn.disabled = !hasText || isLoading;
    input.disabled = isLoading;
    clearBtn.disabled = messageCount === 0 && !isLoading;
    var chips = document.querySelectorAll(".starter-chip");
    for (var i = 0; i < chips.length; i++) chips[i].disabled = isLoading;
    var retries = document.querySelectorAll(".retry-button");
    for (var j = 0; j < retries.length; j++) retries[j].disabled = isLoading;
  }

  function resizeTextarea() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }

  function showConversation() {
    welcome.hidden = true;
    messageList.hidden = false;
    feed.classList.remove("message-feed-empty");
  }

  function showWelcome() {
    welcome.hidden = false;
    messageList.hidden = true;
    feed.classList.add("message-feed-empty");
  }

  // ---------- Messages ----------
  function addMessage(role, content, retryPrompt) {
    showConversation();
    messageCount++;

    var row = document.createElement("article");
    row.className = "message-row message-" + role;

    if (role === "assistant") {
      var avatar = document.createElement("span");
      avatar.className = "assistant-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.innerHTML = STETHOSCOPE_SVG;
      row.appendChild(avatar);
    }

    var body = document.createElement("div");
    body.className = "message-body";

    var bubble = document.createElement("div");
    bubble.className = "message-bubble" + (retryPrompt ? " message-error" : "");

    var text = document.createElement("p");
    text.className = "message-text";
    text.textContent = content; // textContent => safe from XSS
    bubble.appendChild(text);

    if (retryPrompt) {
      var retry = document.createElement("button");
      retry.type = "button";
      retry.className = "retry-button";
      retry.innerHTML = RETRY_SVG + "Retry";
      retry.disabled = isLoading;
      retry.addEventListener("click", function () {
        sendMessage(retryPrompt, false);
      });
      bubble.appendChild(retry);
    }

    var time = document.createElement("time");
    time.className = "message-time";
    time.textContent = formatTime();

    body.appendChild(bubble);
    body.appendChild(time);
    row.appendChild(body);
    messageList.appendChild(row);

    updateControls();
    scrollToBottom();
  }

  function showTyping() {
    isLoading = true;
    var row = document.createElement("div");
    row.id = "typingRow";
    row.className = "message-row message-assistant";
    row.setAttribute("role", "status");
    row.setAttribute("aria-label", "MediCare Assistant is typing");
    row.innerHTML =
      '<span class="assistant-avatar" aria-hidden="true">' + STETHOSCOPE_SVG + "</span>" +
      '<div class="typing-bubble" aria-hidden="true"><span></span><span></span><span></span></div>';
    messageList.appendChild(row);
    updateControls();
    scrollToBottom();
  }

  function hideTyping() {
    var row = document.getElementById("typingRow");
    if (row) row.remove();
    isLoading = false;
    updateControls();
  }

  // ---------- Send ----------
  async function sendMessage(rawText, includeUserMessage) {
    if (includeUserMessage === undefined) includeUserMessage = true;
    var text = (rawText || "").trim();
    if (!text || isLoading) return;

    if (includeUserMessage) addMessage("user", text);

    input.value = "";
    input.style.height = "auto";
    showConversation();
    showTyping();

    var controller = new AbortController();
    currentRequest = controller;

    try {
      var formData = new FormData();
      formData.append("msg", text);

      var response = await fetch("/get", {
        method: "POST",
        body: formData,
        signal: controller.signal
      });
      if (!response.ok) throw new Error("The assistant request failed.");

      var reply = await response.text();
      hideTyping();
      addMessage("assistant", reply);
    } catch (error) {
      if (error && error.name === "AbortError") return;
      hideTyping();
      addMessage("assistant", "Sorry, something went wrong. Please try again.", text);
    } finally {
      if (currentRequest === controller) currentRequest = null;
      if (!isLoading) input.focus();
    }
  }

  // ---------- Clear chat ----------
  function clearChat() {
    if (currentRequest) {
      currentRequest.abort();
      currentRequest = null;
    }
    isLoading = false;
    messageCount = 0;
    messageList.innerHTML = "";
    input.value = "";
    input.style.height = "auto";
    showWelcome();
    updateControls();
  }

  // ---------- Theme ----------
  function toggleTheme() {
    var next = app.getAttribute("data-theme") === "light" ? "dark" : "light";
    app.setAttribute("data-theme", next);
    var label = next === "light" ? "Switch to dark mode" : "Switch to light mode";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
    iconMoon.hidden = next !== "light";
    iconSun.hidden = next === "light";
  }

  // ---------- Events ----------
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    sendMessage(input.value);
  });

  input.addEventListener("input", function () {
    resizeTextarea();
    updateControls();
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendMessage(input.value);
    }
  });

  var chips = document.querySelectorAll(".starter-chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      sendMessage(chip.textContent.trim());
    });
  });

  clearBtn.addEventListener("click", clearChat);
  themeBtn.addEventListener("click", toggleTheme);
  dismissBtn.addEventListener("click", function () {
    disclaimer.remove();
  });

  updateControls();
})();
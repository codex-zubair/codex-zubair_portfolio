/* Codex Team business support chat — static-site widget for codexzubair.com */
(function () {
  "use strict";

  var API = window.CODEX_CHAT_API || "https://ryzadev.com/api/chat";
  var SITE = "codexzubair";
  var STORE_KEY = "codex_support_session";
  var POLL_MS = 3000;
  var PRIVACY_URL = "https://codexzubair.com/privacy.html";
  var SUPPORT_EMAIL = "hello@codexzubair.com";

  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = {
    open: false,
    session: null,
    messages: [],
    lastId: 0,
    pending: [],
    sending: false,
    staffTyping: false,
    staffSawAt: 0,
    status: "human",
    unread: 0,
    poll: null
  };

  try { state.session = localStorage.getItem(STORE_KEY) || null; } catch (e) { state.session = null; }

  var el = {};
  var built = false;

  function svgIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  }

  function build() {
    if (built) return;
    built = true;

    var fab = document.createElement("button");
    fab.type = "button";
    fab.className = "cx-chat-fab";
    fab.setAttribute("aria-label", "Open Codex Team support chat");
    fab.setAttribute("aria-haspopup", "dialog");
    fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = svgIcon() + '<span>Support</span><span class="cx-chat-fab-badge" hidden>0</span>';

    var panel = document.createElement("div");
    panel.className = "cx-chat-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Codex Team business support");
    panel.hidden = true;
    panel.innerHTML = [
      '<header class="cx-chat-head">',
      '  <span class="cx-chat-avatar" aria-hidden="true">CX</span>',
      '  <div class="cx-chat-head-copy">',
      '    <strong>Codex Team</strong>',
      '    <span class="cx-chat-status"><i aria-hidden="true"></i> 24/7 business support</span>',
      '  </div>',
      '  <button class="cx-chat-close" type="button" aria-label="Close support chat">×</button>',
      '</header>',
      '<div class="cx-chat-body" aria-live="polite" aria-relevant="additions">',
      '  <section class="cx-chat-intro" data-intake>',
      '    <h3>Business inquiry</h3>',
      '    <p>Share your contact details and what you need. Our team replies as soon as possible — usually by email.</p>',
      '    <form class="cx-chat-form" data-intake-form novalidate>',
      '      <div class="cx-row">',
      '        <label class="cx-field">Name<input name="name" autocomplete="name" required maxlength="120" placeholder="Your name" /></label>',
      '        <label class="cx-field">Work email<input name="email" type="email" autocomplete="email" required maxlength="200" placeholder="you@company.com" /></label>',
      '      </div>',
      '      <label class="cx-field">Company <span>(optional)</span><input name="company" autocomplete="organization" maxlength="160" placeholder="Company or project" /></label>',
      '      <label class="cx-field">Topic',
      '        <select name="topic">',
      '          <option>AI product or integration</option>',
      '          <option>Security review or app hardening</option>',
      '          <option>Mobile app development</option>',
      '          <option>Web platform or full-stack</option>',
      '          <option>Partnership or business inquiry</option>',
      '          <option>Technical support</option>',
      '          <option>Other</option>',
      '        </select>',
      '      </label>',
      '      <label class="cx-field">How can we help?<textarea name="message" required minlength="10" maxlength="5000" placeholder="A short summary of your project or question…"></textarea></label>',
      '      <label class="cx-consent"><input type="checkbox" name="consent" required /> <span>I agree to the <a href="' + PRIVACY_URL + '" target="_blank" rel="noopener">privacy policy</a> and to being contacted about this inquiry.</span></label>',
      '      <button class="cx-chat-submit" type="submit">Send inquiry</button>',
      '      <p class="cx-chat-note">24/7 support inbox · We reply to your email as soon as possible.</p>',
      '    </form>',
      '  </section>',
      '  <div class="cx-chat-thread" data-thread hidden></div>',
      '</div>',
      '<form class="cx-chat-compose" data-compose hidden>',
      '  <input name="text" type="text" maxlength="4000" autocomplete="off" placeholder="Message the team…" aria-label="Message" />',
      '  <button class="cx-chat-send" type="submit" aria-label="Send message">',
      '    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4z"/></svg>',
      '  </button>',
      '</form>',
      '<div class="cx-chat-foot">',
      '  <span>Your details are only used to reply.</span>',
      '  <span class="cx-chat-foot-sep">·</span>',
      '  <a href="' + PRIVACY_URL + '" target="_blank" rel="noopener">Privacy</a>',
      '</div>'
    ].join("");

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    el.fab = fab;
    el.panel = panel;
    el.close = panel.querySelector(".cx-chat-close");
    el.body = panel.querySelector(".cx-chat-body");
    el.intake = panel.querySelector("[data-intake]");
    el.intakeForm = panel.querySelector("[data-intake-form]");
    el.thread = panel.querySelector("[data-thread]");
    el.compose = panel.querySelector("[data-compose]");
    el.composeInput = el.compose.querySelector("input[name=text]");
    el.send = el.compose.querySelector(".cx-chat-send");

    fab.addEventListener("click", open);
    el.close.addEventListener("click", close);
    el.intakeForm.addEventListener("submit", submitIntake);
    el.compose.addEventListener("submit", submitMessage);
    panel.addEventListener("keydown", onKeydown);

    document.querySelectorAll("[data-open-chat]").forEach(function (node) {
      node.addEventListener("click", function (ev) {
        ev.preventDefault();
        open();
      });
    });

    if (new URLSearchParams(window.location.search).get("chat") === "1") {
      setTimeout(open, 350);
    }
  }

  function onKeydown(ev) {
    if (ev.key === "Escape") { close(); return; }
    if (ev.key !== "Tab" || !state.open) return;
    var nodes = el.panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    var list = Array.prototype.filter.call(nodes, function (n) { return n.offsetParent !== null; });
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  }

  function open() {
    build();
    state.open = true;
    state.unread = 0;
    updateBadge();
    el.panel.hidden = false;
    el.fab.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("cx-chat-open");
    if (state.session) {
      showThread();
      refresh(true);
      startPoll();
      setTimeout(function () { if (el.composeInput) el.composeInput.focus(); }, 60);
    } else {
      showIntake();
      setTimeout(function () { var n = el.intakeForm.querySelector("input[name=name]"); if (n) n.focus(); }, 60);
    }
  }

  function close() {
    state.open = false;
    if (el.panel) el.panel.hidden = true;
    if (el.fab) el.fab.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("cx-chat-open");
    stopPoll();
  }

  function showIntake() {
    el.intake.hidden = false;
    el.thread.hidden = true;
    el.compose.hidden = true;
    clearError();
  }

  function showThread() {
    el.intake.hidden = true;
    el.thread.hidden = false;
    el.compose.hidden = false;
    clearError();
  }

  function setLoading(text) {
    var node = el.thread.querySelector(".cx-loading");
    if (!node) {
      node = document.createElement("div");
      node.className = "cx-loading";
      el.thread.appendChild(node);
    }
    node.textContent = text;
  }

  function clearLoading() {
    var node = el.thread.querySelector(".cx-loading");
    if (node) node.remove();
  }

  function clearError() {
    var node = el.panel.querySelector(".cx-chat-error");
    if (node) node.remove();
  }

  function showError(message) {
    clearError();
    var node = document.createElement("div");
    node.className = "cx-chat-error";
    node.appendChild(document.createTextNode(message + " "));
    var link = document.createElement("a");
    link.href = "mailto:" + SUPPORT_EMAIL;
    link.textContent = "Email " + SUPPORT_EMAIL;
    node.appendChild(link);
    el.body.appendChild(node);
    scrollDown();
  }

  function updateBadge() {
    if (!el.fab) return;
    var badge = el.fab.querySelector(".cx-chat-fab-badge");
    if (!badge) return;
    if (state.unread > 0 && !state.open) {
      badge.hidden = false;
      badge.textContent = state.unread > 9 ? "9+" : String(state.unread);
    } else {
      badge.hidden = true;
    }
  }

  function scrollDown() {
    if (el.body) el.body.scrollTop = el.body.scrollHeight;
  }

  function renderMessage(m) {
    var node;
    if (m.role === "system") {
      node = document.createElement("div");
      node.className = "cx-system";
      node.textContent = m.body;
      return node;
    }
    node = document.createElement("div");
    node.className = "cx-msg " + (m.role === "user" ? "cx-msg-user" : m.role === "agent" ? "cx-msg-agent" : "cx-msg-bot");
    if (m.role === "agent") {
      var author = document.createElement("span");
      author.className = "cx-msg-author";
      author.textContent = "Codex Team";
      node.appendChild(author);
    }
    node.appendChild(document.createTextNode(m.body));
    return node;
  }

  function renderAll() {
    el.thread.innerHTML = "";
    state.messages.forEach(function (m) { el.thread.appendChild(renderMessage(m)); });
    renderStaffState();
    scrollDown();
  }

  function appendMessages(list) {
    if (!list || !list.length) return;
    list.forEach(function (m) {
      if (m.role === "user") {
        var ix = state.pending.indexOf(m.body);
        if (ix !== -1) {
          state.pending.splice(ix, 1);
          for (var i = 0; i < state.messages.length; i++) {
            var pending = state.messages[i];
            if (pending.role === "user" && pending.id === undefined && pending.body === m.body) {
              state.messages[i] = m;
              break;
            }
          }
          if (m.id && m.id > state.lastId) state.lastId = m.id;
          return;
        }
        var optimistic = state.messages.some(function (x) { return x.role === "user" && x.body === m.body && x.id === undefined; });
        if (optimistic) {
          if (m.id && m.id > state.lastId) state.lastId = m.id;
          return;
        }
      }
      state.messages.push(m);
      el.thread.appendChild(renderMessage(m));
      if (m.id && m.id > state.lastId) state.lastId = m.id;
      if (!state.open && m.role !== "user") state.unread++;
    });
    renderStaffState();
    updateBadge();
    scrollDown();
  }

  function renderStaffState() {
    var oldTyping = el.thread.querySelector(".cx-typing");
    if (oldTyping) oldTyping.remove();
    var oldReceipt = el.thread.querySelector(".cx-receipt");
    if (oldReceipt) oldReceipt.remove();
    if (state.staffSawAt > 0) {
      var receipt = document.createElement("div");
      receipt.className = "cx-receipt";
      receipt.textContent = "✓ Seen by Codex Team";
      el.thread.appendChild(receipt);
    }
    if (state.staffTyping) {
      var typing = document.createElement("div");
      typing.className = "cx-typing";
      typing.innerHTML = "<i></i><i></i><i></i><span>Team is typing…</span>";
      el.thread.appendChild(typing);
    }
    scrollDown();
  }

  function saveSession(id) {
    state.session = id;
    try { localStorage.setItem(STORE_KEY, id); } catch (e) {}
  }

  function clearSession() {
    state.session = null;
    state.lastId = 0;
    state.messages = [];
    state.pending = [];
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  }

  async function refresh(reset) {
    if (!state.session) return;
    try {
      var res = await fetch(API + "/messages?session=" + encodeURIComponent(state.session) + "&after=" + (reset ? 0 : state.lastId), { cache: "no-store" });
      var data = await res.json().catch(function () { return {}; });
      if (res.status === 404 || data.error === "unknown session") {
        clearSession();
        showIntake();
        return;
      }
      if (!res.ok || !data.ok) {
        if (state.open && el.thread && !el.thread.hidden) showError("Chat is temporarily unavailable.");
        return;
      }
      clearError();
      clearLoading();
      if (reset) {
        state.messages = [];
        state.lastId = 0;
        state.pending = [];
        state.staffTyping = false;
        state.staffSawAt = 0;
        el.thread.innerHTML = "";
        state.messages = data.messages || [];
        state.messages.forEach(function (m) {
          el.thread.appendChild(renderMessage(m));
          if (m.id && m.id > state.lastId) state.lastId = m.id;
        });
        renderStaffState();
        scrollDown();
      } else {
        appendMessages(data.messages || []);
      }
      if (typeof data.status === "string") state.status = data.status;
      state.staffTyping = Boolean(data.staff_typing);
      if (typeof data.staff_saw_at === "number") state.staffSawAt = data.staff_saw_at;
      if (!reset) renderStaffState();
    } catch (e) {
      if (state.open && el.thread && !el.thread.hidden) showError("Network error — check your connection.");
    }
  }

  function startPoll() {
    stopPoll();
    if (!state.session) return;
    state.poll = setInterval(function () { if (state.open && state.session) refresh(false); }, POLL_MS);
  }

  function stopPoll() {
    if (state.poll) { clearInterval(state.poll); state.poll = null; }
  }

  async function submitIntake(ev) {
    ev.preventDefault();
    if (state.sending) return;
    var form = el.intakeForm;
    if (!form.reportValidity()) return;
    var fd = new FormData(form);
    var payload = {
      site: SITE,
      page: window.location.pathname,
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      company: String(fd.get("company") || "").trim(),
      topic: String(fd.get("topic") || "").trim(),
      message: String(fd.get("message") || "").trim(),
      consent: fd.get("consent") ? true : false
    };
    if (!payload.name || !payload.email || payload.message.length < 10 || !payload.consent) return;
    state.sending = true;
    var button = form.querySelector(".cx-chat-submit");
    button.disabled = true;
    button.textContent = "Sending…";
    try {
      var res = await fetch(API + "/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) {
        showError(data.error || "Could not send your inquiry. Please try again.");
        return;
      }
      saveSession(data.session);
      showThread();
      setLoading("Connecting you to the Codex Team…");
      await refresh(true);
      startPoll();
      if (el.composeInput) el.composeInput.focus();
    } catch (e) {
      showError("Network error — your inquiry was not sent. Please try again.");
    } finally {
      state.sending = false;
      button.disabled = false;
      button.textContent = "Send inquiry";
    }
  }

  async function submitMessage(ev) {
    ev.preventDefault();
    if (state.sending || !state.session) return;
    var input = el.composeInput;
    var text = String(input.value || "").trim();
    if (!text) return;
    state.sending = true;
    input.value = "";
    el.send.disabled = true;
    state.pending.push(text);
    var optimistic = { role: "user", body: text };
    var node = renderMessage(optimistic);
    state.messages.push(optimistic);
    el.thread.appendChild(node);
    scrollDown();
    function dropOptimistic() {
      var i = state.messages.indexOf(optimistic);
      if (i !== -1) state.messages.splice(i, 1);
      var pi = state.pending.indexOf(text);
      if (pi !== -1) state.pending.splice(pi, 1);
      if (node.parentNode) node.remove();
    }
    try {
      var res = await fetch(API + "/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: state.session, text: text })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.ok) {
        if (res.status === 404 || data.error === "unknown session") {
          clearSession();
          showIntake();
          return;
        }
        dropOptimistic();
        showError(data.error || "Message not sent. Please try again.");
      } else {
        await refresh(false);
      }
    } catch (e) {
      dropOptimistic();
      showError("Network error — message not sent.");
    } finally {
      state.sending = false;
      el.send.disabled = false;
      if (el.composeInput) el.composeInput.focus();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }

  window.CodexChat = { open: open, close: close };
})();

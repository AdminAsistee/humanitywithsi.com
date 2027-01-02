"use strict";
const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
function el(tag, text, parent) {
  const e = document.createElement(tag);
  e.textContent = text;
  parent.append(e);
  return e;
}
$("#menu").onclick = () => {
  const open = $("#primary-nav").classList.toggle("open");
  $("#menu").setAttribute("aria-expanded", String(open));
  if (open) $("#primary-nav a").focus();
};
$("#primary-nav").onclick = () => {
  $("#primary-nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
};
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#primary-nav").classList.contains("open")) {
    $("#primary-nav").onclick();
    $("#menu").focus();
  }
});
function closeOutsideMenu(e) {
  if ($("#primary-nav").classList.contains("open") && !e.target.closest("#primary-nav, #menu"))
    $("#primary-nav").onclick();
}
document.addEventListener("pointerdown", closeOutsideMenu);
document.addEventListener("focusin", closeOutsideMenu);
window.matchMedia?.("(max-width: 1180px)").addEventListener("change", () => $("#primary-nav").onclick());
document.addEventListener("play", (e) => {
  if (e.target.matches("audio, video"))
    all("video, audio").forEach(m => { if (m !== e.target && !m.paused) m.pause(); });
}, true);
if ($("#reflect")) {
  $("#expand").onclick = () => {
    let m = $("#more");
    m.hidden = !m.hidden;
    $("#expand").textContent = m.hidden
      ? "All 12 questions　＋"
      : "Show fewer　−";
    $("#expand").setAttribute("aria-expanded", !m.hidden);
    if (!m.hidden) m.querySelector("summary").focus();
  };
  [
    "Can someone do something better now?",
    "Can they say no or ask for a review?",
    "Who benefits, and who carries the cost?",
    "What happens to trust between people?",
    "Who will make things right if it fails?",
    "How do we know it works?",
  ].forEach((q) => {
    let l = el("label", "", $("#checks")),
      c = el("input", "", l);
    c.type = "checkbox";
    l.append(q);
    c.onchange = () =>
      ($("#progress").textContent =
        all("#checks input:checked").length + " of 6 considered");
  });
  window.addEventListener("pagehide", () => {
    all("#checks input").forEach((c) => (c.checked = false));
    $("#progress").textContent = "0 of 6 considered";
  });
}
function openBrief() {
  if (location.hash === "#brief" && $("#brief")) $("#brief").open = true;
}
openBrief();
window.addEventListener("hashchange", openBrief);

function mountReader() {
  const words = all("#words p");
  const lines = words.map((p) => Number(p.dataset.time));
  let timer,
    offset = 0,
    base = 0,
    sound = $("audio"),
    localURL;
  function pause() {
    clearInterval(timer);
    timer = null;
    sound.pause();
    $("#read").textContent = offset
      ? "Continue reading"
      : "Start guided reading";
  }
  // Bring the current line into view only when it is off the screen.
  function follow(p) {
    const r = p.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) p.scrollIntoView?.({ block: "center" });
  }
  function tick() {
    offset = (performance.now() - base) / 1000;
    words.forEach((p, i) => {
      const on = offset >= lines[i] && offset < (lines[i + 1] || 60);
      if (on && !p.classList.contains("on")) follow(p);
      p.classList.toggle("on", on);
    });
    if (offset >= 60) {
      offset = 0;
      pause();
    }
  }
  function play(t) {
    pause();
    base = performance.now() - t * 1000;
    if (localURL) {
      sound.currentTime = t;
      sound
        .play()
        .catch(
          () =>
            ($("#status").textContent =
              "Audio unavailable. Reading continues."),
        );
    }
    $("#read").textContent = "Pause reading";
    timer = setInterval(tick, 200);
    tick();
  }
  $("#read").onclick = () => (timer ? pause() : play(offset));
  $("#track").onchange = (e) => {
    pause();
    if (localURL) URL.revokeObjectURL(localURL);
    localURL = null;
    sound.removeAttribute("src");
    sound.hidden = true;
    sound.load();
    let f = e.target.files[0];
    if (f) {
      localURL = URL.createObjectURL(f);
      sound.src = localURL;
      sound.hidden = false;
      sound.volume = 0.35;
    }
  };
  $("#share").onclick = async () => {
    if (!["https:", "http:"].includes(location.protocol)) {
      $("#status").textContent = "Open this reading on the website to copy a link.";
      return;
    }
    // Keep the current host and path. Never copy query strings or local file paths.
    const url = location.origin + location.pathname +
      (document.querySelector("#reflect") ? "#message" : "");
    try {
      await navigator.clipboard.writeText(url);
      $("#status").textContent = "Message link copied.";
    } catch {
      $("#status").textContent = url;
    }
  };
  all("video").forEach(v => v.addEventListener("play", pause));
  window.addEventListener("pagehide", pause);
}
if ($("#words")) mountReader();

if($('#reflect')){const concerns = [
  [
    "Something else",
    "You don’t have to solve your whole future tonight.",
    "Draw a line down a page. On one side, write what you know today. On the other, what you fear might happen. Which question could someone help you answer?",
  ],
  [
    "My job and income",
    "Your job may change. Your experience still belongs to you.",
    "Write down one judgement a colleague trusts you to make. Ask your manager which tasks will change and what training time is available.",
  ],
  [
    "My children and learning",
    "Your child still needs someone who loves hearing how they think.",
    "At dinner, ask your child to teach you one thing they learned. Let them take their time. Then ask where a tool helped and where they disagreed with it.",
  ],
  [
    "Fake voices and misinformation",
    "It’s okay to pause, even when a voice sounds familiar.",
    "Agree with your family on a way to check unexpected requests. Call back using a number you already know before acting on an urgent message.",
  ],
  [
    "Privacy and control",
    "You’re allowed to ask where your information goes.",
    "Before trying a new tool, ask whether you can do the task with an invented example. Keep private documents out of the experiment.",
  ],
  [
    "Loneliness and relationships",
    "You deserve a conversation in which someone remembers to ask you again tomorrow.",
    "Think of one person you would like to hear from. Try a short message. “I’ve missed talking to you. Could we walk together this week?”",
  ],
  [
    "Creativity and purpose",
    "Nobody else stood where you stood when the idea came to you.",
    "Make one small thing by hand today. Write a memory in your own language, sketch the view from a window, or hum a tune. Notice which part you enjoyed.",
  ],
  [
    "Power and fairness",
    "It matters who gets to question a decision.",
    "Ask a school, employer or service provider who reviews an automated decision and how to request a human explanation.",
  ],
  [
    "Faith and meaning",
    "A question can be worth keeping even when you have no answer.",
    "Name one value you hope to pass on. Choose a small way to live it with someone today.",
  ],
  [
    "Keeping up with change",
    "You can choose how much of the future you take in today.",
    "Pick one change that touches your life directly. Give it ten minutes of attention, then close the feed. What would you like to do with the rest of the evening?",
  ],
];
concerns.forEach(([t], i) => $("#concern").add(new Option(t, i)));
const intro = $("#answer").innerHTML;
$("#next").onclick = () => {
  const topic = $("#concern").value;
  let [, title, action] = topic
      ? concerns[Number(topic)]
      : ["", "Thank you for stopping here.", "Write down one thing that is true today. Then do one kind thing for yourself or someone near you."],
    a = $("#answer");
  a.replaceChildren();
  let feeling = $("#feeling").value;
  if (feeling) el("p", "Today I feel " + feeling.toLowerCase() + ".", a);
  el("h3", title, a);
  el("p", action, a);
  const care = el("p", "If this feels too heavy to carry alone, talk with someone you trust, or ", a);
  el("a", "find human support", care).href = "help.html";
  care.append(". Rest can be today’s step.");
  let b = el("button", "Set an intention ↓", a);
  b.onclick = () => {
    $("#daily").open = true;
    $("#thanks").focus();
  };
  a.focus();
};
$("#review").onclick = () => {
  $("#intent").textContent =
    all("#daily input")
      .map((e, i) =>
        e.value.trim()
          ? [
              "I’m grateful for ",
              "A win I noticed — ",
              "My goal — ",
              "My next step — ",
            ][i] + e.value.trim()
          : "",
      )
      .filter(Boolean)
      .join("\n") || "You can come back whenever you’re ready.";
};
function clearNotes() {
  all("#reflect input,#reflect textarea,#reflect select").forEach(
    (e) => (e.value = ""),
  );
  $("#answer").innerHTML = intro;
  $("#intent").textContent = "";
  $("#daily").open = false;
}
all(".erase").forEach(
  (b) =>
    (b.onclick = () => {
      clearNotes();
      $("#feeling").focus();
    }),
);
window.addEventListener("pagehide", clearNotes);
all("#reflect input,#reflect textarea").forEach((e) => {
  e.spellcheck = false;
  e.oninput = () => ($("#intent").textContent = "");
});
for (const select of all("#reflect select"))
  select.onchange = () => {
    $("#answer").innerHTML = intro;
  };

}
// Optional local preview. Only a deliberate action opens the mail client.
for (const block of document.querySelectorAll("[data-note]")) {
  const find = (selector) => block.querySelector(selector);
  const text = find("textarea"), topic = find("select"), status = find("[role=status]");
  const box = find("div"), preview = find("pre"), mail = box.querySelector("a");
  const base = mail.getAttribute("href");

  function reset() {
    box.hidden = true;
    preview.textContent = "";
    mail.setAttribute("href", base);
    status.textContent = "";
  }
  function erase() {
    reset();
    text.value = "";
    topic.selectedIndex = 0;
  }
  text.oninput = topic.onchange = reset;
  find("[data-erase]").onclick = () => { erase(); text.focus(); };
  window.addEventListener("pagehide", erase);
  find("[data-make]").onclick = () => {
    reset();
    const body = text.value.trim();
    if (!body) {
      status.textContent = "Write a short note first.";
      text.focus();
      return;
    }
    const subject = "Humanity With SI / " + block.dataset.note + " / " + topic.value;
    preview.textContent = subject + "\n\n" + body;
    mail.setAttribute("href", base + "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body.toWellFormed()));
    box.hidden = false;
    status.textContent = "Review your draft below. Nothing has been sent.";
  };
  find("[data-copy]").onclick = async () => {
    try {
      await navigator.clipboard.writeText(preview.textContent);
      status.textContent = "Draft copied. Nothing has been sent.";
    } catch {
      status.textContent = "Select the text above and copy it manually.";
    }
  };
}

// Fetch artwork below the opening screen as visitors approach it.
(() => {
  const reveal = el => {
    el.classList.add('nearby');
    if (el.dataset.poster && el.paused && !el.currentTime) el.poster = el.dataset.poster;
  };
  const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      reveal(entry.target);
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'550px'});
  document.querySelectorAll('video[data-poster], #features, #message').forEach(el => {
    if (observer) observer.observe(el);
    else reveal(el);
  });
})();

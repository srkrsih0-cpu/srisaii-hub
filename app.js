let allEpisodes = [];
let activeCat = "All";

const grid = document.getElementById("grid");
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const countLabel = document.getElementById("countLabel");
const modalBackdrop = document.getElementById("modalBackdrop");

function render() {
  const q = searchInput.value.trim().toLowerCase().replace(/^#/, "");
  clearBtn.hidden = !q;

  const filtered = allEpisodes.filter((ep) => {
    const catOk = activeCat === "All" || ep.category === activeCat;
    if (!catOk) return false;
    if (!q) return true;
    // Exact match when searching purely by reel number (e.g. 1, #1, 01 -> ONLY #1)
    if (/^\d+$/.test(q)) {
      return ep.id === String(parseInt(q, 10));
    }
    const hay = [
      ep.id,
      ep.number,
      ep.title,
      ep.subtitle,
      ep.category,
      ep.notes,
      ...(ep.tags || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  countLabel.textContent =
    filtered.length === 1
      ? "Showing 1 reel"
      : `Showing ${filtered.length} reels`;

  if (!filtered.length) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 48px 16px; color: rgba(22,33,26,0.6);">
        <p style="font-size: 1.1rem; font-weight: 700;">No reel matched “${searchInput.value}”</p>
        <p style="margin-top: 6px; font-family: var(--mono); font-size: 13px;">Try 01, 02, 03, 04, 05, or 06</p>
      </div>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (ep) => `
      <article class="card" data-id="${ep.id}" tabindex="0">
        <div class="card-top">
          <span class="num-badge">${ep.number}</span>
          <span class="cat-tag">${ep.category}</span>
        </div>
        <h3>${ep.title}</h3>
        <p>${ep.subtitle}</p>
        <div class="card-foot">
          <span>${ep.document ? `${ep.document.length} sections · full guide` : `${ep.links.length} resource${ep.links.length === 1 ? "" : "s"}${ep.commands.length ? ` · ${ep.commands.length} cmd` : ""}`}</span>
          <span class="open-cta">${ep.document ? "Read Doc →" : "Open →"}</span>
        </div>
      </article>`
    )
    .join("");

  grid.querySelectorAll(".card").forEach((el) => {
    el.addEventListener("click", () => openModal(el.dataset.id));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(el.dataset.id);
      }
    });
  });
}

function openModal(id) {
  const ep = allEpisodes.find((e) => e.id === id);
  if (!ep) return;

  document.getElementById("modalNum").textContent = `${ep.number} · ${ep.category}`;
  document.getElementById("modalTitle").textContent = ep.title;
  document.getElementById("modalSub").textContent = ep.subtitle;
  document.getElementById("modalNotes").textContent = ep.notes;

  const cmdEl = document.getElementById("modalCommands");
  if (ep.commands && ep.commands.length) {
    cmdEl.innerHTML =
      `<h4>Copy-Paste Commands</h4>` +
      ep.commands
        .map(
          (c) => `
        <div class="cmd-box">
          <code>${c.code}</code>
          <button class="copy-btn" data-copy="${c.code.replace(/"/g, "&quot;")}">Copy</button>
        </div>`
        )
        .join("");
    cmdEl.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = "Copied!";
        setTimeout(() => (btn.textContent = "Copy"), 1500);
      });
    });
  } else {
    cmdEl.innerHTML = "";
  }

  const linkEl = document.getElementById("modalLinks");
  if (ep.document && ep.document.length) {
    linkEl.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <h4 style="margin:0;">Complete Guide Document</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${ep.pdfUrl ? `<a class="copy-btn" style="text-decoration:none;background:var(--ink);color:var(--lime);" href="${ep.pdfUrl}" target="_blank" rel="noopener">Preview PDF ↗</a><a class="copy-btn" style="text-decoration:none;" href="${ep.pdfUrl}" download="${ep.pdfName || 'roadmap.pdf'}">Download PDF ↓</a>` : `<button class="copy-btn" id="copyDocBtn">Copy Full Doc</button>`}
        </div>
      </div>` +
      ep.document
        .map(
          (sec) => `
        <div style="margin-bottom:18px;background:var(--bg);border:1.5px solid var(--border);border-radius:16px;padding:16px;">
          <div style="font-family:var(--mono);font-size:13px;font-weight:800;color:var(--accent);margin-bottom:10px;">${sec.section}</div>
          ${sec.items
            .map(
              (item) => `
            <a class="link-row" style="background:var(--card);margin-bottom:8px;" href="${item.url}" target="_blank" rel="noopener">
              <span>
                <strong style="display:block;">${item.title}</strong>
                <small style="color:var(--muted);font-weight:500;">${item.desc}</small>
              </span>
              <span>↗</span>
            </a>`
            )
            .join("")}
        </div>`
        )
        .join("");
    const copyBtn = document.getElementById("copyDocBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async (e) => {
        const text = [
          `${ep.title}\n${ep.subtitle}\n`,
          ...ep.document.map(
            (s) =>
              `\n## ${s.section}\n` +
              s.items.map((it) => `- ${it.title} (${it.desc}): ${it.url}`).join("\n")
          ),
          `\n${ep.notes}`,
        ].join("\n");
        await navigator.clipboard.writeText(text);
        e.target.textContent = "Copied!";
        setTimeout(() => (e.target.textContent = "Copy Full Doc"), 1500);
      });
    }
  } else {
    linkEl.innerHTML =
      `<h4>Direct Links (${ep.links.length})</h4>` +
      ep.links
        .map(
          (l) => `
        <a class="link-row" href="${l.url}" target="_blank" rel="noopener">
          <span>${l.label}</span>
          <span>↗</span>
        </a>`
        )
        .join("");
  }

  const footEl = document.getElementById("modalFooter");
  footEl.innerHTML = ep.youtube
    ? `<a class="yt-btn" href="${ep.youtube}" target="_blank" rel="noopener">Watch Reel on YouTube ↗</a>`
    : `<span style="font-family:var(--mono);font-size:12px;font-weight:700;color:var(--muted);">Reel dropping soon on @srisaii_</span>`;

  modalBackdrop.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modalBackdrop.hidden = true;
  document.body.style.overflow = "";
}

document.getElementById("modalClose").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

searchInput.addEventListener("input", render);
clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  render();
  searchInput.focus();
});

document.querySelectorAll("#filters .pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#filters .pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    activeCat = btn.dataset.cat;
    render();
  });
});

fetch("episodes.json")
  .then((r) => r.json())
  .then((data) => {
    const previewMode = new URLSearchParams(location.search).has("preview");
    const now = Date.now();
    // Auto-hide scheduled reels until their exact releaseAt timestamp (unless ?preview=1)
    allEpisodes = previewMode
      ? data
      : data.filter((ep) => !ep.releaseAt || new Date(ep.releaseAt).getTime() <= now);
    render();
    // Auto-open if URL has #3 or #03
    const hash = location.hash.replace("#", "").replace(/^0+/, "");
    if (allEpisodes.some((e) => e.id === hash)) openModal(hash);
  });

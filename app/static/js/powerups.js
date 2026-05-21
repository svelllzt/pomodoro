const POWERUP_DEFS = {
  double_focus: {
    icon: "⚡",
    title: "Double Focus",
    desc: "Следующий помидор засчитается дважды.",
    bg: "#6C5CE7",
    passive: true,
  },
  break_shield: {
    icon: "🛡️",
    title: "Break Shield",
    desc: "Пропусти один перерыв без потери серии.",
    bg: "#0984E3",
    passive: false,
  },
  golden_pomodoro: {
    icon: "🌟",
    title: "Golden Pomodoro",
    desc: "Следующий помидор добавит золотой счётчик.",
    bg: "#FECA57",
    passive: true,
  },
  theme_unlock: {
    icon: "🎨",
    title: "Theme Unlock",
    desc: "Неоновая тема на 10 минут.",
    bg: "#FD79A8",
    passive: true,
  },
  future_sight: {
    icon: "🔮",
    title: "Future Sight",
    desc: "Подсказка по главной задаче.",
    bg: "#2D3436",
    passive: true,
  },
  combo_multiplier: {
    icon: "💰",
    title: "Combo Multiplier",
    desc: "Следующие помидоры дают x1.5 минут фокуса.",
    bg: "#00B894",
    passive: true,
  },
};

const PowerUps = (() => {
  let inventory = [];
  let cardTimer = null;

  const dom = {
    inventoryBtn: null,
    inventoryBadge: null,
    inventoryDropdown: null,
    rewardOverlay: null,
  };

  function init(elements) {
    Object.assign(dom, elements);
    createRewardOverlay();
    bindInventory();
  }

  function createRewardOverlay() {
    if (document.getElementById("powerupReward")) return;
    const overlay = document.createElement("div");
    overlay.id = "powerupReward";
    overlay.className = "powerup-reward";
    overlay.hidden = true;
    overlay.innerHTML = '<div class="powerup-reward-card" id="powerupRewardCard"></div>';
    document.body.appendChild(overlay);
    dom.rewardOverlay = overlay;
  }

  function bindInventory() {
    if (!dom.inventoryBtn) return;
    dom.inventoryBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dom.inventoryDropdown.classList.toggle("open");
    });
    document.addEventListener("click", () => {
      dom.inventoryDropdown?.classList.remove("open");
    });
    dom.inventoryDropdown?.addEventListener("click", (e) => e.stopPropagation());
  }

  function setInventory(items) {
    inventory = items || [];
    renderInventory();
  }

  function renderInventory() {
    if (!dom.inventoryBadge || !dom.inventoryDropdown) return;
    dom.inventoryBadge.textContent = String(inventory.length);
    dom.inventoryBadge.hidden = inventory.length === 0;

    if (inventory.length === 0) {
      dom.inventoryDropdown.innerHTML = '<p class="inventory-empty">Пусто. Заверши 2 помидора!</p>';
      return;
    }

    dom.inventoryDropdown.innerHTML = inventory
      .map((item) => {
        const def = POWERUP_DEFS[item.type] || {};
        const uses =
          item.type === "combo_multiplier"
            ? `${item.uses_left} помидоров`
            : `${item.uses_left} исп.`;
        const canUse = !def.passive && item.type === "break_shield";
        return `
          <div class="inventory-item" data-id="${item.id}">
            <span class="inventory-icon">${def.icon || "✨"}</span>
            <div class="inventory-body">
              <strong>${def.title || item.type}</strong>
              <span>${uses}</span>
            </div>
            ${
              canUse
                ? `<button type="button" class="btn btn-ghost btn-use-powerup" data-id="${item.id}">Use</button>`
                : `<span class="inventory-tag">${def.passive ? "Авто" : "—"}</span>`
            }
          </div>
        `;
      })
      .join("");

    dom.inventoryDropdown.querySelectorAll(".btn-use-powerup").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        if (window.onPowerUpUse) {
          await window.onPowerUpUse(id);
        }
      });
    });
  }

  function cardMessage(powerup) {
    const def = POWERUP_DEFS[powerup.type];
    if (powerup.type === "future_sight" && powerup.meta) {
      const left = powerup.meta.remaining ?? "?";
      const task = powerup.meta.task || "задачу";
      return `Ты закончишь «${task}» через ~${left} помидоров`;
    }
    return def?.desc || "";
  }

  function showRewardCard(powerup) {
    const def = POWERUP_DEFS[powerup.type];
    if (!def) return;

    const card = document.getElementById("powerupRewardCard");
    const overlay = dom.rewardOverlay || document.getElementById("powerupReward");
    if (!card || !overlay) return;

    card.style.background = `linear-gradient(145deg, ${def.bg}, #0f0e17)`;
    card.innerHTML = `
      <span class="powerup-reward-icon">${def.icon}</span>
      <h3>${def.title}</h3>
      <p>${cardMessage(powerup)}</p>
    `;

    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("visible"));

    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => {
      overlay.classList.remove("visible");
      setTimeout(() => {
        overlay.hidden = true;
      }, 300);
    }, 3000);

    if (powerup.type === "theme_unlock" && window.onThemeUnlock) {
      window.onThemeUnlock();
    }
  }

  async function fetchInventory(api) {
    try {
      const items = await api("/api/powerups");
      setInventory(items);
      return items;
    } catch (err) {
      console.warn("Power-ups load failed", err);
      return [];
    }
  }

  return {
    init,
    setInventory,
    showRewardCard,
    fetchInventory,
    POWERUP_DEFS,
  };
})();

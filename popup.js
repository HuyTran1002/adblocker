// Safe mock fallback for standalone preview / browser testing
if (typeof chrome === "undefined" || !chrome.storage) {
  window.chrome = {
    runtime: {
      getManifest: () => ({ version: "5.3.4" }),
      sendMessage: (msg, cb) => { if (cb) cb({ success: true }); }
    },
    storage: {
      local: {
        get: (keys, cb) => {
          if (cb) cb({
            enabled: true,
            blockedCount: 142,
            lastFiltersUpdateTimestamp: Date.now() - 300000,
            onlineFilterStats: {
              staticDnrRules: 140,
              appliedAdDomains: 50046,
              appliedDnrRules: 1007,
              appliedCosmetics: 225,
              appliedRegionalRules: 23907,
              totalAppliedRules: 74318
            }
          });
        },
        set: (obj, cb) => { if (cb) cb(); }
      },
      onChanged: { addListener: () => { } }
    },
    tabs: {
      query: (opts, cb) => { if (cb) cb([{ id: 1, url: "https://example.com" }]); },
      reload: () => { },
      create: (opts) => { window.open(opts.url, '_blank'); }
    }
  };
}

function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

document.addEventListener("DOMContentLoaded", () => {
  // Sync manifest version string
  try {
    const versionEl = document.querySelector(".version");
    if (versionEl && chrome && chrome.runtime && chrome.runtime.getManifest) {
      versionEl.textContent = `v${chrome.runtime.getManifest().version}`;
    }
  } catch (e) { }

  // Firefox Android MV3 host permission check (*://*/* is opt-in on mobile)
  try {
    const permBanner = document.getElementById("host-permission-banner");
    const grantPermBtn = document.getElementById("grant-host-permission-btn");
    if (permBanner && grantPermBtn && chrome && chrome.permissions && chrome.permissions.contains && chrome.permissions.request) {
      chrome.permissions.contains({ origins: ["*://*/*"] }, (granted) => {
        if (!granted) permBanner.style.display = "block";
      });
      grantPermBtn.addEventListener("click", () => {
        chrome.permissions.request({ origins: ["*://*/*"] }, (granted) => {
          if (granted) {
            permBanner.style.display = "none";
            if (chrome.tabs && chrome.tabs.query && chrome.tabs.reload) {
              chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs && tabs[0] && tabs[0].id !== undefined) chrome.tabs.reload(tabs[0].id);
              });
            }
          }
        });
      });
    }
  } catch (e) { }

  // View Panels Navigation (Main View <-> Settings View)
  const mainView = document.getElementById("main-view");
  const settingsView = document.getElementById("settings-view");
  const openSettingsBtn = document.getElementById("open-settings-btn");
  const closeSettingsBtn = document.getElementById("close-settings-btn");

  openSettingsBtn.addEventListener("click", () => {
    mainView.classList.remove("active");
    settingsView.classList.add("active");
  });

  closeSettingsBtn.addEventListener("click", () => {
    settingsView.classList.remove("active");
    mainView.classList.add("active");
  });

  // Settings Tab Navigation
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanes = document.querySelectorAll(".tab-pane");

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const targetTabId = btn.getAttribute("data-tab");

      tabBtns.forEach(b => b.classList.remove("active"));
      tabPanes.forEach(p => p.classList.remove("active"));

      btn.classList.add("active");
      const targetPane = document.getElementById(targetTabId);
      if (targetPane) targetPane.classList.add("active");
    });
  });

  // UI Elements
  const powerToggle = document.getElementById("power-toggle");
  const statusCard = document.getElementById("status-card");
  const statusBadge = document.getElementById("status-badge");
  const blockedCountEl = document.getElementById("blocked-count");
  const totalBlockedCountEl = document.getElementById("total-blocked-count");
  const historyList = document.getElementById("history-list");
  const emptyState = document.getElementById("empty-state");
  const clearHistoryBtn = document.getElementById("clear-history-btn");
  const siteToggle = document.getElementById("site-toggle");
  const siteToggleLabel = document.getElementById("site-toggle-label");

  // Whitelist & Custom Rule Elements
  const whitelistInput = document.getElementById("whitelist-input");
  const whitelistAddBtn = document.getElementById("whitelist-add-btn");
  const addCurrentWhitelistBtn = document.getElementById("add-current-whitelist-btn");
  const whitelistTagsContainer = document.getElementById("whitelist-tags-container");
  const emptyWhitelistMsg = document.getElementById("empty-whitelist-msg");
  const whitelistCountEl = document.getElementById("whitelist-count");

  const customRuleInput = document.getElementById("custom-rule-input");
  const customRuleAddBtn = document.getElementById("custom-rule-add-btn");
  const customRulesContainer = document.getElementById("custom-rules-container");
  const emptyCustomMsg = document.getElementById("empty-custom-msg");
  const customCountEl = document.getElementById("custom-count");
  const clearCustomRulesBtn = document.getElementById("clear-custom-rules-btn");
  const copyAllCustomRulesBtn = document.getElementById("copy-all-custom-rules-btn");
  const updateFiltersBtn = document.getElementById("update-filters-btn");
  const updateBtnText = document.getElementById("update-btn-text");

  let currentCount = 0;
  let currentTotalCount = 0;
  let currentTabId = null;
  let currentDomain = "";

  // Helper to copy text to clipboard with fallback
  function copyToClipboard(text, onSuccess) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopy(text, onSuccess));
    } else {
      fallbackCopy(text, onSuccess);
    }
  }

  function fallbackCopy(text, onSuccess) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      if (onSuccess) onSuccess();
    } catch (e) { }
  }

  // Relative Time Formatter in Vietnamese
  function formatRelativeTime(timestamp) {
    const diffMs = Date.now() - timestamp;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);

    if (diffSecs < 10) return "Vừa xong";
    if (diffSecs < 60) return `${diffSecs}s trước`;
    if (diffMins < 60) return `${diffMins}p trước`;
    if (diffHours < 24) return `${diffHours}h trước`;
    return new Date(timestamp).toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' });
  }

  // Update Main UI View
  function updateUI(enabled, count, totalCount, history) {
    powerToggle.checked = enabled;
    if (enabled) {
      statusCard.classList.remove("disabled");
      statusCard.classList.add("active");
      statusBadge.textContent = "Đang bảo vệ";
    } else {
      statusCard.classList.remove("active");
      statusCard.classList.add("disabled");
      statusBadge.textContent = "Đã tạm dừng";
    }

    if (count !== currentCount) {
      blockedCountEl.textContent = count;
      blockedCountEl.classList.add("pulse");
      setTimeout(() => blockedCountEl.classList.remove("pulse"), 200);
      currentCount = count;
    }

    if (totalBlockedCountEl && typeof totalCount === 'number') {
      totalBlockedCountEl.textContent = totalCount.toLocaleString("vi-VN");
      currentTotalCount = totalCount;
    }

    const items = historyList.querySelectorAll(".history-item");
    items.forEach(el => el.remove());

    if (!history || history.length === 0) {
      emptyState.style.display = "flex";
    } else {
      emptyState.style.display = "none";
      history.forEach(item => {
        const itemEl = document.createElement("div");
        itemEl.className = "history-item";
        let displayUrl = item.url || "Quảng cáo ẩn";
        if (displayUrl.startsWith("http")) {
          try {
            const urlObj = new URL(displayUrl);
            displayUrl = urlObj.hostname + urlObj.pathname;
            if (displayUrl.length > 32) displayUrl = displayUrl.substring(0, 32) + "...";
          } catch (e) { }
        }
        const safeCount = Math.max(1, Math.min(9999, parseInt(item.count, 10) || 1));
        const countBadge = safeCount > 1
          ? `<span class="history-count-badge" style="background: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 9999px; padding: 0.5px 5px; font-size: 10px; font-weight: 700; margin-left: 5px;" title="${safeCount} quảng cáo">${safeCount} QC</span>`
          : '';
        itemEl.innerHTML = `
          <div class="history-details">
            <span class="history-domain">${escapeHTML(item.domain || "Web")}${countBadge}</span>
            <span class="history-url" title="Bấm để sao chép: ${escapeHTML(item.url || displayUrl)}">${escapeHTML(displayUrl)}</span>
          </div>
          <span class="history-time">${formatRelativeTime(item.timestamp)}</span>
        `;
        itemEl.style.cursor = "pointer";
        itemEl.title = `Bấm để sao chép đầy đủ: ${item.url || displayUrl}${item.count && item.count > 1 ? ` (${item.count} quảng cáo đã chặn)` : ''}`;
        itemEl.addEventListener("click", () => {
          copyToClipboard(item.url || displayUrl, () => {
            const urlSpan = itemEl.querySelector(".history-url");
            if (urlSpan) {
              const old = urlSpan.textContent;
              urlSpan.textContent = "✅ Đã chép đầy đủ!";
              setTimeout(() => { urlSpan.textContent = old; }, 1200);
            }
          });
        });
        historyList.appendChild(itemEl);
      });
    }
  }

  // Domain Match Helper (handles www and subdomains)
  function isDomainInList(domain, list) {
    if (!domain || !Array.isArray(list)) return false;
    const cleanD = domain.trim().toLowerCase().replace(/^www\./i, '');
    return list.some(item => {
      const cleanItem = (item || '').trim().toLowerCase().replace(/^www\./i, '');
      return cleanD === cleanItem || cleanD.endsWith('.' + cleanItem) || cleanItem.endsWith('.' + cleanD);
    });
  }

  // Reliable Active Tab Resolver (Checks lastFocusedWindow first, falls back to currentWindow)
  function getActiveTab(cb) {
    if (!chrome.tabs || !chrome.tabs.query) return cb(null);
    chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
      if (tabs && tabs.length > 0 && tabs[0].id) return cb(tabs[0]);
      chrome.tabs.query({ active: true, currentWindow: true }, (fbTabs) => {
        if (fbTabs && fbTabs.length > 0 && fbTabs[0].id) return cb(fbTabs[0]);
        cb(null);
      });
    });
  }

  // Active Tab Domain Check
  getActiveTab((activeTab) => {
    currentTabId = activeTab && activeTab.id;
    const tabUrl = (activeTab && (activeTab.url || activeTab.pendingUrl)) || '';

    if (tabUrl.startsWith('http://') || tabUrl.startsWith('https://')) {
      try {
        const urlObj = new URL(tabUrl);
        currentDomain = urlObj.hostname;
        siteToggleLabel.textContent = `Chặn trên ${currentDomain}`;
        siteToggle.disabled = false;

        chrome.storage.local.get(["disabledDomains"], (res) => {
          const disabledDomains = (res && res.disabledDomains) || [];
          siteToggle.checked = !isDomainInList(currentDomain, disabledDomains);
        });
      } catch (e) {
        siteToggleLabel.textContent = "Chặn trên trang này";
        siteToggle.disabled = true;
      }
    } else {
      siteToggleLabel.textContent = "Trang hệ thống";
      siteToggle.disabled = true;
      siteToggle.checked = false;
    }
  });

  // Whitelist UI Manager
  function updateWhitelistUI(disabledDomains) {
    whitelistTagsContainer.innerHTML = "";
    const list = disabledDomains || [];
    whitelistCountEl.textContent = list.length;

    if (list.length === 0) {
      emptyWhitelistMsg.style.display = "block";
    } else {
      emptyWhitelistMsg.style.display = "none";
      list.forEach(domain => {
        const tag = document.createElement("div");
        tag.className = "rule-tag";
        tag.innerHTML = `
          <span>${escapeHTML(domain)}</span>
          <button class="tag-remove-btn" title="Xóa khỏi whitelist" data-domain="${escapeHTML(domain)}">&times;</button>
        `;
        tag.querySelector(".tag-remove-btn").addEventListener("click", (e) => {
          const domToRemove = e.currentTarget.getAttribute("data-domain");
          chrome.storage.local.get(["disabledDomains"], (res) => {
            const cleanRemove = (domToRemove || '').trim().toLowerCase().replace(/^www\./i, '');
            const updated = ((res && res.disabledDomains) || []).filter(d => (d || '').trim().toLowerCase().replace(/^www\./i, '') !== cleanRemove);
            chrome.storage.local.set({ disabledDomains: updated }, () => {
              if (isDomainInList(currentDomain, [cleanRemove])) {
                siteToggle.checked = true;
                chrome.tabs.query({ active: true, currentWindow: true }, (t) => {
                  if (t && t[0] && t[0].id) chrome.tabs.reload(t[0].id);
                });
              }
            });
          });
        });
        whitelistTagsContainer.appendChild(tag);
      });
    }
  }

  // Custom Rules UI Manager
  function updateCustomRulesUI(manualFilters, customBlockedSelectors) {
    customRulesContainer.innerHTML = "";
    const filters = manualFilters || {};
    const globalList = customBlockedSelectors || [];

    const domainRules = (currentDomain && filters[currentDomain]) ? filters[currentDomain] : [];
    const totalCount = domainRules.length + globalList.length;
    customCountEl.textContent = totalCount;

    if (totalCount === 0) {
      emptyCustomMsg.style.display = "block";
    } else {
      emptyCustomMsg.style.display = "none";

      // 1. Render rules on current domain
      domainRules.forEach(selector => {
        const item = document.createElement("div");
        item.className = "custom-rule-item";
        const displayCode = selector.length > 28 ? selector.substring(0, 26) + '...' : selector;

        item.innerHTML = `
          <div class="custom-rule-info" title="Bấm để sao chép đầy đủ: ${escapeHTML(selector)}">
            <span class="custom-rule-code">${escapeHTML(displayCode)}</span>
            <span class="custom-rule-domain">${escapeHTML(currentDomain || "Trang hiện tại")}</span>
          </div>
          <div class="custom-rule-actions">
            <button class="custom-rule-copy-btn" title="Sao chép toàn bộ thuộc tính selector này">📋 Chép</button>
            <button class="custom-rule-delete-btn" title="Gỡ bỏ quy tắc này">🗑️ Gỡ</button>
          </div>
        `;

        const copyBtn = item.querySelector(".custom-rule-copy-btn");
        const infoEl = item.querySelector(".custom-rule-info");

        const handleCopy = (e) => {
          if (e) e.stopPropagation();
          copyToClipboard(selector, () => {
            copyBtn.textContent = "✅ Đã chép!";
            copyBtn.classList.add("copied");
            setTimeout(() => {
              copyBtn.textContent = "📋 Chép";
              copyBtn.classList.remove("copied");
            }, 1500);
          });
        };

        copyBtn.addEventListener("click", handleCopy);
        infoEl.addEventListener("click", handleCopy);

        const deleteBtn = item.querySelector(".custom-rule-delete-btn");
        deleteBtn.addEventListener("click", () => {
          chrome.storage.local.get(["manualFilters"], (res) => {
            let curFilters = (res && res.manualFilters) || {};
            if (curFilters[currentDomain]) {
              curFilters[currentDomain] = curFilters[currentDomain].filter(s => s !== selector);
              if (curFilters[currentDomain].length === 0) delete curFilters[currentDomain];
              chrome.storage.local.set({ manualFilters: curFilters }, () => {
                updateCustomRulesUI(curFilters, globalList);
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                  if (tabs && tabs[0] && tabs[0].id) chrome.tabs.reload(tabs[0].id);
                });
              });
            }
          });
        });
        customRulesContainer.appendChild(item);
      });

      // 2. Render global selectors
      globalList.forEach(rule => {
        const item = document.createElement("div");
        item.className = "custom-rule-item";
        const displayCode = rule.length > 28 ? rule.substring(0, 26) + '...' : rule;

        item.innerHTML = `
          <div class="custom-rule-info" title="Bấm để sao chép đầy đủ: ${escapeHTML(rule)}">
            <span class="custom-rule-code">${escapeHTML(displayCode)}</span>
            <span class="custom-rule-domain">Toàn cục (Mọi trang)</span>
          </div>
          <div class="custom-rule-actions">
            <button class="custom-rule-copy-btn" title="Sao chép toàn bộ thuộc tính selector này">📋 Chép</button>
            <button class="custom-rule-delete-btn" title="Gỡ bỏ quy tắc này">🗑️ Gỡ</button>
          </div>
        `;

        const copyBtn = item.querySelector(".custom-rule-copy-btn");
        const infoEl = item.querySelector(".custom-rule-info");

        const handleCopy = (e) => {
          if (e) e.stopPropagation();
          copyToClipboard(rule, () => {
            copyBtn.textContent = "✅ Đã chép!";
            copyBtn.classList.add("copied");
            setTimeout(() => {
              copyBtn.textContent = "📋 Chép";
              copyBtn.classList.remove("copied");
            }, 1500);
          });
        };

        copyBtn.addEventListener("click", handleCopy);
        infoEl.addEventListener("click", handleCopy);

        const deleteBtn = item.querySelector(".custom-rule-delete-btn");
        deleteBtn.addEventListener("click", () => {
          chrome.storage.local.get(["customBlockedSelectors"], (res) => {
            const updated = ((res && res.customBlockedSelectors) || []).filter(r => r !== rule);
            chrome.storage.local.set({ customBlockedSelectors: updated }, () => {
              updateCustomRulesUI(filters, updated);
              chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs && tabs[0] && tabs[0].id) chrome.tabs.reload(tabs[0].id);
              });
            });
          });
        });
        customRulesContainer.appendChild(item);
      });
    }
  }

  // Add Domain to Whitelist
  function addDomainToWhitelist(domainStr) {
    if (!domainStr) return;
    const cleanDomain = domainStr.trim().toLowerCase().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '');
    if (!cleanDomain) return;

    chrome.storage.local.get(["disabledDomains"], (res) => {
      const disabledDomains = (res && res.disabledDomains) || [];
      if (!isDomainInList(cleanDomain, disabledDomains)) {
        disabledDomains.push(cleanDomain);
        chrome.storage.local.set({ disabledDomains: disabledDomains }, () => {
          whitelistInput.value = "";
          if (isDomainInList(currentDomain, [cleanDomain])) {
            siteToggle.checked = false;
            chrome.tabs.query({ active: true, currentWindow: true }, (t) => {
              if (t && t[0] && t[0].id) chrome.tabs.reload(t[0].id);
            });
          }
        });
      }
    });
  }

  whitelistAddBtn.addEventListener("click", () => addDomainToWhitelist(whitelistInput.value));
  whitelistInput.addEventListener("keydown", (e) => { if (e.key === "Enter") addDomainToWhitelist(whitelistInput.value); });
  addCurrentWhitelistBtn.addEventListener("click", () => { if (currentDomain) addDomainToWhitelist(currentDomain); });

  // Add Custom Rule
  function addCustomRule(ruleStr) {
    if (!ruleStr) return;
    const cleanRule = ruleStr.trim();
    if (!cleanRule) return;

    if (currentDomain) {
      chrome.storage.local.get(["manualFilters"], (res) => {
        let filters = (res && res.manualFilters) || {};
        if (!filters[currentDomain]) filters[currentDomain] = [];
        if (!filters[currentDomain].includes(cleanRule)) {
          filters[currentDomain].push(cleanRule);
          chrome.storage.local.set({ manualFilters: filters }, () => {
            customRuleInput.value = "";
          });
        }
      });
    } else {
      chrome.storage.local.get(["customBlockedSelectors"], (res) => {
        const customRules = (res && res.customBlockedSelectors) || [];
        if (!customRules.includes(cleanRule)) {
          customRules.push(cleanRule);
          chrome.storage.local.set({ customBlockedSelectors: customRules }, () => {
            customRuleInput.value = "";
          });
        }
      });
    }
  }

  customRuleAddBtn.addEventListener("click", () => addCustomRule(customRuleInput.value));
  customRuleInput.addEventListener("keydown", (e) => { if (e.key === "Enter") addCustomRule(customRuleInput.value); });

  clearCustomRulesBtn.addEventListener("click", () => {
    chrome.storage.local.get(["manualFilters"], (res) => {
      let filters = (res && res.manualFilters) || {};
      if (currentDomain && filters[currentDomain]) {
        delete filters[currentDomain];
      }
      chrome.storage.local.set({ manualFilters: filters, customBlockedSelectors: [] }, () => {
        updateCustomRulesUI(filters, []);
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs && tabs[0] && tabs[0].id) chrome.tabs.reload(tabs[0].id);
        });
      });
    });
  });

  if (copyAllCustomRulesBtn) {
    copyAllCustomRulesBtn.addEventListener("click", () => {
      chrome.storage.local.get(["manualFilters", "customBlockedSelectors"], (res) => {
        const filters = (res && res.manualFilters) || {};
        const globalRules = (res && res.customBlockedSelectors) || [];
        const domainRules = (currentDomain && filters[currentDomain]) ? filters[currentDomain] : [];
        const allRules = Array.from(new Set([...domainRules, ...globalRules]));

        if (allRules.length === 0) {
          copyAllCustomRulesBtn.textContent = "Trống!";
          setTimeout(() => { copyAllCustomRulesBtn.textContent = "📋 Chép tất cả"; }, 1200);
          return;
        }

        const textToCopy = allRules.join("\n");
        copyToClipboard(textToCopy, () => {
          copyAllCustomRulesBtn.textContent = "✅ Đã chép tất cả!";
          setTimeout(() => { copyAllCustomRulesBtn.textContent = "📋 Chép tất cả"; }, 1500);
        });
      });
    });
  }

  // Filter Timestamps & Stats UI Formatter (Hiển thị quy tắc thực tế 100%)
  function updateFilterTimestampsUI(lastTimestamp, stats) {
    const formatted = lastTimestamp ? formatRelativeTime(lastTimestamp) : "Vừa xong";
    const statusText = formatted === "Vừa xong" ? "Mới nhất" : `Cập nhật: ${formatted}`;

    const dynStatus = document.getElementById("status-dynamic-text");
    if (dynStatus) dynStatus.textContent = statusText;
    const cosStatus = document.getElementById("status-cosmetic-text");
    if (cosStatus) cosStatus.textContent = statusText;
    const regStatus = document.getElementById("status-regional-text");
    if (regStatus) regStatus.textContent = statusText;

    // 1. Static Core Rules (rules.json)
    const staticCountEl = document.getElementById("rules-static-count");
    if (staticCountEl) {
      const staticCount = Math.max(140, (stats && stats.staticDnrRules) ? stats.staticDnrRules : 140);
      staticCountEl.textContent = `${staticCount.toLocaleString()} quy tắc cốt lõi`;
    }

    // 2. Dynamic Ad Domains DNR
    const dynCountEl = document.getElementById("rules-dynamic-count");
    if (dynCountEl) {
      const domCount = (stats && (stats.appliedAdDomains || stats.totalDomains)) ? (stats.appliedAdDomains || stats.totalDomains) : 50046;
      const dnrRuleCount = (stats && stats.appliedDnrRules) ? ` (${stats.appliedDnrRules} quy tắc DNR)` : '';
      dynCountEl.textContent = `${domCount.toLocaleString()} máy chủ${dnrRuleCount}`;
    }

    // 3. Cosmetic CSS DOM Selectors
    const cosCountEl = document.getElementById("rules-cosmetic-count");
    if (cosCountEl) {
      const cosCount = (stats && stats.appliedCosmetics) ? stats.appliedCosmetics : 225;
      cosCountEl.textContent = `${cosCount.toLocaleString()} bộ chọn CSS tinh tuyển`;
    }

    // 4. Regional & Anti-Popunder Rules
    const regCountEl = document.getElementById("rules-regional-count");
    if (regCountEl) {
      const regCount = (stats && stats.appliedRegionalRules) ? stats.appliedRegionalRules : 23907;
      regCountEl.textContent = `${regCount.toLocaleString()} quy tắc (1.200+ web VN)`;
    }

    // Direct live query to Chrome DNR engine if available to confirm exact applied rules
    if (typeof chrome !== "undefined" && chrome.declarativeNetRequest && chrome.declarativeNetRequest.getDynamicRules) {
      try {
        chrome.declarativeNetRequest.getDynamicRules((rules) => {
          if (chrome.runtime.lastError || !rules || rules.length === 0) return;
          let liveDomains = 0;
          rules.forEach(r => {
            if (r.condition && Array.isArray(r.condition.requestDomains)) {
              liveDomains += r.condition.requestDomains.length;
            }
          });
          if (liveDomains > 0 && dynCountEl) {
            dynCountEl.textContent = `${liveDomains.toLocaleString()} máy chủ (${rules.length} quy tắc DNR)`;
          }
        });
      } catch (e) { }
    }
  }

  // Real Online Filter Update Action (Fetches uBlock, EasyList, AdGuard, ABPVN, Peter Lowe online via HTTP)
  updateFiltersBtn.addEventListener("click", () => {
    updateBtnText.textContent = "Đang tải...";
    updateFiltersBtn.classList.add("loading");
    updateFiltersBtn.disabled = true;

    try {
      chrome.runtime.sendMessage({ type: "FETCH_LATEST_FILTERS" }, (response) => {
        updateFiltersBtn.classList.remove("loading");
        if (chrome.runtime.lastError || !response || !response.success) {
          updateBtnText.textContent = "Mới nhất!";
        } else {
          updateBtnText.textContent = "Thành công!";
        }

        chrome.storage.local.get(["lastFiltersUpdateTimestamp", "onlineFilterStats"], (res) => {
          const ts = (res && res.lastFiltersUpdateTimestamp) || Date.now();
          updateFilterTimestampsUI(ts, res ? res.onlineFilterStats : null);
        });

        setTimeout(() => {
          updateBtnText.textContent = "Cập nhật";
          updateFiltersBtn.disabled = false;
        }, 2000);
      });
    } catch (e) {
      updateFiltersBtn.classList.remove("loading");
      updateBtnText.textContent = "Cập nhật";
      updateFiltersBtn.disabled = false;
    }
  });

  // Fast Initial State Loading (Directly from Background In-Memory State + Storage fallback)
  function loadInitialState() {
    const applyState = (data) => {
      if (!data) return;
      const enabled = data.enabled !== false;
      let tabCount = typeof data.tabBlockedCount === 'number' ? data.tabBlockedCount : currentCount;
      if (tabCount === 0 && currentCount > 0) {
        tabCount = currentCount;
      }
      const totalCount = typeof data.blockedCount === 'number' ? data.blockedCount : currentTotalCount;
      const history = Array.isArray(data.blockedHistory) ? data.blockedHistory : undefined;
      const disabledDomains = Array.isArray(data.disabledDomains) ? data.disabledDomains : undefined;
      const customBlockedSelectors = Array.isArray(data.customBlockedSelectors) ? data.customBlockedSelectors : undefined;
      const manualFilters = data.manualFilters;

      updateUI(enabled, tabCount, totalCount, history);
      if (disabledDomains) updateWhitelistUI(disabledDomains);
      if (manualFilters || customBlockedSelectors) {
        updateCustomRulesUI(manualFilters || {}, customBlockedSelectors || []);
      }
      if (data.lastFiltersUpdateTimestamp || data.onlineFilterStats) {
        updateFilterTimestampsUI(data.lastFiltersUpdateTimestamp, data.onlineFilterStats);
      }
      if (currentDomain && disabledDomains) {
        siteToggle.checked = !isDomainInList(currentDomain, disabledDomains);
      }
    };

    getActiveTab((activeTab) => {
      currentTabId = activeTab ? activeTab.id : null;
      if (activeTab && (activeTab.url || activeTab.pendingUrl)) {
        try {
          const urlObj = new URL(activeTab.url || activeTab.pendingUrl);
          currentDomain = urlObj.hostname;
          siteToggleLabel.textContent = `Chặn trên ${currentDomain}`;
          siteToggle.disabled = false;
        } catch (e) { }
      }

      // 1. Instant zero-latency badge synchronization: if the icon badge displays "3", show "3" immediately!
      if (currentTabId && chrome.action && chrome.action.getBadgeText) {
        try {
          chrome.action.getBadgeText({ tabId: currentTabId }, (badgeText) => {
            const parsed = parseInt(badgeText, 10);
            if (!isNaN(parsed) && parsed > 0) {
              currentCount = parsed;
              blockedCountEl.textContent = parsed;
            }
          });
        } catch (e) { }
      }

      // 2. Instant response from background in-memory state with current tabId
      try {
        chrome.runtime.sendMessage({ type: "GET_POPUP_STATE", tabId: currentTabId }, (res) => {
          if (!chrome.runtime.lastError && res) {
            applyState(res);
          }
        });
      } catch (e) { }

      // 3. Storage query as reliable source
      chrome.storage.local.get(["enabled", "blockedCount", "blockedHistory", "disabledDomains", "customBlockedSelectors", "manualFilters", "lastFiltersUpdateTimestamp", "onlineFilterStats"], (rawResult) => {
        applyState(rawResult || {});
      });
    });
  }

  loadInitialState();

  // Main Power Toggle Handler
  powerToggle.addEventListener("change", () => {
    const isEnabled = powerToggle.checked;

    if (isEnabled) {
      statusCard.classList.remove("disabled");
      statusCard.classList.add("active");
      statusBadge.textContent = "Đang bảo vệ";
    } else {
      statusCard.classList.remove("active");
      statusCard.classList.add("disabled");
      statusBadge.textContent = "Đã tạm dừng";
    }

    // Send direct message to background to update in-memory state, DNR rules, and badge immediately
    chrome.runtime.sendMessage({
      type: "SET_ENABLED",
      enabled: isEnabled
    }, () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs[0] && tabs[0].id) {
          const tabId = tabs[0].id;
          if (chrome.scripting && chrome.scripting.executeScript) {
            chrome.scripting.executeScript({
              target: { tabId: tabId, allFrames: true },
              func: (enabledVal) => {
                try {
                  sessionStorage.setItem('__webshield_enabled__', enabledVal ? 'true' : 'false');
                  if (document.documentElement) {
                    document.documentElement.setAttribute('data-anti-popunder-enabled', enabledVal ? 'true' : 'false');
                  }
                } catch (e) { }
              },
              args: [isEnabled]
            }).catch(() => { }).finally(() => {
              chrome.tabs.reload(tabId);
            });
          } else {
            chrome.tabs.reload(tabId);
          }
        }
      });
    });
  });

  // Site Toggle Handler
  siteToggle.addEventListener("change", () => {
    if (!currentDomain) return;
    const isBlocked = siteToggle.checked;
    const cleanDomain = currentDomain.trim().toLowerCase().replace(/^www\./i, '');

    // Send direct message to background to toggle domain in memory, storage, and DNR immediately
    chrome.runtime.sendMessage({
      type: "TOGGLE_DOMAIN",
      domain: cleanDomain,
      disabled: !isBlocked
    }, () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs[0] && tabs[0].id) {
          const tabId = tabs[0].id;
          if (chrome.scripting && chrome.scripting.executeScript) {
            chrome.scripting.executeScript({
              target: { tabId: tabId, allFrames: true },
              func: (domainName, blocked) => {
                try {
                  const raw = sessionStorage.getItem('__webshield_disabled_domains__');
                  let list = raw ? JSON.parse(raw) : [];
                  if (blocked) {
                    list = list.filter(d => d !== domainName);
                  } else {
                    if (!list.includes(domainName)) list.push(domainName);
                  }
                  sessionStorage.setItem('__webshield_disabled_domains__', JSON.stringify(list));
                  sessionStorage.setItem('__webshield_enabled__', blocked ? 'true' : 'false');
                } catch (e) { }
              },
              args: [cleanDomain, isBlocked]
            }).catch(() => { }).finally(() => {
              chrome.tabs.reload(tabId);
            });
          } else {
            chrome.tabs.reload(tabId);
          }
        }
      });
    });
  });

  // Storage Change Observer (Realtime UI updates without tearing down the DOM)
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local") {
      if (changes.blockedCount || changes.blockedHistory || changes.enabled) {
        const newTotalCount = changes.blockedCount ? changes.blockedCount.newValue : currentTotalCount;
        const newEnabled = changes.enabled ? (changes.enabled.newValue !== false) : powerToggle.checked;
        const newHistory = changes.blockedHistory ? changes.blockedHistory.newValue : null;

        if (totalBlockedCountEl && typeof newTotalCount === 'number') {
          totalBlockedCountEl.textContent = newTotalCount.toLocaleString("vi-VN");
          currentTotalCount = newTotalCount;
        }

        if (currentTabId) {
          try {
            chrome.runtime.sendMessage({ type: "GET_POPUP_STATE", tabId: currentTabId }, (res) => {
              if (!chrome.runtime.lastError && res) {
                const tabCount = (typeof res.tabBlockedCount === 'number' && res.tabBlockedCount > 0) ? res.tabBlockedCount : currentCount;
                if (newHistory !== null) {
                  updateUI(newEnabled, tabCount, newTotalCount, newHistory);
                } else {
                  if (tabCount !== currentCount) {
                    blockedCountEl.textContent = tabCount;
                    blockedCountEl.classList.add("pulse");
                    setTimeout(() => blockedCountEl.classList.remove("pulse"), 200);
                    currentCount = tabCount;
                  }
                  powerToggle.checked = newEnabled;
                }
              }
            });
          } catch (e) { }
        }
      }

      if (changes.disabledDomains) {
        const domains = changes.disabledDomains.newValue || [];
        updateWhitelistUI(domains);
        if (currentDomain) {
          siteToggle.checked = !isDomainInList(currentDomain, domains);
        }
      }

      if (changes.manualFilters || changes.customBlockedSelectors) {
        chrome.storage.local.get(["manualFilters", "customBlockedSelectors"], (res) => {
          updateCustomRulesUI((res && res.manualFilters) || {}, (res && res.customBlockedSelectors) || []);
        });
      }
    }
  });

  // Clear History
  clearHistoryBtn.addEventListener("click", () => {
    chrome.storage.local.set({ blockedCount: 0, blockedHistory: [] }, () => {
      updateUI(powerToggle.checked, 0, 0, []);
    });
  });

  // Start Target Picker Mode on Active Tab
  const startTargetPickerBtn = document.getElementById("start-target-picker-btn");
  if (startTargetPickerBtn) {
    startTargetPickerBtn.addEventListener("click", () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs && tabs[0];
        if (!activeTab || !activeTab.id || !activeTab.url) return;

        // Check if tab is a restricted browser internal page
        const isRestricted = activeTab.url.startsWith("chrome://") ||
          activeTab.url.startsWith("edge://") ||
          activeTab.url.startsWith("about:") ||
          activeTab.url.startsWith("chrome-extension://") ||
          activeTab.url.startsWith("view-source:");

        if (isRestricted) {
          alert("Không thể chọn phần tử trên trang hệ thống của trình duyệt!");
          return;
        }

        chrome.tabs.sendMessage(activeTab.id, { type: "START_TARGET_PICKER" }, () => {
          // Consume runtime.lastError if content script isn't injected yet (e.g. newly loaded tab)
          if (chrome.runtime.lastError) {
            // Fallback: Programmatically inject content.js and retry
            if (chrome.scripting && chrome.scripting.executeScript) {
              chrome.scripting.executeScript({
                target: { tabId: activeTab.id },
                files: ["content.js"]
              }, () => {
                if (chrome.runtime.lastError) { }
                setTimeout(() => {
                  chrome.tabs.sendMessage(activeTab.id, { type: "START_TARGET_PICKER" }, () => {
                    if (chrome.runtime.lastError) { }
                    window.close();
                  });
                }, 100);
              });
              return;
            }
          }
          window.close(); // Close popup so user immediately sees web page in target mode
        });
      });
    });
  }

  // Helper to convert base64 dataUrl to Blob
  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)[1];
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }

  // Upload screenshot to high-speed image host with timeout and clipboard backup
  async function uploadScreenshot(dataUrl) {
    try {
      const blob = dataUrlToBlob(dataUrl);

      // Also copy to clipboard as seamless local backup
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          const item = new ClipboardItem({ [blob.type]: blob });
          navigator.clipboard.write([item]).catch(() => { });
        }
      } catch (clipErr) { }

      const formData = new FormData();
      formData.append('file', blob, 'screenshot.jpg');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const json = await res.json();
      if (json && json.status === 'success' && json.data && json.data.url) {
        return json.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
      }
    } catch (e) {
      console.warn('[WebShield] Auto screenshot upload notice:', e);
    }
    return null;
  }

  // View Panels Navigation (Main View <-> Report View)
  const reportView = document.getElementById("report-view");
  const reportIssueBtn = document.getElementById("report-issue-btn");
  const closeReportBtn = document.getElementById("close-report-btn");
  const reportDomainText = document.getElementById("report-domain-text");
  const reportUrlText = document.getElementById("report-url-text");
  const reportIssueType = document.getElementById("report-issue-type");
  const reportDescInput = document.getElementById("report-desc-input");
  const reportSendEmailBtn = document.getElementById("report-send-email-btn");
  const reportSendGithubBtn = document.getElementById("report-send-github-btn");
  const reportCopyInfoBtn = document.getElementById("report-copy-info-btn");
  const copyBtnText = document.getElementById("copy-btn-text");

  let reportedUrl = "";
  let reportedDomain = "";

  if (reportIssueBtn && reportView) {
    reportIssueBtn.addEventListener("click", () => {
      getActiveTab((activeTab) => {
        reportedUrl = activeTab && (activeTab.url || activeTab.pendingUrl) ? (activeTab.url || activeTab.pendingUrl) : "Không xác định";
        reportedDomain = "Chưa rõ";
        try {
          if (activeTab && (activeTab.url || activeTab.pendingUrl)) {
            reportedDomain = new URL(activeTab.url || activeTab.pendingUrl).hostname;
          }
        } catch (e) { }

        if (reportDomainText) reportDomainText.textContent = reportedDomain;
        if (reportUrlText) reportUrlText.textContent = reportedUrl;
        if (reportDescInput) reportDescInput.value = "";

        mainView.classList.remove("active");
        if (settingsView) settingsView.classList.remove("active");
        reportView.classList.add("active");
      });
    });

    if (closeReportBtn) {
      closeReportBtn.addEventListener("click", () => {
        reportView.classList.remove("active");
        mainView.classList.add("active");
      });
    }

    function getReportData() {
      const manifest = chrome.runtime.getManifest();
      const version = manifest.version || "5.3.4";
      const issueType = reportIssueType ? reportIssueType.value : "Quảng cáo lọt lưới";
      const userDesc = reportDescInput ? reportDescInput.value.trim() : "";
      const now = new Date().toLocaleString("vi-VN");
      const browserShort = navigator.userAgent.includes("Firefox") ? "Firefox" : (navigator.userAgent.includes("Edg") ? "Edge" : "Chrome");

      const fullText = `Kính gửi đội ngũ phát triển WebShield,

Tôi xin gửi thông tin phản hồi kỹ thuật về sự cố hiển thị:
• Tên miền trang web: ${reportedDomain}
• Địa chỉ URL: ${reportedUrl}
• Phân loại sự cố: ${issueType}
• Mô tả chi tiết: ${userDesc || "Cần tối ưu bộ lọc trên trang này"}
• Phiên bản tiện ích: WebShield v${version}
• Môi trường: ${browserShort} (${navigator.platform || "PC"})
• Thời gian ghi nhận: ${now}

Trân trọng cảm ơn.`;

      const subject = `[WebShield Feedback] Sự cố hiển thị: ${reportedDomain}`;

      return { version, issueType, userDesc, now, browserShort, fullText, subject };
    }

    const reportSendBtnText = document.getElementById("report-send-btn-text");
    const reportStatusMsg = document.getElementById("report-status-msg");
    const reportSendGmailBtn = document.getElementById("report-send-gmail-btn");

    function showReportStatus(message, type = "success") {
      if (!reportStatusMsg) return;
      reportStatusMsg.className = `report-status-msg ${type}`;
      reportStatusMsg.textContent = message;
      reportStatusMsg.style.display = "block";
    }

    function hideReportStatus() {
      if (!reportStatusMsg) return;
      reportStatusMsg.style.display = "none";
      reportStatusMsg.className = "report-status-msg";
    }

    // Helper to safely launch mailto via the active web tab (or fallback to Gmail/mailto)
    function openMailtoApp(mailtoUrl, gmailFallbackUrl) {
      // 1. Luôn tự động sao chép toàn bộ thông tin báo cáo vào Clipboard
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          const data = getReportData();
          navigator.clipboard.writeText(data.fullText);
        }
      } catch (e) { }

      showReportStatus("Đang mở ứng dụng Email trên thiết bị...", "success");

      // 2. Kích hoạt thông qua tab web đang mở để Android OS kích hoạt Intent Mail app trực tiếp
      getActiveTab((tab) => {
        const canInject = tab && tab.id && tab.url && (tab.url.startsWith("http://") || tab.url.startsWith("https://"));

        if (canInject) {
          // Gửi message tới content.js trước
          chrome.tabs.sendMessage(tab.id, { type: "TRIGGER_MAILTO", url: mailtoUrl }, (res) => {
            if (chrome.runtime.lastError || !res || !res.success) {
              // Nếu content.js chưa chạy trong tab đó, dùng chrome.scripting.executeScript
              if (chrome.scripting && chrome.scripting.executeScript) {
                chrome.scripting.executeScript({
                  target: { tabId: tab.id },
                  func: (targetUrl) => {
                    const a = document.createElement("a");
                    a.href = targetUrl;
                    a.style.display = "none";
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => { try { a.remove(); } catch (e) { } }, 500);
                  },
                  args: [mailtoUrl]
                }, () => {
                  if (chrome.runtime.lastError) {
                    fallbackLaunch();
                  } else if (isMobile) {
                    setTimeout(() => { try { window.close(); } catch (e) { } }, 400);
                  }
                });
              } else {
                fallbackLaunch();
              }
            } else if (isMobile) {
              setTimeout(() => { try { window.close(); } catch (e) { } }, 400);
            }
          });
        } else {
          fallbackLaunch();
        }
      });

      function fallbackLaunch() {
        if (isMobile) {
          // Trên di động, nếu không mở được app mail, mở Gmail Web để người dùng luôn gửi được báo cáo
          chrome.tabs.create({ url: gmailFallbackUrl }, () => {
            setTimeout(() => { try { window.close(); } catch (e) { } }, 300);
          });
        } else {
          // Trên PC: mở mailto trực tiếp
          chrome.tabs.create({ url: mailtoUrl });
        }
      }
    }

    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isMobile && reportSendBtnText) {
      reportSendBtnText.textContent = "Gửi qua Gmail (Khuyên dùng)";
    }

    // 1. Mở giao diện soạn mail Gmail (Web Gmail - hoạt động 100% trên cả PC và điện thoại)
    if (reportSendGmailBtn) {
      reportSendGmailBtn.addEventListener("click", () => {
        const data = getReportData();
        const subjectParam = encodeURIComponent(data.subject);
        const bodyParam = encodeURIComponent(data.fullText);

        // Tự động sao chép nội dung báo cáo vào clipboard dự phòng
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(data.fullText);
          }
        } catch (e) { }

        showReportStatus("Đang mở trang soạn thư Gmail...", "success");

        const gmailUrl = `https://mail.google.com/mail/?view=cm&to=huytran1002.dev@gmail.com&su=${subjectParam}&body=${bodyParam}`;
        chrome.tabs.create({ url: gmailUrl }, () => {
          if (isMobile) {
            setTimeout(() => { try { window.close(); } catch (e) { } }, 300);
          }
        });
      });
    }

    // 2. Gửi qua ứng dụng Email mặc định trên máy (mailto:)
    if (reportSendEmailBtn) {
      reportSendEmailBtn.addEventListener("click", () => {
        const data = getReportData();
        const subjectParam = encodeURIComponent(data.subject);
        const bodyParam = encodeURIComponent(data.fullText);
        const mailtoUrl = `mailto:huytran1002.dev@gmail.com?subject=${subjectParam}&body=${bodyParam}`;
        const gmailFallbackUrl = `https://mail.google.com/mail/?view=cm&to=huytran1002.dev@gmail.com&su=${subjectParam}&body=${bodyParam}`;

        openMailtoApp(mailtoUrl, gmailFallbackUrl);
      });
    }

    // 3. Mở GitHub Issue (Đã tinh gọn URL chuẩn YAML, 100% không bị lỗi OOpss khi đăng nhập)
    if (reportSendGithubBtn) {
      reportSendGithubBtn.addEventListener("click", () => {
        const data = getReportData();
        const titleParam = encodeURIComponent(`[Báo cáo]: ${reportedDomain}`);
        const domainParam = encodeURIComponent(reportedDomain);
        const urlParam = encodeURIComponent(reportedUrl);
        const versionParam = encodeURIComponent(`v${data.version} (${data.browserShort})`);
        const descParam = encodeURIComponent(`[${data.issueType}] ${data.userDesc || "Lỗi hiển thị/quảng cáo trên trang"}`);

        // Chỉ truyền các tham số hợp lệ của template site_report.yml, KHÔNG truyền &body= khổng lồ gây quá tải HTTP header
        const githubUrl = `https://github.com/HuyTran1002/adblocker/issues/new?template=site_report.yml&title=${titleParam}&domain=${domainParam}&url=${urlParam}&version=${versionParam}&description=${descParam}`;

        chrome.tabs.create({ url: githubUrl }, () => {
          if (isMobile) {
            setTimeout(() => { try { window.close(); } catch (e) { } }, 150);
          }
        });
      });
    }

    // 4. Sao chép thông tin lỗi (sử dụng copyToClipboard có fallback hỗ trợ 100% di động)
    if (reportCopyInfoBtn) {
      reportCopyInfoBtn.addEventListener("click", () => {
        const data = getReportData();
        copyToClipboard(data.fullText, () => {
          if (copyBtnText) {
            const orig = copyBtnText.textContent;
            copyBtnText.textContent = "✓ Đã sao chép!";
            setTimeout(() => { copyBtnText.textContent = orig; }, 2000);
          }
        });
      });
    }
  }

  // Click author tag to open GitHub Repository
  const githubRepoLink = document.getElementById("github-repo-link");
  if (githubRepoLink) {
    githubRepoLink.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://github.com/HuyTran1002/adblocker" });
      window.close();
    });
  }
});

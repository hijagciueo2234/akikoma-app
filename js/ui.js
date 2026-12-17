/* ============================================================================
   空きコマッチング — UI Renderers, Swipe Physics & Modal Sheets
   ============================================================================ */

window.AkikomaUI = (function (Data, Logic) {
  let toastTimer = null;
  let activeChatUserId = null;
  let activeDrag = null; // Prevents duplicate document listeners across card renders
  let listenersBound = false;

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>'"]/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;"
    }[ch] || ch));
  }

  function showToast(msg) {
    const el = document.getElementById("toast-bar");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function initStaticGraphics() {
    const startSlot = document.getElementById("start-mascot-slot");
    const authSlot = document.getElementById("auth-mascot-slot");
    const onbTtSlot = document.getElementById("onb-tt-mascot");
    const headSlot = document.getElementById("header-mascot");
    const matchSlot = document.getElementById("match-success-mascot");

    if (startSlot) startSlot.innerHTML = Data.getMascotSVG(94);
    if (authSlot) authSlot.innerHTML = Data.getMascotSVG(74);
    if (onbTtSlot) onbTtSlot.innerHTML = Data.getMascotSVG(36);
    if (headSlot) headSlot.innerHTML = Data.getMascotSVG(34);
    if (matchSlot) matchSlot.innerHTML = Data.getMascotSVG(62);

    // Populate department dropdowns cleanly once
    const deptOpts = `<option value="">選択してください</option>` +
      Data.DEPARTMENTS.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");
    const filterDeptOpts = `<option value="">すべての学部</option>` +
      Data.DEPARTMENTS.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");

    const onbDept = document.getElementById("onb-dept");
    const filtDept = document.getElementById("filter-dept");
    if (onbDept) onbDept.innerHTML = deptOpts;
    if (filtDept) filtDept.innerHTML = filterDeptOpts;
  }

  /* --------------------------------------------------------------------------
     Screen & Header Management
     -------------------------------------------------------------------------- */
  function showScreen(screenKey) {
    Logic.state.screen = screenKey;
    Logic.saveState();

    document.getElementById("view-start").classList.toggle("hidden", screenKey !== "start");
    document.getElementById("view-auth").classList.toggle("hidden", screenKey !== "auth");
    document.getElementById("view-onboarding-profile").classList.toggle("hidden", screenKey !== "onb-profile");
    document.getElementById("view-onboarding-timetable").classList.toggle("hidden", screenKey !== "onb-timetable");
    document.getElementById("app-shell").classList.toggle("hidden", screenKey !== "app");

    // Deco blobs appear everywhere except full classroom splash
    document.getElementById("global-deco-layer").classList.toggle("hidden", screenKey === "start");

    if (screenKey === "onb-profile") {
      syncOnboardingProfileInputs();
    } else if (screenKey === "onb-timetable") {
      renderTimetableGrid("onb-timetable-body", "onb-free-count-chip", "btn-onb-semester");
    } else if (screenKey === "app") {
      switchNavTab(Logic.state.activeNav || "recommend");
    }
  }

  function syncOnboardingProfileInputs() {
    const u = Logic.state.currentUser;
    document.getElementById("onb-detected-uni").textContent =
      u.university ? `自動判別された大学: 🏫 ${u.university}` : "";
    document.getElementById("onb-avatar-preview").src = u.avatar || Data.ANONYMOUS_AVATARS[0];
    document.getElementById("onb-name").value = u.name || "";
    document.getElementById("onb-name-count").textContent = (u.name || "").length;
    document.getElementById("onb-dept").value = u.department || "";
    document.getElementById("onb-grade").value = u.grade || "";
    document.getElementById("onb-gender").value = u.gender || "回答しない";
    document.getElementById("onb-hobbies").value = u.hobbies || "";
    document.getElementById("onb-bio").value = u.bio || "";
    document.getElementById("onb-bio-count").textContent = (u.bio || "").length;
    document.getElementById("onb-prof-error").textContent = "";
  }

  function updateHeaderAndBadges() {
    const state = Logic.state;
    const isUrgent = state.currentUser.isImmediate;

    // Header Urgent Quick Toggle Pill
    const pill = document.getElementById("btn-header-urgent-pill");
    const pillText = document.getElementById("header-urgent-text");
    if (pill && pillText) {
      pill.classList.toggle("is-on", isUrgent);
      pillText.textContent = isUrgent ? "今日会えるON" : "通常モード";
    }

    // Header right icon adapts contextually: Filter on Recommend/Matching, Settings on MyPage
    const rightBtn = document.getElementById("btn-header-right");
    if (rightBtn) {
      if (state.activeNav === "recommend" || state.activeNav === "matching") {
        rightBtn.innerHTML = `<span aria-hidden="true">🔍</span><span>条件フィルター</span>`;
        rightBtn.classList.add("filter-button");
        rightBtn.title = "条件フィルター";
      } else {
        rightBtn.textContent = "⚙️";
        rightBtn.classList.remove("filter-button");
        rightBtn.title = "設定・ログアウト";
      }
    }

    // Nav Badges (Slide 33 通知数表示)
    const unread = Logic.getTotalUnreadCount();
    const chatBadge = document.getElementById("nav-badge-chat");
    if (chatBadge) {
      chatBadge.textContent = unread > 99 ? "99+" : String(unread);
      chatBadge.classList.toggle("hidden", unread <= 0);
    }

    const matchedCount = Object.keys(state.matchedUsers || {}).filter(id => !Logic.getBlockedSet().has(id)).length;
    const matchBadge = document.getElementById("nav-badge-matching");
    if (matchBadge) {
      matchBadge.textContent = String(matchedCount);
      matchBadge.classList.toggle("hidden", matchedCount <= 0);
    }
  }

  function switchNavTab(navKey) {
    Logic.state.activeNav = navKey;
    Logic.saveState();

    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-nav") === navKey);
    });

    const titles = {
      recommend: "おすすめ",
      matching: "マッチング一覧",
      timetable: "空きコマを設定",
      chat: "チャット",
      profile: "マイページ"
    };
    document.getElementById("header-title-text").textContent = titles[navKey] || "空きコマッチング";

    document.getElementById("matching-subtabs").classList.toggle("hidden", navKey !== "matching");
    document.getElementById("mypage-subtabs").classList.toggle("hidden", navKey !== "profile");

    ["recommend", "matching", "timetable", "chat", "profile"].forEach(k => {
      document.getElementById(`tab-${k}`).classList.toggle("hidden", navKey !== k);
    });

    // Close chat detail if switching away from chat
    if (navKey !== "chat") {
      document.getElementById("chat-room-overlay").classList.add("hidden");
    }

    updateHeaderAndBadges();

    if (navKey === "recommend") {
      renderFilterBanner();
      renderSwipeDeck();
    } else if (navKey === "matching") {
      switchMatchingSubTab(Logic.state.matchingSubTab || "matched");
    } else if (navKey === "timetable") {
      renderTimetableGrid("main-timetable-body", "main-free-count-chip", "btn-main-semester");
    } else if (navKey === "chat") {
      renderChatList();
    } else if (navKey === "profile") {
      switchMyPageSubTab(Logic.state.mypageSubTab || "profile");
    }
  }

  function switchMatchingSubTab(subKey) {
    Logic.state.matchingSubTab = subKey;
    Logic.saveState();

    document.querySelectorAll("#matching-subtabs .sub-tab-btn").forEach(b => {
      b.classList.toggle("active", b.getAttribute("data-subtab") === subKey);
    });
    document.getElementById("subview-matched").classList.toggle("hidden", subKey !== "matched");
    document.getElementById("subview-unmatched").classList.toggle("hidden", subKey !== "unmatched");
    document.getElementById("subview-urgent").classList.toggle("hidden", subKey !== "urgent");

    if (subKey === "matched") renderMatchedList();
    else if (subKey === "unmatched") renderUnmatchedList();
    else if (subKey === "urgent") renderUrgentList();
  }

  function switchMyPageSubTab(subKey) {
    Logic.state.mypageSubTab = subKey;
    Logic.saveState();

    document.querySelectorAll("#mypage-subtabs .sub-tab-btn").forEach(b => {
      b.classList.toggle("active", b.getAttribute("data-mpsub") === subKey);
    });
    document.getElementById("mp-sub-profile").classList.toggle("hidden", subKey !== "profile");
    document.getElementById("mp-sub-friends").classList.toggle("hidden", subKey !== "friends");
    document.getElementById("mp-sub-blocked").classList.toggle("hidden", subKey !== "blocked");

    if (subKey === "profile") renderMyPageProfile();
    else if (subKey === "friends") renderFriendsList();
    else if (subKey === "blocked") renderBlockedList();
  }

  /* --------------------------------------------------------------------------
     Shared Timetable Renderer (Figma Frame 6 & 15)
     -------------------------------------------------------------------------- */
  function renderTimetableGrid(tbodyId, freeChipId, semesterBtnId) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = "";

    const semLabel = Logic.getSemesterLabel();
    const semBtn = document.getElementById(semesterBtnId);
    if (semBtn) semBtn.textContent = `学期切替: ${semLabel}`;

    const tt = Logic.getMyTimetable();
    let validFreeCount = 0;
    const analyzedByDay = {};
    Data.DAYS.forEach(d => {
      analyzedByDay[d.key] = Logic.analyzeDaySlots(d.key, tt);
    });

    // Rows 1-6限
    Data.PERIODS.filter(p => p.key !== "remote").forEach(p => {
      const tr = document.createElement("tr");
      const thTd = document.createElement("td");
      thTd.className = "tt-period-cell";
      thTd.innerHTML = `<span class="tt-period-num">${p.label}</span>${escapeHtml(p.time).replace("\n", "<br>")}`;
      tr.appendChild(thTd);

      Data.DAYS.forEach(d => {
        const cellData = analyzedByDay[d.key].find(item => item.period === p.key);
        const key = Logic.slotKey(d.key, p.key);
        const td = document.createElement("td");
        td.className = "tt-slot-cell";
        if (tbodyId === "onb-timetable-body") {
          td.setAttribute("role", "button");
          td.setAttribute("tabindex", "0");
          td.setAttribute("aria-label", `${Logic.slotLabel(key)}を空きコマとして選択`);
        }

        if (cellData.status === "in_person") {
          const colorIdx = cellData.color != null ? cellData.color : (p.key + d.label.charCodeAt(0)) % 5;
          td.classList.add(`pastel-${colorIdx}`);
          td.innerHTML = `<div style="font-weight:700;">${escapeHtml(cellData.name)}</div>` +
            (cellData.room ? `<span class="slot-badge-tag">${escapeHtml(cellData.room)}</span>` : "");
        } else if (cellData.status === "club") {
          td.classList.add("pastel-club");
          td.innerHTML = `<div style="font-weight:700;">🏀 ${escapeHtml(cellData.name)}</div><span class="slot-badge-tag">活動</span>`;
        } else if (cellData.status === "remote") {
          td.classList.add("pastel-remote");
          td.innerHTML = `<div style="font-weight:700;">💻 ${escapeHtml(cellData.name)}</div><span class="slot-badge-tag">遠隔</span>`;
        } else if (cellData.status === "valid_free") {
          validFreeCount++;
          td.classList.add("slot-empty-valid");
          td.innerHTML = `＋<br>空き<div style="font-size:0.55rem;">🟢 有効</div>`;
        } else if (cellData.status === "remote_gap") {
          td.classList.add("slot-empty-remote-gap");
          td.innerHTML = `💻<br>遠隔間<div style="font-size:0.52rem;">対象外</div>`;
        } else {
          td.classList.add("slot-empty-out");
          td.innerHTML = tbodyId === "onb-timetable-body"
            ? `＋<br><span style="font-size:0.56rem;">選択</span>`
            : `＋<br><span style="font-size:0.56rem;">空き</span><div style="font-size:0.5rem;">${escapeHtml(cellData.reason)}</div>`;
        }

        td.addEventListener("click", () => {
          if (tbodyId === "onb-timetable-body") {
            const nextType = cellData.status === "valid_free" && cellData.type === "free"
              ? "empty"
              : "free";
            Logic.setSlot(key, { type: nextType });
            renderTimetableGrid(tbodyId, freeChipId, semesterBtnId);
            return;
          }
          openSlotEditorModal(key, cellData);
        });
        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    if (tbodyId !== "onb-timetable-body") {
      // Remote / On-demand Row (遠隔講義管理)
      const trRem = document.createElement("tr");
      const tdRemLbl = document.createElement("td");
      tdRemLbl.className = "tt-period-cell";
      tdRemLbl.innerHTML = `<span class="tt-period-num" style="font-size:0.74rem;">遠隔</span>オンデ<br>マンド`;
      trRem.appendChild(tdRemLbl);

      Data.DAYS.forEach(d => {
        const key = Logic.slotKey(d.key, "remote");
        const entry = tt[key] || { type: "empty", name: "" };
        const td = document.createElement("td");
        td.className = "tt-slot-cell";
        if (entry.type !== "empty" && entry.name) {
          td.classList.add("pastel-remote");
          td.innerHTML = `<div style="font-weight:700;">💻 ${escapeHtml(entry.name)}</div>`;
        } else {
          td.classList.add("slot-empty-out");
          td.innerHTML = `<span style="font-size:0.65rem;">＋ OD</span>`;
        }
        td.addEventListener("click", () => openSlotEditorModal(key, entry));
        trRem.appendChild(td);
      });
      tbody.appendChild(trRem);
    }

    const chip = document.getElementById(freeChipId);
    if (chip) {
      if (tbodyId === "onb-timetable-body") {
        const selectedSlots = Logic.getMyFreeSlots();
        const matchingUsers = Logic.countUsersSharingSlots(selectedSlots);
        chip.textContent = `🟢 空きコマ: ${validFreeCount}枠 / 同じ空きコマ: ${matchingUsers}人`;
      } else {
        chip.textContent = `🟢 空きコマ: ${validFreeCount}枠`;
      }
    }

    if (tbodyId === "onb-timetable-body") {
      const finishButton = document.getElementById("btn-onb-tt-finish");
      if (finishButton) {
        finishButton.disabled = validFreeCount === 0;
        finishButton.textContent = validFreeCount === 0
          ? "空きコマを1つ以上選択してください"
          : `${validFreeCount}枠を決定して次へ`;
      }
    }
  }

  let editingSlotKey = null;

  function openSlotEditorModal(key, currentData) {
    editingSlotKey = key;
    document.getElementById("slot-modal-title").textContent = `${Logic.slotLabel(key)} の編集`;

    const isRemoteRow = key.endsWith("-remote");
    const typeVal = isRemoteRow && (!currentData || currentData.type === "empty")
      ? "remote"
      : (currentData && currentData.type) || "in_person";

    const radio = document.querySelector(`input[name="slot-type"][value="${typeVal}"]`);
    if (radio) radio.checked = true;

    document.getElementById("slot-course-name").value = (currentData && currentData.name) || "";
    document.getElementById("slot-room-badge").value = (currentData && currentData.room) || "";

    const presetsWrap = document.getElementById("slot-quick-presets");
    presetsWrap.innerHTML = "";
    Data.COURSE_QUICK_PRESETS.slice(0, 6).forEach(course => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "quick-reply-chip";
      b.style.fontSize = "0.66rem";
      b.style.padding = "3px 8px";
      b.textContent = course;
      b.addEventListener("click", () => {
        document.getElementById("slot-course-name").value = course;
      });
      presetsWrap.appendChild(b);
    });

    document.getElementById("modal-slot-editor").classList.remove("hidden");
  }

  function saveSlotEditorModal() {
    if (!editingSlotKey) return;
    const type = document.querySelector('input[name="slot-type"]:checked').value;
    const name = document.getElementById("slot-course-name").value.trim();
    const room = document.getElementById("slot-room-badge").value.trim();

    if (type === "empty" || !name) {
      Logic.setSlot(editingSlotKey, { type: "empty" });
    } else {
      Logic.setSlot(editingSlotKey, { type, name, room });
    }

    document.getElementById("modal-slot-editor").classList.add("hidden");
    renderTimetableGrid("onb-timetable-body", "onb-free-count-chip", "btn-onb-semester");
    renderTimetableGrid("main-timetable-body", "main-free-count-chip", "btn-main-semester");
    showToast(`${Logic.slotLabel(editingSlotKey)} を更新しました`);
  }

  /* --------------------------------------------------------------------------
     Tab 1: Recommend Swipe Deck (Figma Frame 7 + Tinder Swipe Physics)
     -------------------------------------------------------------------------- */
  function renderFilterBanner() {
    const f = Logic.state.filters;
    const banner = document.getElementById("active-filter-banner");
    const textEl = document.getElementById("active-filter-text");
    const parts = [];
    if (f.day) {
      const d = Data.DAYS.find(x => x.key === f.day);
      parts.push(`${d ? d.label + "曜" : f.day}`);
    }
    if (f.dept) parts.push(f.dept);
    if (f.grade) parts.push(f.grade);
    if (f.urgentOnly) parts.push("今日会える");
    if (f.friendsOnly) parts.push("フレンドのみ");

    if (parts.length > 0) {
      textEl.textContent = `🔍 条件: ${parts.join("・")}`;
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }
  }

  function buildMiniTimetableHTML(user, overlappingSlots) {
    const overlapSet = new Set(overlappingSlots);
    const partnerFreeSet = new Set(user.freeSlots || []);
    const tt = user.timetable || {};

    let rowsHtml = "";
    [1, 2, 3, 4].forEach(p => {
      let tds = `<td class="p-col">${p}限</td>`;
      Data.DAYS.forEach(d => {
        const k = Logic.slotKey(d.key, p);
        if (overlapSet.has(k)) {
          tds += `<td class="is-shared-free" title="共通の空きコマ"></td>`;
        } else if (partnerFreeSet.has(k)) {
          tds += `<td class="is-partner-free-only"></td>`;
        } else {
          const entry = tt[k];
          if (entry && entry.name) {
            const c = entry.color != null ? entry.color : p % 5;
            tds += `<td class="pastel-${c}">${escapeHtml(entry.name.slice(0, 3))}</td>`;
          } else {
            tds += `<td>--</td>`;
          }
        }
      });
      rowsHtml += `<tr>${tds}</tr>`;
    });

    return `
      <div class="mini-tt-title">
        <span>📅 時間割 (緑枠＝共通空きコマ)</span>
        <span style="font-size:0.68rem; color:var(--green-free-text);">${overlappingSlots.length}コマ一致</span>
      </div>
      <table class="mini-tt-grid">
        <thead><tr><th></th><th>月</th><th>火</th><th>水</th><th>木</th><th>金</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  function buildRecommendCardHTML(item) {
    const { user, overlappingSlots } = item;
    const isFriend = Logic.getFriendSet().has(user.id);
    const slotText = overlappingSlots.map(Logic.slotLabel).join(" / ");
    const genderBadge = user.gender && user.gender !== "回答しない" ? ` · ${escapeHtml(user.gender)}` : "";

    return `
      <div class="card-stamp card-stamp-match">マッチ 👍</div>
      <div class="card-stamp card-stamp-skip">アンマッチ ✕</div>

      <div class="card-hero">
        <img class="card-hero-img" src="${user.avatar}" alt="${escapeHtml(user.name)}" draggable="false">
        <div class="card-hero-badges">
          ${user.isImmediate ? `<span class="chip chip-urgent">🕒 今日会える！</span>` : ""}
          ${isFriend ? `<span class="chip chip-friend">⭐ フレンド</span>` : ""}
        </div>
        <svg class="card-hero-wave" viewBox="0 0 400 32" preserveAspectRatio="none">
          <path d="M0,18 C110,36 270,0 400,20 L400,32 L0,32 Z" fill="#fdfcf6"/>
        </svg>
      </div>

      <div class="card-body">
        <div class="card-name-row">
          <span class="card-name">${escapeHtml(user.name)}</span>
          <span class="same-free-dot">同じ空きコマ</span>
        </div>
        <div class="card-meta-text">${escapeHtml(user.department)} ${escapeHtml(user.grade)}${genderBadge}</div>
        <div class="card-meta-text" style="color:var(--text-sub);">趣味：${escapeHtml(user.hobbies || "未設定")}</div>

        <div class="shared-slot-pill">
          <span>🧩</span>
          <span>${escapeHtml(slotText)}</span>
        </div>

        ${buildMiniTimetableHTML(user, overlappingSlots)}

        <div class="swipe-action-bar">
          <button type="button" class="swipe-btn-round btn-card-skip">
            <div class="swipe-btn-circle circle-skip">✕</div>
            <span>アンマッチ</span>
          </button>

          <div class="swipe-hint-arrows">
            <div>← 左にスワイプ</div>
            <div>右にスワイプ →</div>
          </div>

          <button type="button" class="swipe-btn-round btn-card-match">
            <div class="swipe-btn-circle circle-match">👍</div>
            <span>マッチ</span>
          </button>
        </div>
      </div>
    `;
  }

  function renderSwipeDeck() {
    const container = document.getElementById("swipe-deck-container");
    const emptyEl = document.getElementById("recommend-empty-state");
    if (!container || !emptyEl) return;

    const candidates = Logic.getRecommendCandidates();
    container.innerHTML = "";
    activeDrag = null;

    if (candidates.length === 0) {
      container.classList.add("hidden");
      emptyEl.classList.remove("hidden");
      return;
    }

    container.classList.remove("hidden");
    emptyEl.classList.add("hidden");

    const stackItems = candidates.slice(0, 3).reverse(); // Render back-to-front
    stackItems.forEach((item, revIdx) => {
      const distFromTop = stackItems.length - 1 - revIdx;
      const card = document.createElement("div");
      card.className = "swipe-card " + (
        distFromTop === 0 ? "is-top" : distFromTop === 1 ? "is-behind-1" : "is-behind-2"
      );
      card.innerHTML = buildRecommendCardHTML(item);

      if (distFromTop === 0) {
        bindTopCardEvents(card, item);
      }
      container.appendChild(card);
    });
  }

  function bindGlobalSwipeListenersOnce() {
    if (listenersBound) return;
    listenersBound = true;

    function moveHandler(clientX, clientY, e) {
      if (!activeDrag) return;
      const { card, startX, startY, matchStamp, skipStamp } = activeDrag;
      const dx = clientX - startX;
      const dy = clientY - startY;

      if (!activeDrag.lockedAxis) {
        if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
          activeDrag = null; // Release to vertical page scroll
          card.classList.remove("is-dragging");
          return;
        }
        if (Math.abs(dx) > 6) activeDrag.lockedAxis = "x";
      }

      if (activeDrag.lockedAxis === "x" && e && e.cancelable) {
        e.preventDefault();
      }

      activeDrag.currentX = dx;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      const ratio = Math.min(Math.abs(dx) / 85, 1);
      if (dx > 12) {
        matchStamp.style.opacity = ratio;
        skipStamp.style.opacity = 0;
      } else if (dx < -12) {
        skipStamp.style.opacity = ratio;
        matchStamp.style.opacity = 0;
      } else {
        matchStamp.style.opacity = 0;
        skipStamp.style.opacity = 0;
      }
    }

    function endHandler() {
      if (!activeDrag) return;
      const { card, currentX, item, matchStamp, skipStamp } = activeDrag;
      activeDrag = null;
      card.classList.remove("is-dragging");
      matchStamp.style.opacity = 0;
      skipStamp.style.opacity = 0;

      if (currentX > 85) {
        throwCard(card, "right", item);
      } else if (currentX < -85) {
        throwCard(card, "left", item);
      } else {
        card.style.transition = "transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)";
        card.style.transform = "translateX(0) rotate(0deg)";
        setTimeout(() => { card.style.transition = ""; }, 360);
      }
    }

    document.addEventListener("mousemove", e => moveHandler(e.clientX, e.clientY, e));
    document.addEventListener("mouseup", endHandler);
    document.addEventListener("touchmove", e => {
      if (activeDrag && e.touches[0]) moveHandler(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });
    document.addEventListener("touchend", endHandler);
    document.addEventListener("touchcancel", endHandler);
  }

  function bindTopCardEvents(card, item) {
    bindGlobalSwipeListenersOnce();

    const matchStamp = card.querySelector(".card-stamp-match");
    const skipStamp = card.querySelector(".card-stamp-skip");

    card.addEventListener("mousedown", e => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      card.classList.add("is-dragging");
      activeDrag = { card, item, startX: e.clientX, startY: e.clientY, currentX: 0, lockedAxis: null, matchStamp, skipStamp };
    });

    card.addEventListener("touchstart", e => {
      if (e.target.closest("button")) return;
      const t = e.touches[0];
      card.classList.add("is-dragging");
      activeDrag = { card, item, startX: t.clientX, startY: t.clientY, currentX: 0, lockedAxis: null, matchStamp, skipStamp };
    }, { passive: true });

    card.querySelector(".btn-card-skip").addEventListener("click", () => throwCard(card, "left", item));
    card.querySelector(".btn-card-match").addEventListener("click", () => throwCard(card, "right", item));
  }

  function throwCard(card, dir, item) {
    if (card.dataset.animating) return;
    card.dataset.animating = "1";

    // Promote behind card smoothly
    const behind1 = document.querySelector("#swipe-deck-container .is-behind-1");
    if (behind1) {
      behind1.style.transform = "scale(1) translateY(0)";
      behind1.style.filter = "brightness(1)";
    }

    card.classList.add(dir === "right" ? "anim-throw-right" : "anim-throw-left");
    card.addEventListener("animationend", () => {
      if (dir === "right") {
        const res = Logic.swipeLike(item.user.id);
        updateHeaderAndBadges();
        renderSwipeDeck();
        if (res.matched) {
          showMatchSuccessOverlay(res.user, res.overlaps);
        } else {
          showToast(`👍 ${item.user.name} さんにいいねを送りました！`);
        }
      } else {
        Logic.swipeUnlike(item.user.id);
        renderSwipeDeck();
        showToast(`${item.user.name} さんをアンマッチ履歴へ移動しました`);
      }
    }, { once: true });
  }

  /* --------------------------------------------------------------------------
     Match Success Celebration Screen (Figma Frame 14)
     -------------------------------------------------------------------------- */
  let matchSuccessPartnerId = null;

  function showMatchSuccessOverlay(partner, overlaps) {
    matchSuccessPartnerId = partner.id;
    document.getElementById("match-avatar-me").src = Logic.state.currentUser.avatar || Data.ANONYMOUS_AVATARS[0];
    document.getElementById("match-avatar-partner").src = partner.avatar;
    document.getElementById("match-success-slots").textContent =
      `🧩 共通空きコマ: ${overlaps.map(Logic.slotLabel).join(" / ")}`;
    document.getElementById("match-success-text").textContent =
      `${partner.name} さんとマッチングしました！さっそくメッセージしてみましょう！`;
    document.getElementById("overlay-match-success").classList.remove("hidden");
  }

  /* --------------------------------------------------------------------------
     Tab 2: Matching Lists (Frames 8, 9, 10) & Partner Detail Sheet
     -------------------------------------------------------------------------- */
  function buildListUserCard(user, { rightTime = "", extraBadgeHTML = "", subtitle = "", bio = "", footerActionHTML = "" }) {
    const isFriend = Logic.getFriendSet().has(user.id);
    const card = document.createElement("div");
    card.className = "user-list-card";
    card.innerHTML = `
      <img class="list-avatar" src="${user.avatar}" alt="${escapeHtml(user.name)}">
      <div class="list-card-content">
        <div class="list-card-top">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="list-user-name">${escapeHtml(user.name)}</span>
            <span class="chip chip-dept" style="padding:1px 7px; font-size:0.65rem;">${escapeHtml(user.department)} ${escapeHtml(user.grade)}</span>
            ${isFriend ? `<span class="chip chip-friend" style="padding:1px 6px; font-size:0.62rem;">⭐ フレンド</span>` : ""}
            ${extraBadgeHTML}
          </div>
          <span class="list-time">${escapeHtml(rightTime)}</span>
        </div>
        ${subtitle ? `<div class="list-sub-meta">${subtitle}</div>` : ""}
        ${bio ? `<div class="list-bio">${escapeHtml(bio)}</div>` : ""}
        ${footerActionHTML}
      </div>
      <span style="color:var(--text-muted); font-size:1.1rem;">›</span>
    `;
    return card;
  }

  function renderMatchedList() {
    const container = document.getElementById("matched-list-container");
    const list = Logic.getMatchedList();
    document.getElementById("matched-count-num").textContent = String(list.length);
    container.innerHTML = "";

    if (list.length === 0) {
      container.innerHTML = `
        <div class="auth-card" style="margin:12px 0; text-align:center;">
          <div style="font-size:2rem;">🧩</div>
          <p style="font-size:0.82rem; color:var(--text-sub); margin:8px 0;">まだマッチした相手がいません。</p>
          <button id="btn-empty-goto-rec" class="btn btn-teal-cta btn-sm">おすすめで探す</button>
        </div>`;
      const btn = document.getElementById("btn-empty-goto-rec");
      if (btn) btn.addEventListener("click", () => switchNavTab("recommend"));
      return;
    }

    list.forEach(({ user, overlappingSlots, meta }) => {
      const card = buildListUserCard(user, {
        rightTime: meta.matchedAt || "",
        subtitle: `🟢 共通: ${escapeHtml(overlappingSlots.map(Logic.slotLabel).join(" / "))} ・ 趣味: ${escapeHtml(user.hobbies)}`,
        bio: `自己紹介：${user.bio}`
      });
      card.addEventListener("click", () => openPartnerDetailModal(user.id));
      container.appendChild(card);
    });
  }

  let unmatchedSearchDay = "";

  function setUnmatchedSearchDay(dayKey) {
    unmatchedSearchDay = dayKey || "";
  }

  function renderUnmatchedList() {
    const container = document.getElementById("unmatched-list-container");
    const items = Logic.getSemesterUnmatchedList().filter(entry => {
      if (!unmatchedSearchDay) return true;
      const user = Logic.getUserById(entry.userId);
      const overlaps = entry.overlaps || (user ? user.freeSlots : []);
      return overlaps.some(slot => slot.startsWith(`${unmatchedSearchDay}-`));
    });
    document.getElementById("unmatched-count-num").textContent = String(items.length);
    container.innerHTML = "";

    if (items.length === 0) {
      container.innerHTML = `<div class="auth-card" style="margin:12px 0; text-align:center; font-size:0.8rem; color:var(--text-sub);">${unmatchedSearchDay ? "選択した曜日にアンマッチした相手はいません。" : "この学期にアンマッチした相手はいません。"}</div>`;
      return;
    }

    items.forEach(entry => {
      const user = Logic.getUserById(entry.userId);
      if (!user) return;
      const card = buildListUserCard(user, {
        rightTime: entry.date,
        subtitle: `趣味：${escapeHtml(user.hobbies)}`,
        bio: `自己紹介：${user.bio}`,
        footerActionHTML: `
          <div style="margin-top:6px;">
            <button type="button" class="btn btn-soft btn-sm btn-restore-unmatch" style="padding:3px 10px; font-size:0.68rem;">🔄 おすすめに戻す</button>
          </div>`
      });
      card.querySelector(".btn-restore-unmatch").addEventListener("click", e => {
        e.stopPropagation();
        Logic.restoreUnmatchedUser(user.id);
        renderUnmatchedList();
        showToast(`${user.name} さんを候補に戻しました`);
      });
      card.addEventListener("click", () => openPartnerDetailModal(user.id, true));
      container.appendChild(card);
    });
  }

  function renderUrgentList() {
    const container = document.getElementById("urgent-list-container");
    const badge = document.getElementById("urgent-mode-badge");
    if (badge) {
      badge.textContent = Logic.state.currentUser.isImmediate ? "あなた: ON" : "あなた: OFF";
      badge.className = Logic.state.currentUser.isImmediate ? "chip chip-urgent" : "chip chip-dept";
    }

    const list = Logic.getUrgentTodayList();
    container.innerHTML = "";

    if (list.length === 0) {
      container.innerHTML = `<div class="auth-card" style="margin:12px 0; text-align:center; font-size:0.8rem; color:var(--text-sub);">今すぐ空きコマが合う学生は見つかりませんでした。</div>`;
      return;
    }

    list.forEach(({ user, overlappingSlots, isMatched }) => {
      const card = buildListUserCard(user, {
        extraBadgeHTML: `<span class="chip chip-urgent" style="padding:1px 7px; font-size:0.64rem;">🕒 今日会える！</span>`,
        subtitle: `🧩 ${escapeHtml(overlappingSlots.map(Logic.slotLabel).join(" / "))}`,
        bio: `自己紹介：${user.bio}`,
        footerActionHTML: `
          <div style="margin-top:6px;">
            <button type="button" class="btn ${isMatched ? "btn-teal-deep" : "btn-teal-cta"} btn-sm btn-urgent-act" style="padding:4px 12px; font-size:0.7rem;">
              ${isMatched ? "💬 チャットする" : "⚡ すぐマッチする"}
            </button>
          </div>`
      });

      card.querySelector(".btn-urgent-act").addEventListener("click", e => {
        e.stopPropagation();
        if (isMatched) {
          switchNavTab("chat");
          openChatRoom(user.id);
        } else {
          const res = Logic.swipeLike(user.id);
          updateHeaderAndBadges();
          renderUrgentList();
          if (res.matched) showMatchSuccessOverlay(res.user, res.overlaps);
          else showToast(`👍 ${user.name} さんに即時リクエストを送信しました`);
        }
      });
      card.addEventListener("click", () => openPartnerDetailModal(user.id));
      container.appendChild(card);
    });
  }

  /* --------------------------------------------------------------------------
     Partner Detail Modal (Slide 24: 共通空きコマ・フレンド登録・ブロック)
     -------------------------------------------------------------------------- */
  function openPartnerDetailModal(userId, isUnmatched = false) {
    const user = Logic.getUserById(userId);
    if (!user) return;
    const isMatched = Boolean(Logic.state.matchedUsers[user.id]);
    const isFriend = Logic.getFriendSet().has(user.id);
    const overlaps = Logic.getOverlappingSlots(Logic.getMyFreeSlots(), user.freeSlots);
    const genderRow = user.gender && user.gender !== "回答しない" ? ` · ${escapeHtml(user.gender)}` : "";

    const body = document.getElementById("partner-detail-content");
    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <h3 style="margin:0; color:var(--teal-deep);">プロフィール詳細</h3>
        <button id="btn-pdetail-close" class="icon-btn-circle">✕</button>
      </div>

      <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
        <img class="list-avatar" style="width:66px; height:66px;" src="${user.avatar}" alt="">
        <div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <strong style="font-size:1.15rem;">${escapeHtml(user.name)}</strong>
            ${user.isImmediate ? `<span class="chip chip-urgent">🕒 今日会える</span>` : ""}
            ${isFriend ? `<span class="chip chip-friend">⭐ フレンド</span>` : ""}
          </div>
          <div style="font-size:0.76rem; color:var(--text-sub);">${escapeHtml(user.department)} ${escapeHtml(user.grade)}${genderRow}</div>
          <div style="font-size:0.72rem; color:var(--text-sub); margin-top:2px;">趣味: ${escapeHtml(user.hobbies)}</div>
        </div>
      </div>

      <div class="shared-slot-pill" style="margin:8px 0 10px;">
        <span>🧩</span>
        <span>${overlaps.length ? overlaps.map(Logic.slotLabel).join(" / ") : "現在の共通空きコマなし"}</span>
      </div>

      ${buildMiniTimetableHTML(user, overlaps)}

      <div style="background:#ffffff; border:1px solid var(--border-soft); border-radius:12px; padding:10px 12px; font-size:0.78rem; margin:10px 0 14px;">
        ${escapeHtml(user.bio)}
      </div>

      <div style="display:flex; flex-direction:column; gap:8px;">
        ${isMatched ? `<button id="btn-pd-chat" class="btn btn-teal-deep btn-block">💬 チャットを開く</button>` : ""}
        ${!isMatched && !isUnmatched ? `<button id="btn-pd-like" class="btn btn-teal-cta btn-block">👍 マッチする</button>` : ""}
        <div style="display:flex; gap:8px;">
          <button id="btn-pd-friend" class="btn btn-outline-teal btn-sm" style="flex:1;">
            ${isFriend ? "⭐ フレンド解除" : "🤝 フレンド追加"}
          </button>
          <button id="btn-pd-block" class="btn btn-danger-soft btn-sm" style="flex:1;">🚫 ブロックする</button>
        </div>
      </div>
    `;

    document.getElementById("modal-partner-detail").classList.remove("hidden");

    document.getElementById("btn-pdetail-close").addEventListener("click", () => {
      document.getElementById("modal-partner-detail").classList.add("hidden");
    });

    const chatBtn = document.getElementById("btn-pd-chat");
    if (chatBtn) {
      chatBtn.addEventListener("click", () => {
        document.getElementById("modal-partner-detail").classList.add("hidden");
        switchNavTab("chat");
        openChatRoom(user.id);
      });
    }

    const likeBtn = document.getElementById("btn-pd-like");
    if (likeBtn) {
      likeBtn.addEventListener("click", () => {
        document.getElementById("modal-partner-detail").classList.add("hidden");
        const res = Logic.swipeLike(user.id);
        updateHeaderAndBadges();
        renderUrgentList();
        if (res.matched) showMatchSuccessOverlay(res.user, res.overlaps);
      });
    }

    document.getElementById("btn-pd-friend").addEventListener("click", () => {
      const added = Logic.toggleFriend(user.id);
      showToast(added ? `⭐ ${user.name} さんをフレンドに追加しました` : `${user.name} さんをフレンドから外しました`);
      openPartnerDetailModal(user.id, isUnmatched);
      if (Logic.state.activeNav === "matching") switchMatchingSubTab(Logic.state.matchingSubTab);
      if (Logic.state.activeNav === "profile") renderFriendsList();
    });

    document.getElementById("btn-pd-block").addEventListener("click", () => {
      Logic.blockUser(user.id);
      document.getElementById("modal-partner-detail").classList.add("hidden");
      document.getElementById("chat-room-overlay").classList.add("hidden");
      updateHeaderAndBadges();
      showToast(`🚫 ${user.name} さんをブロックしました`);
      switchNavTab(Logic.state.activeNav);
    });
  }

  /* --------------------------------------------------------------------------
     Tab 4: Chat List & Chat Room (Figma Frames 11 & 12)
     -------------------------------------------------------------------------- */
  function renderChatList() {
    const container = document.getElementById("chat-threads-list");
    if (!container) return;
    container.innerHTML = "";

    const matched = Logic.getMatchedList();
    if (matched.length === 0) {
      container.innerHTML = `
        <div class="auth-card" style="margin:12px 0; text-align:center;">
          <div style="font-size:2rem;">💬</div>
          <p style="font-size:0.82rem; color:var(--text-sub);">マッチング成立後、ここにトークが表示されます。</p>
        </div>`;
      return;
    }

    matched.forEach(({ user }) => {
      const history = Logic.state.chatHistories[user.id] || [];
      const last = history[history.length - 1];
      const unread = Logic.state.unreadCounts[user.id] || 0;

      const card = buildListUserCard(user, {
        rightTime: last ? last.time : "",
        subtitle: last ? escapeHtml(last.text.replace(/\n/g, " ")) : "マッチングが成立しました！",
        footerActionHTML: unread > 0
          ? `<div style="margin-top:4px;"><span class="unread-circle">${unread}</span></div>`
          : ""
      });
      card.addEventListener("click", () => openChatRoom(user.id));
      container.appendChild(card);
    });
  }

  function openChatRoom(userId) {
    const user = Logic.getUserById(userId);
    if (!user) return;
    activeChatUserId = userId;
    Logic.markChatRead(userId);
    updateHeaderAndBadges();

    document.getElementById("chat-partner-avatar").src = user.avatar;
    document.getElementById("chat-partner-name").textContent = user.name;
    document.getElementById("chat-partner-meta").textContent = `${user.department} ${user.grade}`;
    document.getElementById("chat-partner-friend-tag").classList.toggle("hidden", !Logic.getFriendSet().has(user.id));

    document.getElementById("chat-room-overlay").classList.remove("hidden");
    renderChatMessages();
  }

  function renderChatMessages() {
    const area = document.getElementById("chat-messages-area");
    if (!area || !activeChatUserId) return;
    const user = Logic.getUserById(activeChatUserId);
    const msgs = Logic.state.chatHistories[activeChatUserId] || [];
    area.innerHTML = "";

    msgs.forEach(m => {
      const row = document.createElement("div");
      row.className = `msg-row ${m.sender === "me" ? "me" : "partner"}`;
      const metaHtml = m.sender === "me"
        ? `<div class="msg-meta">${m.read ? "<span>既読</span>" : ""}<span>${escapeHtml(m.time)}</span></div>`
        : `<div class="msg-meta" style="align-items:flex-start;"><span>${escapeHtml(m.time)}</span></div>`;

      if (m.sender === "partner") {
        row.innerHTML = `
          <img class="msg-mini-avatar" src="${user ? user.avatar : ""}" alt="">
          <div class="msg-bubble">${escapeHtml(m.text).replace(/\n/g, "<br>")}</div>
          ${metaHtml}
        `;
      } else {
        row.innerHTML = `
          ${metaHtml}
          <div class="msg-bubble">${escapeHtml(m.text).replace(/\n/g, "<br>")}</div>
        `;
      }
      area.appendChild(row);
    });
    area.scrollTop = area.scrollHeight;
  }

  function sendChatText(text) {
    if (!activeChatUserId || !text.trim()) return;
    const targetId = activeChatUserId;
    const user = Logic.getUserById(targetId);
    Logic.appendChatMessage(targetId, "me", text.trim());
    renderChatMessages();

    // Auto reply simulation
    setTimeout(() => {
      const overlaps = user ? Logic.getOverlappingSlots(Logic.getMyFreeSlots(), user.freeSlots) : [];
      const firstSlot = overlaps[0] ? Logic.slotLabel(overlaps[0]) : "空きコマ";
      const replies = [
        `返信ありがとうございます！ちょうど${firstSlot}空いてますよ😊`,
        "ぜひぜひ！ラウンジか生協前で合流しましょう〜！",
        "了解です！あとで向かいますね✨"
      ];
      const reply = replies[Math.floor(Math.random() * replies.length)];
      Logic.appendChatMessage(targetId, "partner", reply);

      const roomVisible = !document.getElementById("chat-room-overlay").classList.contains("hidden");
      if (roomVisible && activeChatUserId === targetId) {
        Logic.markChatRead(targetId);
        renderChatMessages();
      } else {
        showToast(`💬 ${user ? user.name : "相手"} さんから新着メッセージ`);
      }
      updateHeaderAndBadges();
      if (Logic.state.activeNav === "chat") renderChatList();
    }, 1000);
  }

  /* --------------------------------------------------------------------------
     Tab 5: MyPage Profile, Friends & Blocked List (Figma Frame 13 + Slide 24)
     -------------------------------------------------------------------------- */
  function renderMyPageProfile() {
    const u = Logic.state.currentUser;
    document.getElementById("mp-avatar-preview").src = u.avatar || Data.ANONYMOUS_AVATARS[0];
    document.getElementById("mp-val-name").textContent = u.name || "未設定";
    document.getElementById("mp-val-dept-grade").textContent = `${u.university} / ${u.department || "未設定"} ${u.grade || ""}`;
    document.getElementById("mp-val-gender").textContent = u.gender || "回答しない";
    document.getElementById("mp-val-hobbies").textContent = u.hobbies || "未設定";
    document.getElementById("mp-val-bio").textContent = u.bio || "未設定";

    const toggle = document.getElementById("mp-urgent-toggle");
    if (toggle) toggle.checked = Boolean(u.isImmediate);
    const lbl = document.getElementById("mp-urgent-status-label");
    if (lbl) lbl.textContent = u.isImmediate ? "オン" : "オフ";
  }

  function renderFriendsList() {
    const container = document.getElementById("friends-list-container");
    container.innerHTML = "";
    const friends = Array.from(Logic.getFriendSet()).map(Logic.getUserById).filter(Boolean);

    if (friends.length === 0) {
      container.innerHTML = `<div class="auth-card" style="margin:12px 0; text-align:center; font-size:0.8rem; color:var(--text-sub);">まだフレンド登録した相手がいません。マッチ一覧から追加できます。</div>`;
      return;
    }

    friends.forEach(user => {
      const overlaps = Logic.getOverlappingSlots(Logic.getMyFreeSlots(), user.freeSlots);
      const card = buildListUserCard(user, {
        subtitle: `🟢 共通空きコマ: ${escapeHtml(overlaps.map(Logic.slotLabel).join(" / ") || "なし")}`,
        bio: user.bio
      });
      card.addEventListener("click", () => openPartnerDetailModal(user.id));
      container.appendChild(card);
    });
  }

  function renderBlockedList() {
    const container = document.getElementById("blocked-list-container");
    container.innerHTML = "";
    const blocked = Array.from(Logic.getBlockedSet()).map(Logic.getUserById).filter(Boolean);

    if (blocked.length === 0) {
      container.innerHTML = `<div class="auth-card" style="margin:12px 0; text-align:center; font-size:0.8rem; color:var(--text-sub);">ブロックしているユーザーはいません。</div>`;
      return;
    }

    blocked.forEach(user => {
      const card = buildListUserCard(user, {
        subtitle: "ブロック中",
        footerActionHTML: `
          <div style="margin-top:6px;">
            <button type="button" class="btn btn-outline-teal btn-sm btn-unblock-user" style="padding:3px 10px; font-size:0.68rem;">ブロック解除</button>
          </div>`
      });
      card.querySelector(".btn-unblock-user").addEventListener("click", e => {
        e.stopPropagation();
        Logic.unblockUser(user.id);
        renderBlockedList();
        showToast(`${user.name} さんのブロックを解除しました`);
      });
      container.appendChild(card);
    });
  }

  return {
    escapeHtml,
    showToast,
    initStaticGraphics,
    showScreen,
    updateHeaderAndBadges,
    switchNavTab,
    switchMatchingSubTab,
    switchMyPageSubTab,
    renderTimetableGrid,
    setUnmatchedSearchDay,
    renderUnmatchedList,
    saveSlotEditorModal,
    renderFilterBanner,
    renderSwipeDeck,
    openChatRoom,
    sendChatText,
    renderMyPageProfile,
    renderFriendsList,
    renderBlockedList,
    openPartnerDetailModal,
    get activeChatUserId() { return activeChatUserId; },
    get matchSuccessPartnerId() { return matchSuccessPartnerId; }
  };
})(window.AkikomaData, window.AkikomaLogic);

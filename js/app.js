/* ============================================================================
   空きコマッチング — Application Controller & Event Wiring
   ============================================================================ */

(function (Data, Logic, UI) {
  let pendingGoogleAccount = null;
  let avatarCycleIndex = 0;
  let editingProfileField = null;

  function getAuthErrorMessage(options = {}) {
    if (options.customMessage) return options.customMessage;
    return "認証に失敗しました。学内メールアドレス（@c.ac.jp / @univ.jp / .ac.jp）とパスワード（4文字以上）をご確認ください。";
  }

  function showAuthError(message) {
    const errEl = document.getElementById("auth-error-msg");
    if (errEl) errEl.textContent = message;
  }

  function clearAuthError() {
    showAuthError("");
  }

  function resetAuthInputs() {
    const emailInput = document.getElementById("auth-email");
    const pwInput = document.getElementById("auth-password");
    if (emailInput) emailInput.value = "";
    if (pwInput) {
      pwInput.value = "";
      pwInput.type = "password";
    }
    clearAuthError();
  }

  function setAuthMode(mode, options = {}) {
    const normalizedMode = mode === "signup" ? "signup" : "login";
    Logic.state.authMode = normalizedMode;
    Logic.saveState();

    const isSignup = normalizedMode === "signup";
    const loginTab = document.getElementById("tab-auth-login");
    const signupTab = document.getElementById("tab-auth-signup");
    const subtitle = document.getElementById("auth-subtitle");
    const submitBtn = document.getElementById("btn-auth-submit");
    const forgotWrap = document.getElementById("auth-forgot-wrap");
    const switchHint = document.getElementById("auth-switch-hint");
    const switchBtn = document.getElementById("btn-auth-switch-mode");

    if (loginTab) loginTab.classList.toggle("active", !isSignup);
    if (signupTab) signupTab.classList.toggle("active", isSignup);
    if (subtitle) {
      subtitle.textContent = isSignup
        ? "大学メールアドレスで新規アカウントを作成します。"
        : "アカウントにログインして利用を開始しましょう。";
    }
    if (submitBtn) {
      submitBtn.textContent = isSignup ? "次へ（プロフィール設定）" : "ログイン";
    }
    if (forgotWrap) forgotWrap.classList.toggle("hidden", isSignup);
    if (switchHint) {
      switchHint.textContent = isSignup
        ? "すでにアカウントをお持ちの方はこちら"
        : "アカウントをお持ちでない方はこちら";
    }
    if (switchBtn) {
      switchBtn.textContent = isSignup ? "ログインへ" : "新規アカウントを作成";
    }
    if (options.resetInputs) {
      resetAuthInputs();
    } else {
      clearAuthError();
    }
  }

  function openAuthScreen(mode, options = {}) {
    setAuthMode(mode, { resetInputs: options.resetInputs !== false });
    UI.showScreen("auth");
  }

  function completeCampusAuth(account, options = {}) {
    if (!account || !account.email) {
      if (options.onError) options.onError(getAuthErrorMessage(options));
      return false;
    }

    const email = String(account.email).trim();
    const resolved = Data.resolveUniversityFromEmail(email);
    if (!resolved || !resolved.valid) {
      if (options.onError) {
        options.onError(getAuthErrorMessage(options));
      } else {
        showAuthError(getAuthErrorMessage(options));
      }
      return false;
    }

    const fallbackName = email.split("@")[0].split(".")[0] || "学生";
    const resolvedName = (account.name && String(account.name).trim()) || fallbackName;
    const resolvedAvatar = account.avatar || Logic.state.currentUser.avatar || Data.ANONYMOUS_AVATARS[0];

    if (Logic.state.authMode === "signup") {
      Logic.startFreshAccount(email, resolved.university, resolvedName, resolvedAvatar);
      UI.showScreen("onb-profile");
      UI.showToast(`🎓 ${resolved.university} を自動判別しました`);
      return true;
    }

    Logic.state.isAuthenticated = true;
    Logic.state.hasCompletedOnboarding = true;
    Logic.state.currentUser.email = email;
    Logic.state.currentUser.university = resolved.university;
    if (account.name && String(account.name).trim()) {
      Logic.state.currentUser.name = String(account.name).trim();
    } else if (!Logic.state.currentUser.name) {
      Logic.state.currentUser.name = resolvedName;
    }
    if (account.department) Logic.state.currentUser.department = account.department;
    if (account.grade) Logic.state.currentUser.grade = account.grade;
    Logic.state.currentUser.avatar = resolvedAvatar;
    Logic.saveState();
    UI.showScreen("app");
    UI.showToast(`ようこそ、${Logic.state.currentUser.name} さん！`);
    return true;
  }

  function openGoogleConsentModal(account) {
    pendingGoogleAccount = account;
    const chooser = document.getElementById("modal-google-chooser");
    const chip = document.getElementById("consent-selected-chip");
    const consent = document.getElementById("modal-google-consent");
    if (chooser) chooser.classList.add("hidden");
    if (chip) chip.textContent = `${account.name} (${account.email})`;
    if (consent) consent.classList.remove("hidden");
  }

  function openGoogleChooser() {
    const listEl = document.getElementById("google-accounts-list");
    const errEl = document.getElementById("gchooser-error");
    const customInput = document.getElementById("custom-google-email");
    const chooser = document.getElementById("modal-google-chooser");

    pendingGoogleAccount = null;
    if (errEl) errEl.textContent = "";
    if (customInput) customInput.value = "";
    if (!listEl || !chooser) return;

    listEl.innerHTML = "";

    (Data.GOOGLE_DEMO_ACCOUNTS || []).forEach(acc => {
      const row = document.createElement("div");
      row.className = "google-account-row";
      row.innerHTML = `
        <img class="list-avatar" style="width:40px; height:40px;" src="${UI.escapeHtml(acc.avatar)}" alt="">
        <div style="flex:1;">
          <div style="font-weight:800; font-size:0.84rem;">${UI.escapeHtml(acc.name)}</div>
          <div style="font-size:0.72rem; color:var(--text-sub);">${UI.escapeHtml(acc.email)}</div>
        </div>
        <span style="color:var(--text-muted);">›</span>
      `;
      row.addEventListener("click", () => {
        const check = Data.resolveUniversityFromEmail(acc.email);
        if (!check || !check.valid) {
          if (errEl) {
            errEl.textContent = "エラー: 学内ドメイン（@c.ac.jp / @univ.jp / .ac.jp）以外のアカウントは利用できません。";
          }
          return;
        }
        openGoogleConsentModal(acc);
      });
      listEl.appendChild(row);
    });

    chooser.classList.remove("hidden");
  }

  function readUploadedAvatar(fileInput, previewId) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target.result;
      Logic.state.currentUser.avatar = dataUrl;
      Logic.saveState();
      const img = document.getElementById(previewId);
      if (img) img.src = dataUrl;
      UI.showToast("プロフィール画像を更新しました");
    };
    reader.readAsDataURL(file);
  }

  function bindAuthAndOnboardingEvents() {
    // Start Screen (「はじめる」「ログイン」分離)
    document.getElementById("btn-start-signup").addEventListener("click", () => {
      openAuthScreen("signup", { resetInputs: true });
    });
    document.getElementById("btn-start-login").addEventListener("click", () => {
      openAuthScreen("login", { resetInputs: true });
    });

    // Auth Screen
    document.getElementById("btn-auth-back").addEventListener("click", () => {
      pendingGoogleAccount = null;
      UI.showScreen("start");
    });
    document.getElementById("tab-auth-login").addEventListener("click", () => setAuthMode("login"));
    document.getElementById("tab-auth-signup").addEventListener("click", () => setAuthMode("signup"));
    document.getElementById("btn-auth-switch-mode").addEventListener("click", () => {
      setAuthMode(Logic.state.authMode === "login" ? "signup" : "login");
    });

    document.getElementById("auth-email").addEventListener("input", clearAuthError);
    document.getElementById("auth-password").addEventListener("input", clearAuthError);

    document.getElementById("btn-toggle-pw").addEventListener("click", () => {
      const pw = document.getElementById("auth-password");
      if (pw) pw.type = pw.type === "password" ? "text" : "password";
    });
    document.getElementById("btn-forgot-pw").addEventListener("click", () => {
      UI.showToast("デモ版では @c.ac.jp などの学内アドレス＋任意のパスワード（4文字以上）でログインできます");
    });

    document.getElementById("auth-form").addEventListener("submit", e => {
      e.preventDefault();
      const email = document.getElementById("auth-email").value.trim();
      const pw = document.getElementById("auth-password").value;

      if (pw.trim().length < 4) {
        showAuthError(getAuthErrorMessage());
        return;
      }

      const localName = email.split("@")[0].split(".")[0];
      completeCampusAuth(
        {
          email,
          name: Logic.state.authMode === "signup" ? localName : (Logic.state.currentUser.name || localName),
          avatar: Logic.state.currentUser.avatar
        },
        {
          onError: msg => showAuthError(msg)
        }
      );
    });

    // OAuth Buttons
    document.getElementById("btn-oauth-google").addEventListener("click", openGoogleChooser);
    document.getElementById("btn-oauth-apple").addEventListener("click", () => {
      completeCampusAuth({
        email: "apple.student@c.ac.jp",
        name: Logic.state.authMode === "signup" ? "りん" : Logic.state.currentUser.name
      });
    });
    document.getElementById("btn-oauth-line").addEventListener("click", () => {
      completeCampusAuth({
        email: "line.student@c.ac.jp",
        name: Logic.state.authMode === "signup" ? "れん" : Logic.state.currentUser.name
      });
    });

    // Google Chooser & Consent Modals
    document.getElementById("btn-close-gchooser").addEventListener("click", () => {
      pendingGoogleAccount = null;
      document.getElementById("modal-google-chooser").classList.add("hidden");
    });
    document.getElementById("custom-google-email").addEventListener("input", () => {
      const errEl = document.getElementById("gchooser-error");
      if (errEl) errEl.textContent = "";
    });
    document.getElementById("btn-use-custom-google").addEventListener("click", () => {
      const email = document.getElementById("custom-google-email").value.trim();
      const errEl = document.getElementById("gchooser-error");
      const check = Data.resolveUniversityFromEmail(email);
      if (!check || !check.valid) {
        if (errEl) {
          errEl.textContent = "学内ドメイン（@c.ac.jp / @univ.jp / .ac.jp）を入力してください。";
        }
        return;
      }
      openGoogleConsentModal({
        email,
        name: email.split("@")[0],
        avatar: Data.ANONYMOUS_AVATARS[0]
      });
    });

    document.getElementById("btn-consent-cancel").addEventListener("click", () => {
      pendingGoogleAccount = null;
      document.getElementById("modal-google-consent").classList.add("hidden");
    });
    document.getElementById("btn-consent-continue").addEventListener("click", () => {
      const targetAccount = pendingGoogleAccount;
      pendingGoogleAccount = null;
      document.getElementById("modal-google-consent").classList.add("hidden");
      if (!targetAccount) {
        openAuthScreen(Logic.state.authMode || "login", { resetInputs: false });
        showAuthError("Googleアカウントの選択状態が切れました。もう一度お試しください。");
        return;
      }
      const ok = completeCampusAuth(targetAccount, {
        onError: msg => {
          openAuthScreen(Logic.state.authMode || "login", { resetInputs: false });
          showAuthError(msg);
        }
      });
      if (!ok) {
        openAuthScreen(Logic.state.authMode || "login", { resetInputs: false });
      }
    });

    // Onboarding Step 1/2 (Profile)
    document.getElementById("btn-onb-prof-back").addEventListener("click", () => {
      setAuthMode(Logic.state.authMode || "signup", { resetInputs: false });
      UI.showScreen("auth");
    });
    document.getElementById("onb-name").addEventListener("input", e => {
      document.getElementById("onb-name-count").textContent = e.target.value.length;
    });
    document.getElementById("onb-bio").addEventListener("input", e => {
      document.getElementById("onb-bio-count").textContent = e.target.value.length;
    });
    document.getElementById("onb-avatar-file").addEventListener("change", e => readUploadedAvatar(e.target, "onb-avatar-preview"));
    document.getElementById("btn-onb-random-avatar").addEventListener("click", () => {
      avatarCycleIndex = (avatarCycleIndex + 1) % Data.ANONYMOUS_AVATARS.length;
      const av = Data.ANONYMOUS_AVATARS[avatarCycleIndex];
      Logic.state.currentUser.avatar = av;
      document.getElementById("onb-avatar-preview").src = av;
    });

    document.getElementById("btn-onb-prof-next").addEventListener("click", () => {
      const name = document.getElementById("onb-name").value.trim();
      const dept = document.getElementById("onb-dept").value;
      const grade = document.getElementById("onb-grade").value;
      const errEl = document.getElementById("onb-prof-error");

      if (!name || !dept || !grade) {
        errEl.textContent = "「名前」「学部（コース）」「学年」は必須項目です。";
        return;
      }
      errEl.textContent = "";
      Logic.state.currentUser.name = name;
      Logic.state.currentUser.department = dept;
      Logic.state.currentUser.grade = grade;
      Logic.state.currentUser.gender = document.getElementById("onb-gender").value;
      Logic.state.currentUser.hobbies = document.getElementById("onb-hobbies").value.trim();
      Logic.state.currentUser.bio = document.getElementById("onb-bio").value.trim();
      Logic.saveState();

      UI.showScreen("onb-timetable");
    });

    // Onboarding Step 2/2 (Timetable)
    document.getElementById("btn-onb-tt-back").addEventListener("click", () => UI.showScreen("onb-profile"));
    document.getElementById("btn-onb-semester").addEventListener("click", () => {
      Logic.toggleSemester();
      UI.renderTimetableGrid("onb-timetable-body", "onb-free-count-chip", "btn-onb-semester");
    });
    document.getElementById("btn-onb-tt-finish").addEventListener("click", () => {
      if (Logic.getMyFreeSlots().length === 0) {
        UI.showToast("空きコマを1つ以上選択してください");
        return;
      }
      Logic.state.hasCompletedOnboarding = true;
      Logic.state.activeNav = "recommend";
      Logic.saveState();
      UI.showScreen("app");
      UI.showToast(`🎉 登録完了！有効空きコマ ${Logic.getMyFreeSlots().length}枠 で探します`);
    });
  }

  function bindMainNavigationAndHeaderEvents() {
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => UI.switchNavTab(btn.getAttribute("data-nav")));
    });

    document.querySelectorAll("#matching-subtabs .sub-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => UI.switchMatchingSubTab(btn.getAttribute("data-subtab")));
    });

    document.querySelectorAll("#mypage-subtabs .sub-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => UI.switchMyPageSubTab(btn.getAttribute("data-mpsub")));
    });

    document.getElementById("btn-header-urgent-pill").addEventListener("click", () => {
      Logic.state.currentUser.isImmediate = !Logic.state.currentUser.isImmediate;
      Logic.saveState();
      UI.updateHeaderAndBadges();
      if (Logic.state.activeNav === "profile") UI.renderMyPageProfile();
      if (Logic.state.activeNav === "matching" && Logic.state.matchingSubTab === "urgent") {
        UI.switchMatchingSubTab("urgent");
      }
      UI.showToast(Logic.state.currentUser.isImmediate
        ? "⚡「今日会える」モードをONにしました"
        : "通常モードに切り替えました");
    });

    document.getElementById("btn-header-left").addEventListener("click", () => {
      document.getElementById("modal-help").classList.remove("hidden");
    });

    document.getElementById("btn-header-right").addEventListener("click", () => {
      const nav = Logic.state.activeNav;
      if (nav === "recommend" || nav === "matching") {
        openFilterModal();
      } else {
        openSettingsModal();
      }
    });

    // Timetable presets (shared for onboarding & main tab)
    document.querySelectorAll(".preset-tt-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-preset");
        Logic.applyTimetablePreset(key);
        UI.renderTimetableGrid("onb-timetable-body", "onb-free-count-chip", "btn-onb-semester");
        UI.renderTimetableGrid("main-timetable-body", "main-free-count-chip", "btn-main-semester");
        UI.showToast("時間割テンプレートを適用しました");
      });
    });

    document.getElementById("btn-main-semester").addEventListener("click", () => {
      const sem = Logic.toggleSemester();
      UI.renderTimetableGrid("main-timetable-body", "main-free-count-chip", "btn-main-semester");
      UI.showToast(`学期を ${Logic.getSemesterLabel(sem)} に切り替えました`);
    });

    document.getElementById("btn-main-tt-save").addEventListener("click", () => {
      Logic.saveState();
      const count = Logic.getMyFreeSlots().length;
      UI.showToast(`📅 時間割を保存しました（有効空きコマ: ${count}枠）`);
    });

    // Matching Actions
    document.getElementById("btn-clear-unmatched").addEventListener("click", () => {
      Logic.clearSemesterUnmatched();
      UI.switchMatchingSubTab("unmatched");
      UI.showToast("現在の学期のアンマッチ履歴をすべて削除しました");
    });
    document.getElementById("btn-unmatched-day-search").addEventListener("click", () => {
      const day = document.getElementById("unmatched-day-filter").value;
      UI.setUnmatchedSearchDay(day);
      UI.renderUnmatchedList();
    });

    document.getElementById("btn-rec-reset-unmatch").addEventListener("click", () => {
      Logic.clearSemesterUnmatched();
      UI.renderSwipeDeck();
      UI.showToast("アンマッチ履歴をリセットし候補を再表示しました");
    });
  }

  function openFilterModal() {
    const f = Logic.state.filters;
    document.getElementById("filter-day").value = f.day || "";
    document.getElementById("filter-dept").value = f.dept || "";
    document.getElementById("filter-grade").value = f.grade || "";
    document.getElementById("filter-urgent-only").checked = Boolean(f.urgentOnly);
    document.getElementById("filter-friends-only").checked = Boolean(f.friendsOnly);
    document.getElementById("modal-filter").classList.remove("hidden");
  }

  function openSettingsModal() {
    document.getElementById("settings-email-display").textContent = Logic.state.currentUser.email;
    document.getElementById("settings-uni-display").textContent = Logic.state.currentUser.university;
    document.getElementById("modal-settings").classList.remove("hidden");
  }

  function openMyPageFieldEditor(field) {
    editingProfileField = field;
    const u = Logic.state.currentUser;
    const titleMap = {
      name: "名前の編集（匿名可）",
      dept_grade: "学部・学年の編集",
      gender: "性別設定（任意）",
      hobbies: "趣味・興味の編集",
      bio: "自己紹介の編集"
    };
    document.getElementById("mp-edit-title").textContent = titleMap[field] || "編集";
    const body = document.getElementById("mp-edit-body");

    if (field === "name") {
      body.innerHTML = `<input id="mp-input-val" class="form-control" maxlength="20" value="${UI.escapeHtml(u.name)}">`;
    } else if (field === "dept_grade") {
      const deptOptions = Data.DEPARTMENTS.map(d =>
        `<option value="${UI.escapeHtml(d)}" ${u.department === d ? "selected" : ""}>${UI.escapeHtml(d)}</option>`
      ).join("");
      const grades = ["1年", "2年", "3年", "4年", "大学院"].map(g =>
        `<option value="${g}" ${u.grade === g ? "selected" : ""}>${g}</option>`
      ).join("");
      body.innerHTML = `
        <div class="form-group"><label class="form-label">学部（コース）</label><select id="mp-input-dept" class="form-control">${deptOptions}</select></div>
        <div class="form-group" style="margin:0;"><label class="form-label">学年</label><select id="mp-input-grade" class="form-control">${grades}</select></div>
      `;
    } else if (field === "gender") {
      const opts = ["回答しない", "男性", "女性", "その他"].map(g =>
        `<option value="${g}" ${u.gender === g ? "selected" : ""}>${g}</option>`
      ).join("");
      body.innerHTML = `<select id="mp-input-val" class="form-control">${opts}</select>`;
    } else if (field === "hobbies") {
      body.innerHTML = `<input id="mp-input-val" class="form-control" value="${UI.escapeHtml(u.hobbies)}">`;
    } else if (field === "bio") {
      body.innerHTML = `<textarea id="mp-input-val" class="form-control" maxlength="200">${UI.escapeHtml(u.bio)}</textarea>`;
    }

    document.getElementById("modal-profile-edit").classList.remove("hidden");
  }

  function bindModalsAndEditorsEvents() {
    // Slot Editor
    document.getElementById("btn-slot-cancel").addEventListener("click", () => {
      document.getElementById("modal-slot-editor").classList.add("hidden");
    });
    document.getElementById("btn-slot-save").addEventListener("click", UI.saveSlotEditorModal);

    // Filter Modal
    document.getElementById("btn-filter-close").addEventListener("click", () => {
      document.getElementById("modal-filter").classList.add("hidden");
    });
    document.getElementById("btn-rec-open-filter").addEventListener("click", openFilterModal);
    document.getElementById("btn-clear-filter-inline").addEventListener("click", () => {
      Logic.state.filters = { day: "", dept: "", grade: "", urgentOnly: false, friendsOnly: false };
      Logic.saveState();
      UI.renderFilterBanner();
      UI.renderSwipeDeck();
    });
    document.getElementById("btn-filter-reset").addEventListener("click", () => {
      Logic.state.filters = { day: "", dept: "", grade: "", urgentOnly: false, friendsOnly: false };
      Logic.saveState();
      document.getElementById("modal-filter").classList.add("hidden");
      UI.switchNavTab(Logic.state.activeNav);
      UI.showToast("フィルターをリセットしました");
    });
    document.getElementById("btn-filter-apply").addEventListener("click", () => {
      Logic.state.filters = {
        day: document.getElementById("filter-day").value,
        dept: document.getElementById("filter-dept").value,
        grade: document.getElementById("filter-grade").value,
        urgentOnly: document.getElementById("filter-urgent-only").checked,
        friendsOnly: document.getElementById("filter-friends-only").checked
      };
      Logic.saveState();
      document.getElementById("modal-filter").classList.add("hidden");
      UI.switchNavTab(Logic.state.activeNav);
      UI.showToast("条件フィルターを適用しました");
    });

    // Match Success Overlay
    document.getElementById("btn-match-later").addEventListener("click", () => {
      document.getElementById("overlay-match-success").classList.add("hidden");
    });
    document.getElementById("btn-match-start-chat").addEventListener("click", () => {
      document.getElementById("overlay-match-success").classList.add("hidden");
      if (UI.matchSuccessPartnerId) {
        UI.switchNavTab("chat");
        UI.openChatRoom(UI.matchSuccessPartnerId);
      }
    });

    // Settings & Help
    document.getElementById("btn-settings-close").addEventListener("click", () => {
      document.getElementById("modal-settings").classList.add("hidden");
    });
    document.getElementById("btn-help-close").addEventListener("click", () => {
      document.getElementById("modal-help").classList.add("hidden");
    });
    document.getElementById("btn-open-blocked-from-settings").addEventListener("click", () => {
      document.getElementById("modal-settings").classList.add("hidden");
      UI.switchNavTab("profile");
      UI.switchMyPageSubTab("blocked");
    });
    document.getElementById("btn-reset-demo-data").addEventListener("click", () => {
      pendingGoogleAccount = null;
      Logic.resetDemoState();
      resetAuthInputs();
      document.getElementById("modal-settings").classList.add("hidden");
      UI.showScreen("start");
      UI.showToast("デモデータを初期状態にリセットしました");
    });
    document.getElementById("btn-logout").addEventListener("click", () => {
      pendingGoogleAccount = null;
      Logic.state.isAuthenticated = false;
      Logic.state.screen = "start";
      Logic.saveState();
      resetAuthInputs();
      document.getElementById("modal-settings").classList.add("hidden");
      UI.showScreen("start");
      UI.showToast("ログアウトしました");
    });

    // Profile inline editor modal
    document.getElementById("btn-mp-edit-cancel").addEventListener("click", () => {
      document.getElementById("modal-profile-edit").classList.add("hidden");
    });
    document.getElementById("btn-mp-edit-save").addEventListener("click", () => {
      const u = Logic.state.currentUser;
      if (editingProfileField === "name") {
        const val = document.getElementById("mp-input-val").value.trim();
        if (val) u.name = val;
      } else if (editingProfileField === "dept_grade") {
        u.department = document.getElementById("mp-input-dept").value;
        u.grade = document.getElementById("mp-input-grade").value;
      } else if (editingProfileField === "gender") {
        u.gender = document.getElementById("mp-input-val").value;
      } else if (editingProfileField === "hobbies") {
        u.hobbies = document.getElementById("mp-input-val").value.trim();
      } else if (editingProfileField === "bio") {
        u.bio = document.getElementById("mp-input-val").value.trim();
      }
      Logic.saveState();
      document.getElementById("modal-profile-edit").classList.add("hidden");
      UI.renderMyPageProfile();
      UI.showToast("プロフィールを更新しました");
    });
  }

  function bindChatAndProfileEvents() {
    // Chat Room
    document.getElementById("btn-chat-room-back").addEventListener("click", () => {
      document.getElementById("chat-room-overlay").classList.add("hidden");
      UI.renderChatList();
    });
    document.getElementById("btn-chat-room-menu").addEventListener("click", () => {
      if (UI.activeChatUserId) UI.openPartnerDetailModal(UI.activeChatUserId);
    });
    document.getElementById("chat-send-form").addEventListener("submit", e => {
      e.preventDefault();
      const input = document.getElementById("chat-input");
      UI.sendChatText(input.value);
      input.value = "";
    });
    document.querySelectorAll(".quick-reply-chip[data-msg]").forEach(chip => {
      chip.addEventListener("click", () => UI.sendChatText(chip.getAttribute("data-msg")));
    });
    document.getElementById("btn-send-free-card").addEventListener("click", () => {
      const user = Logic.getUserById(UI.activeChatUserId);
      if (!user) return;
      const overlaps = Logic.getOverlappingSlots(Logic.getMyFreeSlots(), user.freeSlots);
      const label = overlaps.length ? overlaps.map(Logic.slotLabel).join("・") : "共通の空きコマ";
      UI.sendChatText(`📅 共通の空きコマ【${label}】で一緒に過ごしませんか？`);
    });

    // MyPage
    document.getElementById("mp-avatar-file").addEventListener("change", e => readUploadedAvatar(e.target, "mp-avatar-preview"));
    document.getElementById("btn-mp-random-avatar").addEventListener("click", () => {
      avatarCycleIndex = (avatarCycleIndex + 1) % Data.ANONYMOUS_AVATARS.length;
      const av = Data.ANONYMOUS_AVATARS[avatarCycleIndex];
      Logic.state.currentUser.avatar = av;
      Logic.saveState();
      document.getElementById("mp-avatar-preview").src = av;
      UI.showToast("アイコンを切り替えました");
    });
    document.querySelectorAll(".profile-row-card[data-edit-field]").forEach(row => {
      row.addEventListener("click", () => openMyPageFieldEditor(row.getAttribute("data-edit-field")));
    });
    document.getElementById("mp-urgent-toggle").addEventListener("change", e => {
      Logic.state.currentUser.isImmediate = e.target.checked;
      Logic.saveState();
      UI.updateHeaderAndBadges();
      UI.renderMyPageProfile();
      UI.showToast(e.target.checked ? "⚡「今日会える！」をオンにしました" : "「今日会える！」をオフにしました");
    });
    document.getElementById("btn-mp-save-all").addEventListener("click", () => {
      Logic.saveState();
      UI.showToast("✅ マイページの設定を保存しました");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    UI.initStaticGraphics();
    bindAuthAndOnboardingEvents();
    bindMainNavigationAndHeaderEvents();
    bindModalsAndEditorsEvents();
    bindChatAndProfileEvents();

    setAuthMode(Logic.state.authMode || "login", { resetInputs: false });

    // Resume screen safely if authenticated
    if (Logic.state.isAuthenticated && Logic.state.hasCompletedOnboarding) {
      UI.showScreen("app");
    } else if (Logic.state.isAuthenticated && Logic.state.screen === "onb-profile") {
      UI.showScreen("onb-profile");
    } else if (Logic.state.isAuthenticated && Logic.state.screen === "onb-timetable") {
      UI.showScreen("onb-timetable");
    } else {
      UI.showScreen("start");
    }
  });
})(window.AkikomaData, window.AkikomaLogic, window.AkikomaUI);
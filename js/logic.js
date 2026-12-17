/* ============================================================================
   空きコマッチング — Business Logic, Strict Free-Slot Engine & Persistent Store
   ============================================================================ */

window.AkikomaLogic = (function (Data) {
  const STORAGE_KEY = "akikoma_app_state_v1";

  function slotKey(dayKey, periodKey) {
    return `${dayKey}-${periodKey}`;
  }

  function slotLabel(key) {
    const [dayKey, periodKey] = String(key).split("-");
    const d = Data.DAYS.find(item => item.key === dayKey);
    const p = Data.PERIODS.find(item => String(item.key) === String(periodKey));
    return `${d ? d.label + "曜" : dayKey}${p ? p.title : periodKey}`;
  }

  /* --------------------------------------------------------------------------
     Slide 6準拠: 厳密な空きコマ判定アルゴリズム
     ・授業〜授業の間、授業〜サークルの間のみ「有効な空きコマ」
     ・登校前、放課後、通常授業〜遠隔授業の間は「対象外」
     -------------------------------------------------------------------------- */
  function analyzeDaySlots(dayKey, timetable) {
    const slots = [];
    for (let p = 1; p <= 6; p++) {
      const k = slotKey(dayKey, p);
      const entry = (timetable && timetable[k]) || { type: "empty", name: "", room: "" };
      slots.push({ period: p, key: k, ...entry });
    }

    const result = [];
    for (let i = 0; i < 6; i++) {
      const cur = slots[i];
      if (cur.type === "free") {
        result.push({ ...cur, status: "valid_free", reason: "空きコマ" });
        continue;
      }

      if (cur.type === "in_person" || cur.type === "club" || cur.type === "remote") {
        result.push({ ...cur, status: cur.type });
        continue;
      }

      let prev = null;
      for (let pi = i - 1; pi >= 0; pi--) {
        if (slots[pi].type !== "empty") {
          prev = slots[pi];
          break;
        }
      }

      let next = null;
      for (let ni = i + 1; ni < 6; ni++) {
        if (slots[ni].type !== "empty") {
          next = slots[ni];
          break;
        }
      }

      if (!prev && !next) {
        result.push({ ...cur, status: "out_of_bounds", reason: "終日空き" });
      } else if (!prev) {
        result.push({ ...cur, status: "out_of_bounds", reason: "登校前" });
      } else if (!next) {
        result.push({ ...cur, status: "out_of_bounds", reason: "放課後" });
      } else if (prev.type === "remote" || next.type === "remote") {
        result.push({ ...cur, status: "remote_gap", reason: "遠隔間" });
      } else {
        result.push({ ...cur, status: "valid_free", reason: "空きコマ" });
      }
    }
    return result;
  }

  function deriveValidFreeSlots(timetable) {
    const valid = [];
    Data.DAYS.forEach(d => {
      analyzeDaySlots(d.key, timetable).forEach(cell => {
        if (cell.status === "valid_free") valid.push(cell.key);
      });
    });
    return valid;
  }

  function getOverlappingSlots(mySlots, partnerSlots) {
    const mySet = new Set(mySlots || []);
    return (partnerSlots || []).filter(k => mySet.has(k));
  }

  /* --------------------------------------------------------------------------
     Initial State Builder & Persistence
     -------------------------------------------------------------------------- */
  function createDefaultState() {
    const defaultFall = JSON.parse(JSON.stringify(Data.TIMETABLE_PRESETS.kyoai));
    const defaultSpring = JSON.parse(JSON.stringify(Data.TIMETABLE_PRESETS.freshman));

    return {
      screen: "start", // start | auth | onb-profile | onb-timetable | app
      authMode: "login", // login | signup
      activeNav: "recommend", // recommend | matching | timetable | chat | profile
      matchingSubTab: "matched", // matched | unmatched | urgent
      mypageSubTab: "profile", // profile | friends | blocked
      activeSemester: "2026-fall",

      isAuthenticated: false,
      hasCompletedOnboarding: false,

      currentUser: {
        email: "souta.tanaka@c.ac.jp",
        university: "共愛学園前橋国際大学",
        name: "そうた",
        department: "経営学部 経営学科",
        grade: "3年",
        gender: "回答しない",
        hobbies: "カフェ巡り、映画鑑賞、ドライブ",
        bio: "はじめまして！カフェ巡りと旅行が大好きです☕ 休日は友達と出かけたり、のんびり映画を観たりしてます！よろしくお願いします😊",
        avatar: Data.ANONYMOUS_AVATARS[0],
        isImmediate: true,
        timetablesBySemester: {
          "2026-fall": defaultFall,
          "2026-spring": defaultSpring
        }
      },

      // Pre-seed 2 realistic conversations (matching Figma Frames 11 & 12) while leaving あかり first in おすすめ!
      matchedUsers: {
        "u_yuki": { matchedAt: "12:34", overlaps: ["thu-2", "tue-5"] },
        "u_rena": { matchedAt: "15:48", overlaps: ["thu-2", "tue-5"] },
        "u_takumi": { matchedAt: "昨日", overlaps: ["thu-2", "tue-3"] }
      },
      // 学期ごとにアンマッチを保持 (Slide 24: アンライクした人はその学期はおすすめされない)
      unmatchedBySemester: {
        "2026-fall": [
          { userId: "u_kenta", date: "05/10", overlaps: ["thu-2"] }
        ],
        "2026-spring": []
      },
      friendIds: ["u_yuki"],
      blockedIds: [],

      unreadCounts: {
        "u_yuki": 2,
        "u_rena": 1,
        "u_takumi": 0
      },
      chatHistories: {
        "u_yuki": [
          { sender: "partner", text: "おつかれ〜\n今日って空きコマある？", time: "12:34", read: true },
          { sender: "me", text: "うん！\nちょうど木2が空いてるよ！", time: "12:36", read: true },
          { sender: "partner", text: "マジで！？\nじゃあその時間にどこかで会えない？カフェとか行きたいんだけど", time: "12:37", read: true },
          { sender: "me", text: "いいよ！どこ行く？\n生協前のカフェとかどう？", time: "12:38", read: true },
          { sender: "partner", text: "いいね！じゃあ10:40くらいにカフェの前で！", time: "12:40", read: false },
          { sender: "partner", text: "楽しみにしてるね〜", time: "12:41", read: false }
        ],
        "u_rena": [
          { sender: "partner", text: "マッチありがとうございます！\n木2で一緒にお話しましょう✈️", time: "15:48", read: false }
        ],
        "u_takumi": [
          { sender: "partner", text: "はじめまして！おすすめの映画あったら教えてほしいです🎬", time: "昨日", read: true }
        ]
      },

      filters: {
        day: "",
        dept: "",
        grade: "",
        urgentOnly: false,
        friendsOnly: false
      }
    };
  }

  let AppState = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return { ...createDefaultState(), ...parsed };
    } catch (e) {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(AppState));
    } catch (e) {
      // ignore storage quota / private mode issues
    }
  }

  function resetDemoState() {
    AppState = createDefaultState();
    saveState();
    return AppState;
  }

  function startFreshAccount(email, university, name, avatar) {
    const fresh = createDefaultState();
    fresh.screen = "onb-profile";
    fresh.authMode = "signup";
    fresh.isAuthenticated = true;
    fresh.hasCompletedOnboarding = false;
    fresh.matchedUsers = {};
    fresh.unmatchedBySemester = { "2026-fall": [], "2026-spring": [] };
    fresh.friendIds = [];
    fresh.blockedIds = [];
    fresh.unreadCounts = {};
    fresh.chatHistories = {};
    fresh.currentUser.timetablesBySemester = {
      "2026-fall": {},
      "2026-spring": {}
    };
    fresh.currentUser.email = email;
    fresh.currentUser.university = university;
    fresh.currentUser.name = name || "";
    fresh.currentUser.department = "";
    fresh.currentUser.grade = "";
    fresh.currentUser.hobbies = "";
    fresh.currentUser.bio = "";
    fresh.currentUser.avatar = avatar || Data.ANONYMOUS_AVATARS[0];
    AppState = fresh;
    saveState();
    return AppState;
  }

  function getMyTimetable() {
    const map = AppState.currentUser.timetablesBySemester || {};
    if (!map[AppState.activeSemester]) map[AppState.activeSemester] = {};
    return map[AppState.activeSemester];
  }

  function getMyFreeSlots() {
    return deriveValidFreeSlots(getMyTimetable());
  }

  function countUsersSharingSlots(slotKeys) {
    const selected = new Set(slotKeys || []);
    if (selected.size === 0) return 0;
    return Data.DEMO_USERS.filter(user =>
      (user.freeSlots || []).some(slot => selected.has(slot))
    ).length;
  }

  function setSlot(key, entry) {
    const tt = getMyTimetable();
    if (!entry || entry.type === "empty") {
      tt[key] = { type: "empty", name: "", room: "" };
    } else {
      tt[key] = {
        type: entry.type,
        name: entry.name || "予定",
        room: entry.room || "",
        color: entry.color != null ? entry.color : Math.floor(Math.random() * 5)
      };
    }
    saveState();
  }

  function applyTimetablePreset(presetKey) {
    const preset = Data.TIMETABLE_PRESETS[presetKey] || {};
    AppState.currentUser.timetablesBySemester[AppState.activeSemester] = JSON.parse(JSON.stringify(preset));
    saveState();
  }

  function toggleSemester() {
    AppState.activeSemester = AppState.activeSemester === "2026-fall" ? "2026-spring" : "2026-fall";
    saveState();
    return AppState.activeSemester;
  }

  function getSemesterLabel(key) {
    const found = Data.SEMESTERS.find(s => s.key === (key || AppState.activeSemester));
    return found ? found.label : AppState.activeSemester;
  }

  /* --------------------------------------------------------------------------
     Matching, Filtering, Unmatch (Semester-Scoped), Friends & Block Logic
     -------------------------------------------------------------------------- */
  function getBlockedSet() {
    return new Set(AppState.blockedIds || []);
  }

  function getFriendSet() {
    return new Set(AppState.friendIds || []);
  }

  function getSemesterUnmatchedList() {
    return (AppState.unmatchedBySemester && AppState.unmatchedBySemester[AppState.activeSemester]) || [];
  }

  function getSemesterUnmatchedSet() {
    return new Set(getSemesterUnmatchedList().map(item => item.userId));
  }

  function passesUserFilters(user, overlappingSlots, opts = {}) {
    const f = AppState.filters;
    if (f.day && !overlappingSlots.some(k => k.startsWith(f.day + "-"))) return false;
    if (f.dept && user.department !== f.dept) return false;
    if (f.grade && user.grade !== f.grade) return false;
    if (f.urgentOnly && !user.isImmediate) return false;
    if (opts.allowFriendFilter && f.friendsOnly && !getFriendSet().has(user.id)) return false;
    // Note: 性別フィルタおよびフリーワード名前検索はSlide 24準拠により存在しない
    return true;
  }

  function getRecommendCandidates() {
    const mySlots = getMyFreeSlots();
    const matched = AppState.matchedUsers || {};
    const unmatched = getSemesterUnmatchedSet();
    const blocked = getBlockedSet();

    const list = [];
    Data.DEMO_USERS.forEach(user => {
      if (blocked.has(user.id)) return;
      if (matched[user.id]) return;
      if (unmatched.has(user.id)) return;

      const overlaps = getOverlappingSlots(mySlots, user.freeSlots);
      if (overlaps.length === 0) return;

      if (!passesUserFilters(user, overlaps, { allowFriendFilter: false })) return;

      list.push({ user, overlappingSlots: overlaps });
    });

    // Sort by overlap count descending (keep あかり near top when matched)
    list.sort((a, b) => b.overlappingSlots.length - a.overlappingSlots.length);
    return list;
  }

  function getMatchedList() {
    const mySlots = getMyFreeSlots();
    const blocked = getBlockedSet();
    const matched = AppState.matchedUsers || {};

    return Data.DEMO_USERS
      .filter(u => Boolean(matched[u.id]) && !blocked.has(u.id))
      .map(u => {
        const overlaps = getOverlappingSlots(mySlots, u.freeSlots);
        const displayOverlaps = overlaps.length > 0 ? overlaps : (matched[u.id].overlaps || u.freeSlots);
        return { user: u, overlappingSlots: displayOverlaps, meta: matched[u.id] };
      })
      .filter(item => passesUserFilters(item.user, item.overlappingSlots, { allowFriendFilter: true }));
  }

  function getUrgentTodayList() {
    const mySlots = getMyFreeSlots();
    const blocked = getBlockedSet();
    const unmatched = getSemesterUnmatchedSet();

    return Data.DEMO_USERS
      .filter(u => u.isImmediate && !blocked.has(u.id) && !unmatched.has(u.id))
      .map(u => ({
        user: u,
        overlappingSlots: getOverlappingSlots(mySlots, u.freeSlots),
        isMatched: Boolean(AppState.matchedUsers[u.id])
      }))
      .filter(item => item.overlappingSlots.length > 0)
      .filter(item => passesUserFilters(item.user, item.overlappingSlots, { allowFriendFilter: false }));
  }

  function swipeLike(userId) {
    const user = Data.DEMO_USERS.find(u => u.id === userId);
    if (!user) return { matched: false };

    const overlaps = getOverlappingSlots(getMyFreeSlots(), user.freeSlots);
    const displayOverlaps = overlaps.length > 0 ? overlaps : user.freeSlots;

    if (user.likesMe) {
      const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      AppState.matchedUsers[user.id] = { matchedAt: now, overlaps: displayOverlaps };

      if (!AppState.chatHistories[user.id]) {
        AppState.chatHistories[user.id] = [
          {
            sender: "partner",
            text: `マッチありがとうございます！${displayOverlaps.map(slotLabel).join("・")}が空いてますね😊 よかったらお話ししませんか？`,
            time: now,
            read: false
          }
        ];
        AppState.unreadCounts[user.id] = 1;
      }
      saveState();
      return { matched: true, user, overlaps: displayOverlaps };
    }

    // One-sided like recorded cleanly by moving user to current semester pending/unshown or matched in demo
    // For smooth prototype testing, mark them in semester queue so they don't repeat endlessly
    addSemesterUnmatched(user.id, displayOverlaps, "いいね送信済");
    return { matched: false, user, pending: true };
  }

  function addSemesterUnmatched(userId, overlaps, customDate) {
    if (!AppState.unmatchedBySemester[AppState.activeSemester]) {
      AppState.unmatchedBySemester[AppState.activeSemester] = [];
    }
    const list = AppState.unmatchedBySemester[AppState.activeSemester];
    if (!list.some(x => x.userId === userId)) {
      const today = new Date();
      const dateStr = customDate || `${String(today.getMonth() + 1).padStart(2, "0")}/${String(today.getDate()).padStart(2, "0")}`;
      list.unshift({ userId, date: dateStr, overlaps: overlaps || [] });
    }
    saveState();
  }

  function swipeUnlike(userId) {
    const user = Data.DEMO_USERS.find(u => u.id === userId);
    if (!user) return;
    const overlaps = getOverlappingSlots(getMyFreeSlots(), user.freeSlots);
    addSemesterUnmatched(userId, overlaps);
  }

  function clearSemesterUnmatched() {
    AppState.unmatchedBySemester[AppState.activeSemester] = [];
    saveState();
  }

  function restoreUnmatchedUser(userId) {
    const list = getSemesterUnmatchedList();
    AppState.unmatchedBySemester[AppState.activeSemester] = list.filter(x => x.userId !== userId);
    saveState();
  }

  function toggleFriend(userId) {
    const idx = AppState.friendIds.indexOf(userId);
    let added = false;
    if (idx >= 0) {
      AppState.friendIds.splice(idx, 1);
    } else {
      AppState.friendIds.push(userId);
      added = true;
    }
    saveState();
    return added;
  }

  function blockUser(userId) {
    if (!AppState.blockedIds.includes(userId)) {
      AppState.blockedIds.push(userId);
    }
    delete AppState.matchedUsers[userId];
    AppState.friendIds = AppState.friendIds.filter(id => id !== userId);
    AppState.unreadCounts[userId] = 0;
    saveState();
  }

  function unblockUser(userId) {
    AppState.blockedIds = AppState.blockedIds.filter(id => id !== userId);
    saveState();
  }

  /* --------------------------------------------------------------------------
     Chat Helpers & Total Unread Counter (Slide 33 通知数表示対応)
     -------------------------------------------------------------------------- */
  function getTotalUnreadCount() {
    const blocked = getBlockedSet();
    let total = 0;
    Object.keys(AppState.matchedUsers || {}).forEach(uid => {
      if (!blocked.has(uid)) {
        total += (AppState.unreadCounts[uid] || 0);
      }
    });
    return total;
  }

  function markChatRead(userId) {
    AppState.unreadCounts[userId] = 0;
    const msgs = AppState.chatHistories[userId] || [];
    msgs.forEach(m => { m.read = true; });
    saveState();
  }

  function appendChatMessage(userId, sender, text) {
    if (!AppState.chatHistories[userId]) AppState.chatHistories[userId] = [];
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    AppState.chatHistories[userId].push({
      sender,
      text,
      time: now,
      read: sender === "me" ? true : false
    });
    if (sender === "partner") {
      AppState.unreadCounts[userId] = (AppState.unreadCounts[userId] || 0) + 1;
    }
    saveState();
    return now;
  }

  function getUserById(userId) {
    return Data.DEMO_USERS.find(u => u.id === userId);
  }

  function hasActiveFilters() {
    const f = AppState.filters;
    return Boolean(f.day || f.dept || f.grade || f.urgentOnly || f.friendsOnly);
  }

  return {
    get state() { return AppState; },
    slotKey,
    slotLabel,
    analyzeDaySlots,
    deriveValidFreeSlots,
    getOverlappingSlots,
    getMyTimetable,
    getMyFreeSlots,
    countUsersSharingSlots,
    setSlot,
    applyTimetablePreset,
    toggleSemester,
    getSemesterLabel,
    getBlockedSet,
    getFriendSet,
    getSemesterUnmatchedList,
    getRecommendCandidates,
    getMatchedList,
    getUrgentTodayList,
    swipeLike,
    swipeUnlike,
    clearSemesterUnmatched,
    restoreUnmatchedUser,
    toggleFriend,
    blockUser,
    unblockUser,
    getTotalUnreadCount,
    markChatRead,
    appendChatMessage,
    getUserById,
    hasActiveFilters,
    saveState,
    resetDemoState,
    startFreshAccount
  };
})(window.AkikomaData);

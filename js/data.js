/* ============================================================================
   空きコマッチング — Domain Constants, Presets, SVG Mascot & Demo Data
   ============================================================================ */

window.AkikomaData = (function () {
  const DAYS = [
    { key: "mon", label: "月" },
    { key: "tue", label: "火" },
    { key: "wed", label: "水" },
    { key: "thu", label: "木" },
    { key: "fri", label: "金" }
  ];

  // Figma Frame 6 & 15 準拠の時間割 + 遠隔行
  const PERIODS = [
    { key: 1, label: "1", title: "1限", time: "08:50\n10:20" },
    { key: 2, label: "2", title: "2限", time: "10:30\n12:00" },
    { key: 3, label: "3", title: "3限", time: "12:40\n14:10" },
    { key: 4, label: "4", title: "4限", time: "14:20\n15:50" },
    { key: 5, label: "5", title: "5限", time: "16:00\n17:30" },
    { key: 6, label: "6", title: "6限", time: "17:40\n19:10" },
    { key: "remote", label: "遠隔", title: "遠隔", time: "OD/\n自宅" }
  ];

  const SEMESTERS = [
    { key: "2026-fall", label: "2026 後期" },
    { key: "2026-spring", label: "2026 前期" }
  ];

  // Slide 28/29 + Figma記載の学部・コース
  const DEPARTMENTS = [
    "国際社会学部 国際コース",
    "国際社会学部 英語コース",
    "国際社会学部 経営コース",
    "国際社会学部 学校教育コース",
    "国際社会学部 心理・人間文化コース",
    "デジタル共創学部",
    "経済学部 経済学科",
    "経営学部 経営学科",
    "理工学部 情報工学科",
    "文学部 日本文学科",
    "看護学部 看護学科",
    "法学部 法律学科"
  ];

  const COURSE_QUICK_PRESETS = [
    "DX事情Ⅰ",
    "情報倫理",
    "チャペルアワー",
    "Spoken English",
    "チーム開発演習Ⅰ",
    "基礎演習Ⅰ",
    "情報セキュリティ",
    "キリスト教概論Ⅰ",
    "情報数学",
    "経済学概論Ⅰ",
    "フットサル概論"
  ];

  // スライド3ノート: メールアドレスから大学を自動判別
  function resolveUniversityFromEmail(email) {
    const lower = (email || "").trim().toLowerCase();
    if (lower.endsWith("@c.ac.jp") || lower.endsWith("@kyoai.ac.jp")) {
      return { valid: true, university: "共愛学園前橋国際大学" };
    }
    if (lower.endsWith("@univ.jp")) {
      return { valid: true, university: "空きコマ体験版大学" };
    }
    if (/\.ac\.jp$/.test(lower)) {
      return { valid: true, university: "認証済キャンパス大学" };
    }
    return { valid: false, university: "" };
  }

  // パズルピースマスコット SVG (Mint + Yellow)
  function getMascotSVG(width = 64) {
    const height = Math.round(width * 0.56);
    return `
      <svg width="${width}" height="${height}" viewBox="0 0 120 68" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <line x1="34" y1="4" x2="38" y2="12" stroke="#2A9D98" stroke-width="4" stroke-linecap="round"/>
        <line x1="47" y1="2" x2="47" y2="11" stroke="#2A9D98" stroke-width="4" stroke-linecap="round"/>
        <line x1="74" y1="2" x2="74" y2="11" stroke="#F4A236" stroke-width="4" stroke-linecap="round"/>
        <line x1="87" y1="4" x2="83" y2="12" stroke="#F4A236" stroke-width="4" stroke-linecap="round"/>

        <!-- Mint Puzzle Piece -->
        <rect x="14" y="16" width="44" height="44" rx="10" fill="#8FD3C7" stroke="#5EB5A6" stroke-width="3"/>
        <circle cx="58" cy="38" r="8" fill="#8FD3C7" stroke="#5EB5A6" stroke-width="3"/>
        <circle cx="58" cy="38" r="6.5" fill="#8FD3C7"/>
        <circle cx="29" cy="34" r="2.6" fill="#233339"/>
        <circle cx="43" cy="34" r="2.6" fill="#233339"/>
        <path d="M31 41C33 44 39 44 41 41" stroke="#233339" stroke-width="2.5" stroke-linecap="round"/>

        <!-- Yellow Puzzle Piece -->
        <rect x="62" y="16" width="44" height="44" rx="10" fill="#F9D56E" stroke="#E5B03B" stroke-width="3"/>
        <circle cx="62" cy="38" r="7.5" fill="#8FD3C7"/>
        <circle cx="77" cy="34" r="2.6" fill="#233339"/>
        <circle cx="91" cy="34" r="2.6" fill="#233339"/>
        <path d="M79 41C81 44 87 44 89 41" stroke="#233339" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    `;
  }

  // 高品質オフラインSVGポートレート生成 (外部URL切れをゼロにする)
  function createAvatarSVG({ bg, shirt, hair, skin, hairStyle = "short", accent = "#ffffff", glasses = false, emoji = "" }) {
    let hairPath = "";
    if (hairStyle === "long") {
      hairPath = `<path d="M30 48 C28 22 72 22 70 48 L72 78 C66 74 62 72 60 66 L40 66 C38 72 34 74 28 78 Z" fill="${hair}"/>`;
    } else if (hairStyle === "bob") {
      hairPath = `<path d="M29 48 C29 20 71 20 71 48 L72 64 C65 62 63 58 60 58 L40 58 C37 58 35 62 28 64 Z" fill="${hair}"/>`;
    } else {
      hairPath = `<path d="M32 45 C32 22 68 22 68 45 C63 34 55 31 50 31 C43 31 36 35 32 45 Z" fill="${hair}"/>`;
    }
    const glassesSVG = glasses
      ? `<circle cx="43" cy="46" r="4.5" fill="none" stroke="#334155" stroke-width="1.5"/>
         <circle cx="57" cy="46" r="4.5" fill="none" stroke="#334155" stroke-width="1.5"/>
         <line x1="47.5" y1="46" x2="52.5" y2="46" stroke="#334155" stroke-width="1.5"/>`
      : "";
    const emojiBadge = emoji
      ? `<circle cx="79" cy="21" r="11" fill="#ffffff" opacity="0.92"/><text x="79" y="25" font-size="12" text-anchor="middle">${emoji}</text>`
      : "";

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect width="100" height="100" fill="${bg}"/>
      <circle cx="18" cy="20" r="14" fill="${accent}" opacity="0.3"/>
      <circle cx="84" cy="82" r="18" fill="${accent}" opacity="0.25"/>
      ${hairPath}
      <path d="M24 100 C25 76 38 70 50 70 C62 70 75 76 76 100 Z" fill="${shirt}"/>
      <rect x="44" y="60" width="12" height="14" rx="5" fill="${skin}"/>
      <circle cx="50" cy="46" r="16" fill="${skin}"/>
      ${hairStyle === "short" ? hairPath : `<path d="M33 44 C36 28 64 28 67 44 C60 36 42 35 33 44 Z" fill="${hair}"/>`}
      <circle cx="43" cy="46" r="1.9" fill="#233339"/>
      <circle cx="57" cy="46" r="1.9" fill="#233339"/>
      ${glassesSVG}
      <path d="M46 53 Q50 56 54 53" fill="none" stroke="#c26b5c" stroke-width="1.8" stroke-linecap="round"/>
      ${emojiBadge}
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  // 匿名用アイコンプリセット (Slide 24: 匿名OK 写真なんでも可能)
  const ANONYMOUS_AVATARS = [
    createAvatarSVG({ bg: "#d7f0ec", shirt: "#4ba39b", hair: "#2b3a42", skin: "#f9d5bb", hairStyle: "short", emoji: "🧩" }),
    createAvatarSVG({ bg: "#fff0b8", shirt: "#f59e0b", hair: "#4a3525", skin: "#fce0c8", hairStyle: "bob", emoji: "☕" }),
    createAvatarSVG({ bg: "#e0f2fe", shirt: "#1985a1", hair: "#1e293b", skin: "#f7d3ba", hairStyle: "short", glasses: true, emoji: "💻" }),
    createAvatarSVG({ bg: "#fce7f3", shirt: "#ec4899", hair: "#5c4033", skin: "#fde2cf", hairStyle: "long", emoji: "📚" })
  ];

  // 時間割プリセット (木曜2限・火曜3限が空く時間割 & 遠隔ギャップ除外検証用)
  const TIMETABLE_PRESETS = {
    kyoai: {
      "mon-3": { type: "in_person", name: "Spoken English", room: "未登録", color: 3 },
      "mon-remote": { type: "remote", name: "英語オンデマンド", room: "OD", color: 2 },
      "tue-2": { type: "in_person", name: "情報倫理", room: "1206", color: 1 },
      "tue-3": { type: "empty", name: "", room: "" }, // 真の空きコマ (2限〜4限の間)
      "tue-4": { type: "in_person", name: "キリスト教概論Ⅰ", room: "未登録", color: 2 },
      "tue-5": { type: "empty", name: "", room: "" }, // 真の空きコマ (授業〜6限の間)
      "tue-6": { type: "in_person", name: "フットサル概論", room: "済", color: 0 },
      "wed-2": { type: "in_person", name: "チャペルアワー", room: "1101", color: 2 },
      "wed-3": { type: "in_person", name: "基礎演習Ⅰ", room: "未登録", color: 0 },
      "wed-4": { type: "empty", name: "", room: "" }, // 遠隔間なら除外される確認用
      "wed-5": { type: "remote", name: "メディア論(遠隔)", room: "Zoom", color: 2 },
      "wed-6": { type: "in_person", name: "経済学概論Ⅰ", room: "済", color: 0 },
      "thu-1": { type: "in_person", name: "DX事情Ⅰ", room: "未登録", color: 0 },
      "thu-2": { type: "empty", name: "", room: "" }, // ★木2 真の空きコマ (活動日)
      "thu-3": { type: "in_person", name: "情報セキュリティ", room: "未登録", color: 0 },
      "thu-4": { type: "in_person", name: "情報数学", room: "未登録", color: 0 },
      "fri-3": { type: "in_person", name: "データサイエンス", room: "2104", color: 1 },
      "fri-4": { type: "in_person", name: "Unified English 108", room: "未登録", color: 0 }
    },
    freshman: {
      "mon-1": { type: "in_person", name: "基礎ゼミ", room: "1102", color: 0 },
      "mon-2": { type: "empty", name: "", room: "" },
      "mon-3": { type: "in_person", name: "現代社会論", room: "2201", color: 1 },
      "tue-2": { type: "in_person", name: "英語コミュニケーション", room: "1303", color: 4 },
      "tue-3": { type: "empty", name: "", room: "" },
      "tue-4": { type: "club", name: "軽音楽サークル", room: "部室", color: 4 },
      "wed-2": { type: "in_person", name: "チャペルアワー", room: "1101", color: 2 },
      "thu-1": { type: "in_person", name: "情報リテラシー", room: "PC室", color: 0 },
      "thu-2": { type: "empty", name: "", room: "" },
      "thu-3": { type: "in_person", name: "キャリアデザイン", room: "1105", color: 3 },
      "fri-2": { type: "in_person", name: "スポーツ実技", room: "体育館", color: 1 }
    },
    clear: {}
  };

  // サンプルアカウント (Google Chooser: Frame 3)
  const GOOGLE_DEMO_ACCOUNTS = [
    {
      name: "そうた（体験ユーザー）",
      email: "souta.tanaka@c.ac.jp",
      department: "経営学部 経営学科",
      grade: "3年",
      avatar: ANONYMOUS_AVATARS[0],
      isCampus: true
    },
    {
      name: "たろう@情報コース",
      email: "taro.sato@c.ac.jp",
      department: "国際社会学部 経営コース",
      grade: "2年",
      avatar: ANONYMOUS_AVATARS[2],
      isCampus: true
    },
    {
      name: "体験版ゲストアカウント",
      email: "dummy001@univ.jp",
      department: "デジタル共創学部",
      grade: "1年",
      avatar: ANONYMOUS_AVATARS[1],
      isCampus: true
    },
    {
      name: "個人用 Gmail アカウント（非学内テスト）",
      email: "personal.user@gmail.com",
      department: "",
      grade: "",
      avatar: createAvatarSVG({ bg: "#e2e8f0", shirt: "#64748b", hair: "#334155", skin: "#f5cba7" }),
      isCampus: false
    }
  ];

  // ダミー学生生成ヘルパー (Figma Frames 7〜12 準拠 + 実タイムテーブル付き)
  function makeTimetableWithFreeSlots(freeKeys) {
    const tt = {
      "mon-1": { type: "in_person", name: "情報", color: 0 },
      "mon-2": { type: "in_person", name: "経済", color: 4 },
      "mon-3": { type: "in_person", name: "体育", color: 2 },
      "tue-1": { type: "in_person", name: "英語", color: 4 },
      "tue-2": { type: "in_person", name: "数学", color: 1 },
      "tue-4": { type: "in_person", name: "心理", color: 3 },
      "wed-1": { type: "in_person", name: "経済", color: 0 },
      "wed-2": { type: "in_person", name: "英語", color: 0 },
      "wed-3": { type: "in_person", name: "数学", color: 1 },
      "thu-1": { type: "in_person", name: "数学", color: 0 },
      "thu-3": { type: "in_person", name: "体育", color: 2 },
      "thu-4": { type: "in_person", name: "日本史", color: 4 },
      "fri-1": { type: "in_person", name: "英語", color: 0 },
      "fri-2": { type: "in_person", name: "経済", color: 1 },
      "fri-3": { type: "in_person", name: "情報", color: 2 }
    };
    // Ensure bounding classes exist around requested freeKeys
    freeKeys.forEach(k => {
      tt[k] = { type: "empty", name: "" };
      if (k === "tue-3") {
        tt["tue-2"] = tt["tue-2"] || { type: "in_person", name: "情報倫理", color: 1 };
        tt["tue-4"] = tt["tue-4"] || { type: "in_person", name: "心理", color: 3 };
      }
      if (k === "thu-2") {
        tt["thu-1"] = tt["thu-1"] || { type: "in_person", name: "DX事情", color: 0 };
        tt["thu-3"] = tt["thu-3"] || { type: "in_person", name: "体育", color: 2 };
      }
      if (k === "tue-5") {
        tt["tue-4"] = tt["tue-4"] || { type: "in_person", name: "心理", color: 3 };
        tt["tue-6"] = { type: "club", name: "サークル", color: 4 };
      }
    });
    return tt;
  }

  const DEMO_USERS = [
    {
      id: "u_akari",
      name: "あかり",
      department: "経済学部 経済学科",
      grade: "3年",
      gender: "女性",
      hobbies: "カフェ巡り、旅行、映画鑑賞",
      bio: "お休みの日はカフェや映画館でリフレッシュしています！火3や木2に学内でお話しできる人募集中です☕",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["tue-3", "thu-2"],
      timetable: makeTimetableWithFreeSlots(["tue-3", "thu-2"]),
      avatar: createAvatarSVG({ bg: "#fde8d7", shirt: "#f5e6d8", hair: "#6b3e26", skin: "#fde0cc", hairStyle: "long", emoji: "☕" })
    },
    {
      id: "u_haruki",
      name: "はるき",
      department: "経済学部 経済学科",
      grade: "4年",
      gender: "男性",
      hobbies: "旅行、カフェ巡り、写真",
      bio: "美味しいご飯屋さん知っている人、木曜2限に一緒にランチ行きましょう！",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3"]),
      avatar: createAvatarSVG({ bg: "#d9f0ea", shirt: "#3b5b6b", hair: "#2b2b2b", skin: "#f7d4b8", hairStyle: "short", emoji: "📸" })
    },
    {
      id: "u_mio",
      name: "みお",
      department: "文学部 日本文学科",
      grade: "3年",
      gender: "女性",
      hobbies: "映画鑑賞、読書、カフェ",
      bio: "空きコマは図書館かカフェで本を読んだりしています。今日会える人ぜひ！",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-5"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-5"]),
      avatar: createAvatarSVG({ bg: "#fff2cc", shirt: "#f8b4c4", hair: "#4a2c2a", skin: "#ffe3d0", hairStyle: "bob", emoji: "📖" })
    },
    {
      id: "u_yuto",
      name: "ゆうと",
      department: "理工学部 情報工学科",
      grade: "4年",
      gender: "男性",
      hobbies: "ジム、ドライブ、音楽",
      bio: "体を動かすことが好きです！木2の合間に学食でお昼食べましょう。",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3"]),
      avatar: createAvatarSVG({ bg: "#dbeafe", shirt: "#2563eb", hair: "#1e293b", skin: "#f4cbb0", hairStyle: "short", glasses: true, emoji: "🎧" })
    },
    {
      id: "u_sakura",
      name: "さくら",
      department: "看護学部 看護学科",
      grade: "2年",
      gender: "女性",
      hobbies: "料理、カフェ、映画、音楽",
      bio: "カフェ巡りが好きです！学内のおすすめスポット教えてください！",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3", "tue-5"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3", "tue-5"]),
      avatar: createAvatarSVG({ bg: "#fce7f3", shirt: "#fb7185", hair: "#5c3a21", skin: "#fde1cf", hairStyle: "long", emoji: "🌸" })
    },
    {
      id: "u_riku",
      name: "りく",
      department: "法学部 法律学科",
      grade: "3年",
      gender: "男性",
      hobbies: "サッカー、映画、音楽",
      bio: "友達とお話しできたら嬉しいです！よろしくお願いします！",
      isImmediate: true,
      likesMe: false,
      freeSlots: ["thu-2"],
      timetable: makeTimetableWithFreeSlots(["thu-2"]),
      avatar: createAvatarSVG({ bg: "#e2f5ec", shirt: "#059669", hair: "#1f2937", skin: "#f3c9ad", hairStyle: "short", emoji: "⚽" })
    },
    {
      id: "u_rei",
      name: "れい",
      department: "デジタル共創学部",
      grade: "1年",
      gender: "男性",
      hobbies: "K-POP、UIデザイン、スイーツ",
      bio: "チーム開発演習のアイデア出しとか雑談できる友達を探しています！",
      isImmediate: false,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3"]),
      avatar: createAvatarSVG({ bg: "#ede9fe", shirt: "#6366f1", hair: "#27272a", skin: "#fae0ca", hairStyle: "short", emoji: "🎨" })
    },
    {
      id: "u_saori",
      name: "さおり",
      department: "国際社会学部 心理・人間文化コース",
      grade: "2年",
      gender: "女性",
      hobbies: "音楽鑑賞、カフェ巡り、読書",
      bio: "音楽を聴いたり本を読んだりして、まったり過ごすのが好きです♪",
      isImmediate: false,
      likesMe: true,
      freeSlots: ["tue-3", "tue-5"],
      timetable: makeTimetableWithFreeSlots(["tue-3", "tue-5"]),
      avatar: createAvatarSVG({ bg: "#fef3c7", shirt: "#14b8a6", hair: "#6f4e37", skin: "#ffe2ce", hairStyle: "bob", emoji: "🎵" })
    },
    {
      id: "u_takumi",
      name: "たくみ",
      department: "理工学部 情報工学科",
      grade: "3年",
      gender: "男性",
      hobbies: "映画鑑賞、スポーツ、ゲーム",
      bio: "プログラミングやゲームの話ができると嬉しいです！木2フリーです。",
      isImmediate: false,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3"]),
      avatar: createAvatarSVG({ bg: "#e0f2fe", shirt: "#0284c7", hair: "#111827", skin: "#f2c8ac", hairStyle: "short", glasses: true, emoji: "🎮" })
    },
    {
      id: "u_rena",
      name: "れな",
      department: "国際社会学部 国際コース",
      grade: "2年",
      gender: "女性",
      hobbies: "海外旅行、英会話、スタバ",
      bio: "留学や英語学習に興味がある方と空きコマにおしゃべりしたいです！",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-5"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-5"]),
      avatar: createAvatarSVG({ bg: "#ffedd5", shirt: "#f97316", hair: "#78350f", skin: "#f9d6be", hairStyle: "long", emoji: "✈️" })
    },
    {
      id: "u_ryota",
      name: "りょうた",
      department: "国際社会学部 経営コース",
      grade: "4年",
      gender: "男性",
      hobbies: "映画、スニーカー、珈琲",
      bio: "おすすめの映画あったら教えてほしいです🎬",
      isImmediate: false,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3"]),
      avatar: createAvatarSVG({ bg: "#dcfce7", shirt: "#16a34a", hair: "#18181b", skin: "#f1c7ab", hairStyle: "short", emoji: "🎬" })
    },
    {
      id: "u_natsuki",
      name: "なつき",
      department: "国際社会学部 学校教育コース",
      grade: "2年",
      gender: "回答しない",
      hobbies: "教育ボランティア、ボードゲーム",
      bio: "教職課程を取っている人とも他コースの人とも繋がりたいです！",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-3"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-3"]),
      avatar: createAvatarSVG({ bg: "#f1f5f9", shirt: "#4ba39b", hair: "#3f2e21", skin: "#fbe0ca", hairStyle: "bob", emoji: "🎲" })
    },
    {
      id: "u_yuki",
      name: "ゆうき",
      department: "経済学部 経済学科",
      grade: "4年",
      gender: "女性",
      hobbies: "カフェ、ドラマ、ドライブ",
      bio: "授業とサークルの間に一緒にお茶できると嬉しいです！",
      isImmediate: true,
      likesMe: true,
      freeSlots: ["thu-2", "tue-5"],
      timetable: makeTimetableWithFreeSlots(["thu-2", "tue-5"]),
      avatar: createAvatarSVG({ bg: "#fae8ff", shirt: "#a855f7", hair: "#4a2c2a", skin: "#fde1d0", hairStyle: "long", emoji: "🍮" })
    },
    {
      id: "u_kenta",
      name: "けんた",
      department: "国際社会学部 英語コース",
      grade: "1年",
      gender: "男性",
      hobbies: "アニメ、ゲーム、卓球",
      bio: "1年生です！まだ友達少ないので気軽に話しかけてください！",
      isImmediate: false,
      likesMe: false,
      freeSlots: ["thu-2"],
      timetable: makeTimetableWithFreeSlots(["thu-2"]),
      avatar: createAvatarSVG({ bg: "#e0f7fa", shirt: "#00838f", hair: "#1e293b", skin: "#f6d2b6", hairStyle: "short", emoji: "🏓" })
    }
  ];

  return {
    DAYS,
    PERIODS,
    SEMESTERS,
    DEPARTMENTS,
    COURSE_QUICK_PRESETS,
    TIMETABLE_PRESETS,
    GOOGLE_DEMO_ACCOUNTS,
    ANONYMOUS_AVATARS,
    DEMO_USERS,
    resolveUniversityFromEmail,
    getMascotSVG
  };
})();

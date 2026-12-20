/* ==========================================================================
   projects.js — 사이트의 "내용"을 모두 모아 둔 데이터 파일
   --------------------------------------------------------------------------
   ✔ 이 파일만 고치면 제목, 소개, 작품, 프로필, 연락처가 바뀝니다.
   ✔ 디자인/동작 코드(style.css, script.js)는 건드리지 않아도 됩니다.
   ✔ 글자는 반드시 따옴표("...") 안에 쓰고, 항목 사이에는 쉼표(,)를 넣으세요.
   ✔ 이미지/영상/PDF 경로는 항상 "assets/..." 처럼 상대 경로로 적으세요.
      (맨 앞에 "/" 를 붙이면 GitHub Pages에서 파일이 안 보일 수 있어요.)
   ✔ 정보가 없는 항목은 "" (빈 따옴표)로 두거나 줄을 지우면 화면에서 자동으로 숨겨져요.
   ========================================================================== */

const ARCHIVE = {

  /* ------------------------------------------------------------------
     1) 기본 정보 — HOME 화면의 대형 제목과 소개
     ------------------------------------------------------------------ */
  owner: {
    title: "Beyond Frame.",                     // HOME 제목 (데스크톱에서 한 줄)
    nameKo: "이서현",
    nameEn: "SEOHYUN LEE",
    wordmark: "Seohyun Lee.",                  // 왼쪽 위 이름 워드마크
    subtitle: "Exploring ideas beyond a single medium.",
    subtitle2: "Design, motion & interaction.",
    meta: "Portfolio\nDesign, motion & interaction",   // HOME 왼쪽 위 작은 정보 (\n = 줄바꿈)
    subtitleKo: "하나의 프레임이나 표현 매체에 국한되지 않고, 아이디어를 영상·디자인·캐릭터·세계관·인터랙티브 콘텐츠로 확장합니다.",
    year: "2026",
  },

  /* ------------------------------------------------------------------
     2) 카테고리 — 하단 필터 버튼 ("ALL"은 자동으로 맨 앞에 붙어요)
     ------------------------------------------------------------------ */
  categories: [
    { id: "MOTION" },
    { id: "INTERACTIVE" },
    { id: "BRANDING" },
    { id: "GRAPHIC" },
  ],

  /* ------------------------------------------------------------------
     3) 세계관(연계 프로젝트) — 같은 universe 값을 가진 작품끼리
        상세 화면 아래 RELATED PROJECTS 로 서로 연결돼요.
     ------------------------------------------------------------------ */
  universes: {
    "code-sugar": {
      label: "CODE:SUGAR universe",
      note: "하나의 캐릭터와 세계관이 영상, 인터랙티브 도감, 3D 캐릭터 감상 콘텐츠로 확장된 연계 프로젝트입니다.",
    },
  },

  /* ------------------------------------------------------------------
     4) 작품 목록
     · id        : 작품 번호 (3자리)
     · category  : 위 categories 의 id 중 하나
     · file      : 짧은 파일명 (상단 바에 표시)
     · title(작품명, 화면에 쓰이는 대소문자 그대로) / subtitle / format / type(PROJECT TYPE) / role
     · ai        : { label: "AI 활용 여부", note: "활용 범위 설명" }
     · credits   : 개인 기여도 — [구분, 내용] 목록
                   구분 예) "My work"(내 작업) / "Co-design"(공동) / "By teammate"(팀원 작업) / "Team"(팀 전체)
     · concept   : 작품 소개
     · process   : 제작 과정 (있을 때만 ["01 — ...", "02 — ..."] 형식으로 추가)
     · note      : 작품 설명 아래 작은 안내문 (선택)
     · links     : 버튼 — { label, href, note } (새 탭에서 열려요)
     · universe / relatedLabel : 연계 프로젝트용 (선택)
     · thumb     : 갤러리 썸네일 이미지 (16:9 틀에 표시)
     · thumbFit  : "cover"(틀에 꽉 차게, 기본값) 또는 "contain"(잘리지 않게 전체 표시)
     · thumbPos  : cover일 때 보여줄 위치 (예: "50% 40%")
     · thumbBg   : contain일 때 빈 공간 색 (예: "#F0F0F0")
     · media     : 상세 화면 갤러리
                   이미지 → { type: "image", src: "...", alt: "설명" }
                   영상   → { type: "video", src: "...mp4", poster: "...jpg", alt: "설명" }
     ※ 이미지 확장자가 .jpg / .png / .webp 중 무엇이어도 이름이 맞으면 자동으로 찾아서 보여줘요.
     ------------------------------------------------------------------ */
  projects: [
    {
      id: "001", category: "MOTION", file: "feel_the_music",
      title: "Feel the Music",
      subtitle: "YouTube Music Advertisement",
      format: "Advertisement Video",
      type: "",
      role: "영상 제작",
      ai: { label: "Non-AI", note: "AI를 사용하지 않고 제작한 영상입니다." },
      concept: "음악을 감상하는 경험을 타이포그래피, 앨범 이미지, 사운드 웨이브와 모션 그래픽을 통해 시각적으로 표현한 광고 영상.",
      process: [],
      thumb: "assets/projects/001-feel-the-music/cover.webp",
      media: [
        { type: "video", src: "assets/projects/001-feel-the-music/video.mp4", poster: "assets/projects/001-feel-the-music/cover.webp", alt: "FEEL THE MUSIC 광고 영상" },
      ],
    },
    {
      id: "002", category: "MOTION", file: "code_sugar_opening",
      title: "CODE:SUGAR",
      subtitle: "Opening Sequence",
      format: "Animation / Video",
      type: "Team Project",
      role: "Character Co-design / AI Video Generation & Production",
      ai: { label: "AI-assisted Production", note: "AI를 활용한 영상 생성 및 영상 제작을 담당했습니다." },
      credits: [
        ["My work", "AI를 활용한 영상 생성 및 영상 제작"],
        ["Co-design", "캐릭터 디자인 — 팀원과 공동 진행"],
      ],
      concept: "당분을 탐지하고 별사탕으로 정제하는 외계 캐릭터들의 세계관을 담은 영상 콘텐츠. 캐릭터의 개성과 역할을 시각적 연출과 움직임을 통해 표현했다.",
      process: [],
      universe: "code-sugar", relatedLabel: "Opening Sequence",
      thumb: "assets/projects/002-code-sugar/cover.webp",
      media: [
        { type: "video", src: "assets/projects/002-code-sugar/video.mp4", poster: "assets/projects/002-code-sugar/cover.webp", alt: "CODE:SUGAR 오프닝 시퀀스 영상" },
      ],
    },
    {
      id: "003", category: "INTERACTIVE", file: "sugar_archive",
      title: "Sugar Archive",
      subtitle: "당분 표본 도감",
      format: "Interactive Website",
      type: "Team Universe / Individual Web Production",
      role: "UI Design / Web Production / Sketch / Typography",
      ai: { label: "AI-assisted Design", note: "직접 스케치한 디자인을 기반으로 일부 시각 요소를 AI로 제작했습니다." },
      credits: [
        ["My work", "웹사이트 디자인 및 제작"],
        ["My work", "직접 스케치한 디자인 기반 — 일부 시각 요소는 AI를 활용해 제작"],
        ["My work", "세계관에 사용되는 외계어 타이포그래피 디자인"],
        ["Team", "CODE:SUGAR 세계관 — 팀 프로젝트에서 출발"],
      ],
      concept: "CODE:SUGAR의 세계관 속 캐릭터들이 사용하는 당분 표본 도감을 실제 인터랙티브 웹사이트로 구현한 프로젝트. SF 스타일의 인터페이스, 홀로그램, 표본 분석 데이터, 에너지 신호, 칩 형태의 탐색 시스템을 통해 가상의 세계관을 직접 체험할 수 있는 디지털 콘텐츠로 확장했다.",
      process: [],
      links: [
        { label: "Explore live project", href: "https://iseohyeon64-star.github.io/sugar-archive/" },
      ],
      universe: "code-sugar", relatedLabel: "Interactive Specimen Archive",
      thumb: "assets/projects/003-sugar-archive/01-cover.webp",
      media: [
        { type: "image", src: "assets/projects/003-sugar-archive/01-cover.webp", alt: "SUGAR ARCHIVE — 메인 화면" },
        { type: "image", src: "assets/projects/003-sugar-archive/02-interface.webp", alt: "SUGAR ARCHIVE — 탐색 인터페이스" },
        { type: "image", src: "assets/projects/003-sugar-archive/03-specimen.webp", alt: "SUGAR ARCHIVE — 표본 화면" },
      ],
    },
    {
      id: "004", category: "INTERACTIVE", file: "character_collection",
      title: "Character Collection",
      subtitle: "CODE:SUGAR — NULA & LULA",
      format: "3D Interactive Website",
      type: "Team Universe / Individual Web Production",
      role: "UI Design / Web Production / Character Co-design",
      ai: { label: "AI-assisted Design", note: "3D 모델은 팀원이 AI로 생성·수정했고, 웹사이트 제작 과정에서도 AI를 활용했습니다." },
      credits: [
        ["My work", "웹사이트 디자인 및 제작, 인터페이스 구성"],
        ["Co-design", "캐릭터 디자인 — 팀원과 공동 진행"],
        ["By teammate", "캐릭터 3D 모델 — 팀원이 AI로 생성·수정 후 전달 (직접 모델링하지 않음)"],
      ],
      concept: "CODE:SUGAR 세계관의 캐릭터 NULA와 LULA를 다양한 각도에서 감상할 수 있도록 제작한 360도 인터랙티브 캐릭터 컬렉션. 캐릭터별 컬러 시스템, 3D 모델 회전, 확대 및 축소, 모델 표현 방식 전환 등을 통해 캐릭터의 개성과 조형적 특징을 탐색할 수 있도록 구성했다.",
      process: [],
      links: [
        { label: "Explore live project", href: "https://iseohyeon64-star.github.io/code-sugar/" },
      ],
      universe: "code-sugar", relatedLabel: "3D Character Experience",
      thumb: "assets/projects/004-character-collection/01-nula.webp",
      media: [
        { type: "image", src: "assets/projects/004-character-collection/01-nula.webp", alt: "CHARACTER COLLECTION — NULA" },
        { type: "image", src: "assets/projects/004-character-collection/02-lula.webp", alt: "CHARACTER COLLECTION — LULA" },
      ],
    },
    {
      id: "005", category: "BRANDING", file: "soma_rebranding",
      title: "SOMA",
      subtitle: "SOMA Museum of Art Rebranding",
      format: "Brand Identity / Visual Identity Manual",
      type: "Team Project",
      role: "Logo Design / Basic Identity System",
      ai: null,                                  // AI 활용 정보를 알려주면 { label: "...", note: "..." } 로 채워 주세요
      credits: [
        ["My work", "매뉴얼 앞부분의 로고 디자인 및 Basic Identity System 전반"],
        ["Team", "후반부 응용 디자인 및 굿즈 — 본인의 주요 담당 범위가 아님"],
      ],
      concept: "소마미술관과 야외조각공원의 조형적 특성을 기하학적 형태로 재해석하여 새로운 시각적 정체성을 구축한 리브랜딩 프로젝트. 심볼마크, 로고타입, 컬러 시스템, 그래픽 모티프 등을 통해 일관된 브랜드 아이덴티티를 제안했다.",
      note: "갤러리 이미지는 브랜드 매뉴얼 중 본인이 주로 담당한 Basic System 페이지(심볼마크, 그리드, 로고타입, 시그니처, 컬러 시스템, 그래픽 모티프)입니다.",
      process: [],
      links: [
        { label: "View full brand manual (PDF)", href: "assets/projects/005-soma/brand-manual.pdf",
          note: "팀 프로젝트의 전체 결과물입니다. 후반부 응용 디자인 및 굿즈는 본인의 주요 담당 범위가 아닙니다." },
      ],
      thumb: "assets/projects/005-soma/thumb.webp",
      media: [
        { type: "image", src: "assets/projects/005-soma/01-symbol-mark.webp", alt: "SOMA — 심볼마크" },
        { type: "image", src: "assets/projects/005-soma/02-symbol-grid.webp", alt: "SOMA — 심볼마크 그리드" },
        { type: "image", src: "assets/projects/005-soma/03-logotype.webp", alt: "SOMA — 로고타입" },
        { type: "image", src: "assets/projects/005-soma/04-signature.webp", alt: "SOMA — 시그니처" },
        { type: "image", src: "assets/projects/005-soma/05-color-system.webp", alt: "SOMA — 브랜드 컬러 시스템" },
        { type: "image", src: "assets/projects/005-soma/06-graphic-motif.webp", alt: "SOMA — 그래픽 모티프" },
        { type: "image", src: "assets/projects/005-soma/07-graphic-motif.webp", alt: "SOMA — 그래픽 모티프 패턴" },
      ],
    },
    {
      id: "006", category: "GRAPHIC", file: "typo_object",
      title: "Typo Object",
      subtitle: "Custom Typography & Keyring Design",
      format: "Typography / Goods Design",
      type: "Personal Project",
      role: "Typography Design / Keyring Design",
      ai: null,                                  // AI 활용 정보를 알려주면 { label: "...", note: "..." } 로 채워 주세요
      concept: "한글의 조형적 특징을 활용하여 개성 있는 커스텀 타이포그래피를 디자인하고, 이를 입체적인 키링 형태로 확장한 개인 프로젝트. 각진 글자 구조와 별 모티프, 반투명 라벤더 컬러를 활용하여 타이포그래피를 평면 그래픽에 머무르지 않고 실제 소장할 수 있는 오브제로 발전시켰다.",
      process: [],
      links: [
        { label: "View production design (PDF)", href: "assets/projects/006-typo-object/04-production-design.pdf",
          note: "갤러리 마지막 이미지는 이 PDF 제작용 도안을 원본 비율 그대로 이미지로 옮긴 것입니다." },
      ],
      thumb: "assets/projects/006-typo-object/01-cover.webp",
      thumbFit: "contain", thumbBg: "#EFEFEF",       // 정사각형 사진이라 잘리지 않게 전체 표시
      media: [
        { type: "image", src: "assets/projects/006-typo-object/01-cover.webp", alt: "TYPO OBJECT — 토끼와 별 그래픽이 포함된 최종 키링" },
        { type: "image", src: "assets/projects/006-typo-object/02-keyring.webp", alt: "TYPO OBJECT — 키링 제품 사진" },
        { type: "image", src: "assets/projects/006-typo-object/03-design.webp", alt: "TYPO OBJECT — 입체 형태 디자인" },
        { type: "image", src: "assets/projects/006-typo-object/04-production-design.webp", alt: "TYPO OBJECT — 제작용 도안 (PDF)" },
      ],
    },
  ],

  /* ------------------------------------------------------------------
     5) ABOUT 페이지
     ------------------------------------------------------------------ */
  profile: {
    photo: "",                                   // 프로필 사진을 넣으려면 예) "assets/images/profile.jpg"
    photoAlt: "이서현 프로필 사진",
    statement: "I explore how a single idea can evolve into different forms and experiences. Through design, motion, characters, and interactive media, I aim to create visual experiences that extend beyond a single frame.",
    statementKo: [                               // 한 칸이 한 문단
      "안녕하세요, 이서현입니다.",
      "하나의 아이디어가 다양한 형태와 경험으로 확장되는 과정에 관심이 있습니다. 그래픽 디자인, 영상, 캐릭터, 인터랙티브 콘텐츠 등 여러 매체를 탐구하며 시각적인 아이디어를 구체적인 결과물로 구현하고 있습니다.",
      "BEYOND FRAME은 이러한 탐구와 창작의 과정을 기록하는 개인 아카이브입니다.",
    ],
    data: [                                      // 프로필 표 — 줄을 추가하면 바로 반영돼요
      ["NAME", "이서현 / Seohyun Lee"],
      ["FOCUS", "Design / Motion / Interaction"],
      ["ARCHIVE", "Beyond Frame"],
      // ["SCHOOL", "학교명"],
      // ["MAJOR", "전공"],
    ],
    interests: ["Graphic Design", "Motion", "Character", "Worldbuilding", "Interactive Content"],
    philosophy: "Beyond a single frame.",
    philosophyKo: "특정한 표현 방식에 머무르기보다 새로운 기술과 매체를 활용하여 이야기를 전달하고, 사람들이 직접 경험할 수 있는 콘텐츠를 만들어가고 싶습니다.",
    tools: [                                     // 사용 프로그램 — 비워 두면 TOOLS 섹션이 숨겨져요
      // { group: "GRAPHIC", items: ["Photoshop", "Illustrator"] },
    ],
  },

  /* ------------------------------------------------------------------
     6) CONTACT 페이지
     · 아래 세 항목은 항상 목록에 표시돼요.
     · value 와 href 를 둘 다 채운 항목만 클릭할 수 있는 링크가 돼요.
       비어 있으면 "To be added"로 표시되고 클릭되지 않아요.
     · 예) 이메일   value: "name@example.com",  href: "mailto:name@example.com"
           Instagram value: "@my_handle",        href: "https://instagram.com/my_handle"
           GitHub    value: "github.com/my-id",  href: "https://github.com/my-id"
     · copy: true 이면 옆에 Copy(복사) 버튼이 생겨요 (값이 있을 때만).
     ------------------------------------------------------------------ */
  contactNote: "For collaborations and inquiries,\nreach out through the channels below.",
  contacts: [
    { label: "Email", value: "", href: "", copy: true },
    { label: "Instagram", value: "", href: "" },
    { label: "GitHub", value: "", href: "" },
  ],
};

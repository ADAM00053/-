
const canvas = document.getElementById("game");
// توحيد مساحة الرسم مع إحداثيات العالم المستخدمة في كل المشاهد.
canvas.width = 960;
canvas.height = 420;
canvas.style.touchAction = "none";
canvas.style.display = "block";
canvas.style.width = "100%";
canvas.style.height = "auto";
canvas.style.maxWidth = "100%";
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);

// عناصر توافق مخفية لأن أجزاء قديمة من السكريبت ما زالت تشير إليها.
// وجودها يمنع توقف اللعبة عند تحميل الصفحة بعد حذف واجهة الكهف.
if (!$("caveStatus")) {
  const legacyCaveHost = document.createElement("div");
  legacyCaveHost.id = "legacyCaveHost";
  legacyCaveHost.hidden = true;
  legacyCaveHost.style.display = "none";
  const legacyCaveStatus = document.createElement("div");
  legacyCaveStatus.id = "caveStatus";
  const legacyEnterCave = document.createElement("button");
  legacyEnterCave.id = "enterCave";
  const legacyExitCave = document.createElement("button");
  legacyExitCave.id = "exitCave";
  legacyCaveHost.append(legacyCaveStatus, legacyEnterCave, legacyExitCave);
  document.body.appendChild(legacyCaveHost);
}

const WORLD = 1800;
const GROUND = 340;
const SAVE_KEY = "forgottenIslandV3";

let started = false;
let finished = false;
let camera = 0;
let keys = {};
let lastTime = 0;
let survivalTimer = 0;
let healthRecoveryTimer = 0;
let healthAdviceShown = false;
let healthRecoveryNoticeShown = false;
let autosaveTimer = 0;
let mode = "island";
let currentZone = "home"; // home, market, kingdom
let zoneReturnX = 120;
let zoneNoticeTimer = 0;
let equippedTool = "weapon"; // weapon, axe, pickaxe
let insideCamp = false;
let insidePalace = false;

const player = {
  x: 70,
  y: 285,
  w: 32,
  h: 55,
  speed: 4,
  vy: 0,
  jumping: false,
  facing: 1,
  moving: false,
  anim: 0
};

const stats = {
  health: 100,
  hunger: 100,
  thirst: 100,
  wood: 5,
  water: 0,
  food: 0,
  stone: 0,
  iron: 0,
  axe: 0,
  pickaxe: 0
};

let gameTime = 480;
let day = 1;
let camp = null;
let homeUpgraded = false;
let dayFiveMessageShown = false;
let caveVisited = false;
let caveRoute = "hub"; // hub, treasure, monsters
let caveWeapon = true; // السيف مع اللاعب من بداية اللعبة
let treasureLoot = [
  {x:190,type:"coins",amount:25,emoji:"🪙",taken:false},
  {x:340,type:"food",amount:4,emoji:"🍓",taken:false},
  {x:480,type:"water",amount:3,emoji:"💧",taken:false},
  {x:620,type:"weapon",amount:1,emoji:"⚔️",taken:false},
  {x:700,type:"weapon",amount:1,emoji:"🏹",taken:false},
  {x:800,type:"coins",amount:50,emoji:"💰",taken:false}
];
let caveMonsters = [
  {x:300,hp:60,maxHp:60,attackTimer:0,alive:true,type:"zombie"},
  {x:610,hp:80,maxHp:80,attackTimer:0,alive:true,type:"brute"}
];
let coins = 0;
let combatCooldown = 0;
let pondCooldown = 0;

// حيوانات الجزيرة: تتحرك بهدوء، وتهرب عند اقتراب اللاعب
const animals = [
  {x:270,minX:210,maxX:390,dir:1,speed:25,emoji:"🐇",name:"أرنب",alive:true,respawnIn:0},
  {x:690,minX:620,maxX:820,dir:-1,speed:18,emoji:"🦌",name:"غزال",alive:true,respawnIn:0},
  {x:1080,minX:980,maxX:1200,dir:1,speed:22,emoji:"🐐",name:"ماعز بري",alive:true,respawnIn:0},
  {x:1390,minX:1300,maxX:1510,dir:-1,speed:20,emoji:"🐗",name:"خنزير بري",alive:true,respawnIn:0},
  {x:1600,minX:1530,maxX:1690,dir:1,speed:16,emoji:"🐇",name:"أرنب",alive:true,respawnIn:0}
];
let animalsHuntCooldown = 0;
let nightMonsters = [];
let nightMonsterSpawned = false;
let nightCombatCooldown = 0;
let dayTenMessageShown = false;
const oreMountain = {x:1040, broken:false, respawnDay:0};
let miningCooldown = 0;
let royalSceneStage = "none"; // none, dialog, travel, realm
let royalDialogShown = false;
let royalBattleMonsters = [];
let fireMonsters = [];
let fireBossHp = 300;
let royalAllyTimer = 0;
let royalEnemyTimer = 0;
let royalBossActive = false;
let palaceAttackDone = false;
// الفصل الأخير: وحوش الثلج، التتويج، وخيانة اليوم 35
let finalStage = "none";
let snowMonsters = [];
let snowAttackStarted = false;
let snowAllyTimer = 0;
let finalEnemies = [];
let finalEnemyTimer = 0;
let finalFood = 0;
let finalWater = 0;
let finalFoodPicked = [false,false,false,false];
let finalWaterPicked = [false,false];
let serumObtained = false;
let witchMet = false;
let kingCured = false;
let crownedKing = false;
let cityWins = 0;
let lastCityAttackDay = 20;
let betrayalTimer = 0;
let daySkipTimer = 0;
let betrayalEnemies = [];
let betrayalCombatStarted = false;
let betrayalHitTimer = 0;
let betrayalLeaderHitTimer = 0;
let maskGuardAsked = false;
let finalOverlayShown = false;

// الأشجار التي يستطيع اللاعب قطعها بالفأس
const trees = [
  {x:150,chopped:false,respawnIn:0},
  {x:350,chopped:false,respawnIn:0},
  {x:900,chopped:false,respawnIn:0},
  {x:1320,chopped:false,respawnIn:0},
  {x:1510,chopped:false,respawnIn:0},
  {x:1730,chopped:false,respawnIn:0},
  {x:430,chopped:false,respawnIn:0}
];

// بركة المياه في الجزيرة
const POND_X = 1160;
const SERUM_X = 1260;

const items = [
  {x:250,type:"wood",emoji:"🪵"},
  {x:430,type:"water",emoji:"💧"},
  {x:600,type:"food",emoji:"🍓"},
  {x:820,type:"wood",emoji:"🪵"},
  {x:1030,type:"food",emoji:"🍓"},
  {x:1250,type:"water",emoji:"💧"},
  {x:1430,type:"wood",emoji:"🪵"},
  {x:1530,type:"wood",emoji:"🪵"},
  {x:1650,type:"wood",emoji:"🪵"}
];

const caveItems = [
  {x:180, type:"stone", emoji:"🪨"},
  {x:340, type:"stone", emoji:"🪨"},
  {x:510, type:"stone", emoji:"🪨"},
  {x:700, type:"stone", emoji:"💎"},
  {x:830, type:"stone", emoji:"🪨"}
];

const clouds = [
  {x:100,y:65},
  {x:400,y:110},
  {x:720,y:55},
  {x:1050,y:90},
  {x:1450,y:60}
];

// --------------------------------
// الرسائل
// --------------------------------

function showMessage(text) {
  $("message").textContent = text;
}

// --------------------------------
// الوقت
// --------------------------------

function getTimeInfo() {
  const total = Math.floor(gameTime);
  const hour = Math.floor(total / 60) % 24;
  const minute = total % 60;

  return {
    hour,
    minute,
    text:
      String(hour).padStart(2,"0") + ":" +
      String(minute).padStart(2,"0")
  };
}

function getNightAmount() {
  const hour = getTimeInfo().hour;

  if(hour >= 20 || hour < 5) return 1;
  if(hour >= 18 && hour < 20) return (hour-18)/2;
  if(hour >= 5 && hour < 7) return (7-hour)/2;

  return 0;
}

function updateHealthRecovery(dt) {
  if(stats.health >= 100) {
    stats.health = 100;
    healthRecoveryTimer = 0;
    healthAdviceShown = false;
    healthRecoveryNoticeShown = false;
    return;
  }

  const needsAreFull = stats.hunger >= 100 && stats.thirst >= 100;
  if(!needsAreFull) {
    healthRecoveryTimer = 0;
    healthRecoveryNoticeShown = false;
    if(!healthAdviceShown) {
      showMessage("❤️ لاستعادة دمك، لازم تملأ الجوع والعطش بالكامل إلى 100%.");
      healthAdviceShown = true;
    }
    return;
  }

  healthAdviceShown = false;
  if(!healthRecoveryNoticeShown) {
    showMessage("✅ الجوع والعطش ممتلئان. دمك سيتعافى تدريجيًا.");
    healthRecoveryNoticeShown = true;
  }

  healthRecoveryTimer += Math.max(0, dt);
  if(healthRecoveryTimer >= 2) {
    const recoveryTicks = Math.floor(healthRecoveryTimer / 2);
    const oldHealth = stats.health;
    stats.health = Math.min(100, stats.health + recoveryTicks * 2);
    healthRecoveryTimer -= recoveryTicks * 2;
    if(stats.health !== oldHealth) updateHUD();
  }
}

function updateTime(dt) {
  // اليوم الكامل يستغرق دقيقة واحدة من الوقت الحقيقي.
  gameTime += dt*24;
  updateHealthRecovery(dt);

  while(gameTime >= 1440) {
    gameTime -= 1440;
    day++;
    showMessage("🌅 اليوم الجديد رقم "+day);
    checkDayFiveMission();
    checkDayTenMission();
    if(royalSceneStage==="realm" && finalStage==="none" && day>=15 && !snowAttackStarted) startSnowInvasion();
    if(day>=16 && day<18 && !kingCured && !serumObtained) {
      showMessage("🤒 الملك مريض. في اليوم 18 ادخل بيتك لتحصل على ماسك الملك.");
    }
    if(day===19 && serumObtained && !kingCured) {
      showMessage("🛡️ حارس القصر جاء إلى بيتك! ارجع إلى البيت ليسألك عن الماسك.");
    }
    if(royalSceneStage==="realm" && kingCured && !crownedKing && day>=20) showCoronation();
    saveGame();
  }

  // يحصل اللاعب على الماسك من داخل البيت ابتداءً من اليوم 18.
  if(day>=18 && insideCamp && !serumObtained && !kingCured) collectSerum();
  // في اليوم 19 يظهر حارس القصر داخل البيت ويطلب الماسك.
  if(day>=19 && insideCamp && serumObtained && !kingCured && !maskGuardAsked) talkToMaskGuard();

  // اليوم 22 يبدأ مشهد مرور الأيام، ثم تنتقل القصة مباشرة إلى اليوم 35.
  if(crownedKing && day>=22 && day<35 && finalStage==="none") startDaySkipTo35();
  else if(crownedKing && day>=35 && finalStage==="none") startBetrayal();

  const info = getTimeInfo();

  $("day").textContent = "اليوم "+day;

  $("clock").textContent =
    (info.hour >= 5 && info.hour < 19 ? "☀️ " : "🌙 ") +
    info.text;

  $("weather").textContent =
    getNightAmount() > 0.5 ? "الطقس: ليلي" : "الطقس: صافٍ";
}

// --------------------------------
// واجهة الموارد
// --------------------------------

function updateHUD() {
  [
    "health","hunger","thirst",
    "wood","water","food","stone",
    "axe","pickaxe"
  ].forEach(key => {
    $(key).textContent = stats[key];
  });

  let missionLine = "";
  if(day >= 5 && !homeUpgraded) {
    missionLine = ` | مهمة اليوم الخامس: اجمع 10 خشب و10 حجر (${Math.max(0,10-stats.wood)} خشب و${Math.max(0,10-stats.stone)} حجر متبقي)`;
    if(stats.wood >= 10 && stats.stone >= 10 && camp) missionLine += " | زر تطوير المخيم أصبح متاحاً!";
  }
  if(day >= 10) {
    missionLine += ` | مهمة اليوم 10: ${stats.wood >= 10 && stats.stone >= 4 ? "اكتملت!" : `اجمع 10 خشب و4 حجر (باقي ${Math.max(0,10-stats.wood)} خشب و${Math.max(0,4-stats.stone)} حجر)`}`;
  }
  if(day>=16 && day<18 && !kingCured && !serumObtained) missionLine += " | المهمة: في اليوم 18 ادخل بيتك لتحصل على ماسك الملك";
  if(serumObtained && !kingCured && day<19) missionLine += " | المهمة: احتفظ بالماسك حتى اليوم 19";
  if(serumObtained && !kingCured && day>=19) missionLine += " | المهمة: ارجع إلى بيتك، حارس القصر ينتظرك ليأخذ الماسك";
  if(crownedKing) missionLine += " | أنت ملك المملكة";
  $("missionText").textContent =
    `اجمع الموارد: ${stats.wood} خشب | ${stats.water} ماء | ${stats.food} طعام | ${stats.stone} حجر | ${stats.iron||0} حديد | ${coins} عملة` + missionLine;

  $("campStatus").textContent = !camp
    ? "🏕️ لم تبنِ مخيماً بعد."
    : homeUpgraded ? "🏠 مخيمك اتطور وبقى بيت!"
    : "🏕️ لديك مخيم في الجزيرة.";
  updateHouseUpgradeButton();

  if($("caveStatus")) $("caveStatus").textContent = "";
}

// --------------------------------
// الحفظ والتحميل
// --------------------------------

function saveGame() {
  const data = {
    player: {
      x: player.x,
      y: player.y
    },
    stats,
    items: items.map(i => ({ collected: !!i.collected, respawnIn: i.respawnIn || 0 })),
    caveItems: caveItems.map(i => ({ collected: !!i.collected, respawnIn: i.respawnIn || 0 })),
    insideCamp,
    insidePalace,
    camp,
    homeUpgraded,
    dayFiveMessageShown,
    gameTime,
    day,
    caveVisited,
    caveRoute,
    caveWeapon,
    treasureLoot,
    caveMonsters,
    trees: trees.map(t => ({chopped:t.chopped,respawnIn:t.respawnIn,regrowDay:t.regrowDay || 0})),
    animals: animals.map(a => ({x:a.x,dir:a.dir,alive:a.alive,respawnIn:a.respawnIn})),
    startingWoodGranted: true,
    coins,
    mode,
    currentZone,
    zoneReturnX,
    equippedTool,
    finished,
    oreMountain,
    dayTenMessageShown,
    royalSceneStage,
    royalDialogShown,
    royalBattleMonsters,
    fireMonsters,
    fireBossHp,
    royalAllyTimer,
    royalEnemyTimer,
    royalBossActive, palaceAttackDone,
    finalStage, snowMonsters, snowAttackStarted, snowAllyTimer, finalEnemies, finalEnemyTimer,
    finalFood, finalWater, finalFoodPicked, finalWaterPicked, serumObtained, witchMet, kingCured, crownedKing,
    cityWins, lastCityAttackDay, betrayalTimer, daySkipTimer, betrayalEnemies,
    betrayalCombatStarted, betrayalHitTimer, betrayalLeaderHitTimer
  };

  try {
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));
    $("saveStatus").textContent = "💾 تم حفظ اللعبة بنجاح!";
  } catch(error) {
    $("saveStatus").textContent = "تعذر حفظ اللعبة.";
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return false;

    const data = JSON.parse(raw);

    if(!data || !data.stats || !data.player) {
      return false;
    }

    Object.assign(stats,data.stats);
    // ملفات الحفظ القديمة لم يكن بها خشب بداية اللعبة، فنضيف الخمس خشبات مرة واحدة فقط.
    if(!data.startingWoodGranted) stats.wood=(Number(stats.wood)||0)+5;

    player.x = Math.max(0,Math.min(WORLD-35,data.player.x));
    player.y = data.player.y;

    items.forEach((item,i) => {
      const saved = data.items?.[i];
      item.collected = typeof saved === "object" ? !!saved.collected : !!saved;
      item.respawnIn = typeof saved === "object" ? Math.max(0, Number(saved.respawnIn) || 0) : 0;
    });

    caveItems.forEach((item,i) => {
      const saved = data.caveItems?.[i];
      item.collected = typeof saved === "object" ? !!saved.collected : !!saved;
      item.respawnIn = typeof saved === "object" ? Math.max(0, Number(saved.respawnIn) || 0) : 0;
    });
    insideCamp = !!data.insideCamp && !!data.camp;
    insidePalace = !!data.insidePalace;

    camp = data.camp || null;
    homeUpgraded = !!data.homeUpgraded;
    dayFiveMessageShown = !!data.dayFiveMessageShown;
    gameTime = data.gameTime ?? 480;
    day = data.day ?? 1;
    caveVisited = !!data.caveVisited;
    caveRoute = ["hub","treasure","monsters"].includes(data.caveRoute) ? data.caveRoute : "hub";
    caveWeapon = true; // توافق مع الحفظ القديم: السيف متاح دائماً
    coins = Number(data.coins) || 0;
    if(Array.isArray(data.treasureLoot)) {
      treasureLoot.forEach((item,i) => {
        if(data.treasureLoot[i]) item.taken = !!data.treasureLoot[i].taken;
      });
    }
    if(Array.isArray(data.animals)) {
      animals.forEach((animal,i) => {
        const saved=data.animals[i];
        if(saved) {
          animal.x=Math.max(animal.minX,Math.min(animal.maxX,Number(saved.x)||animal.x));
          animal.dir=saved.dir===-1?-1:1;
          animal.alive=saved.alive!==false;
          animal.respawnIn=Math.max(0,Number(saved.respawnIn)||0);
        }
      });
    }
    if(Array.isArray(data.trees)) {
      trees.forEach((tree,i) => {
        if(data.trees[i]) {
          tree.chopped = !!data.trees[i].chopped;
          tree.respawnIn = 0;
          // توافق مع الحفظ القديم: أي شجرة مقطوعة ترجع في اليوم التالي.
          tree.regrowDay = Number(data.trees[i].regrowDay) || (tree.chopped ? day + 1 : 0);
        }
      });
    }
    if(Array.isArray(data.caveMonsters)) {
      caveMonsters.forEach((monster,i) => {
        if(data.caveMonsters[i]) {
          monster.hp = data.caveMonsters[i].hp;
          monster.alive = !!data.caveMonsters[i].alive;
          monster.attackTimer = 0;
        }
      });
    }
    currentZone = ["market","kingdom"].includes(data.currentZone) ? data.currentZone : "home";
    mode = "island";
    zoneReturnX = Number(data.zoneReturnX) || 120;
    equippedTool = ["axe", "pickaxe", "weapon"].includes(data.equippedTool)
      ? data.equippedTool
      : (stats.axe > 0 ? "axe" : (stats.pickaxe > 0 ? "pickaxe" : "none"));
    if (equippedTool === "axe" && stats.axe <= 0) equippedTool = "none";
    if (equippedTool === "pickaxe" && stats.pickaxe <= 0) equippedTool = "none";
    if (equippedTool === "none" || !equippedTool) equippedTool = "weapon";
    finished = !!data.finished;
    if(data.oreMountain) { oreMountain.broken=!!data.oreMountain.broken; oreMountain.respawnDay=Number(data.oreMountain.respawnDay)||0; }
    dayTenMessageShown=!!data.dayTenMessageShown;
    royalSceneStage = ["none","dialog","travel","realm","palaceBattle","fireDialog","fireRealm","fireBoss","returnPalace","snowBattle","cityBattle","betrayal","daySkip","dream"].includes(data.royalSceneStage) ? data.royalSceneStage : "none";
    royalDialogShown = !!data.royalDialogShown;
    royalBattleMonsters = Array.isArray(data.royalBattleMonsters) ? data.royalBattleMonsters : [];
    fireMonsters = Array.isArray(data.fireMonsters) ? data.fireMonsters : [];
    fireBossHp = Number(data.fireBossHp) || 300;
    royalAllyTimer = Number(data.royalAllyTimer) || 0;
    royalEnemyTimer = Number(data.royalEnemyTimer) || 0;
    royalBossActive = !!data.royalBossActive;
    palaceAttackDone = data.palaceAttackDone !== undefined ? !!data.palaceAttackDone : (day>=12 && royalSceneStage==="realm");
    finalStage = ["none","snowBattle","iceCave","witchDialog","returnKing","coronation","cityBattle","daySkip","betrayal","dream"].includes(data.finalStage) ? data.finalStage : "none";
    snowMonsters = Array.isArray(data.snowMonsters) ? data.snowMonsters : [];
    snowAttackStarted = !!data.snowAttackStarted;
    snowAllyTimer = Number(data.snowAllyTimer)||0;
    finalEnemies = Array.isArray(data.finalEnemies) ? data.finalEnemies : [];
    finalEnemyTimer = Number(data.finalEnemyTimer)||0;
    finalFood = Number(data.finalFood)||0; finalWater = Number(data.finalWater)||0;
    finalFoodPicked=Array.isArray(data.finalFoodPicked)?data.finalFoodPicked:[false,false,false,false];
    finalWaterPicked=Array.isArray(data.finalWaterPicked)?data.finalWaterPicked:[false,false];
    serumObtained=!!data.serumObtained; witchMet=!!data.witchMet; kingCured=!!data.kingCured;
    crownedKing=!!data.crownedKing; cityWins=Number(data.cityWins)||0;
    lastCityAttackDay=Number(data.lastCityAttackDay)||20; betrayalTimer=Number(data.betrayalTimer)||0;
    daySkipTimer=Number(data.daySkipTimer)||0;
    betrayalEnemies=Array.isArray(data.betrayalEnemies)?data.betrayalEnemies:[];
    betrayalCombatStarted=!!data.betrayalCombatStarted;
    betrayalHitTimer=Number(data.betrayalHitTimer)||0;
    betrayalLeaderHitTimer=Number(data.betrayalLeaderHitTimer)||0;
    maskGuardAsked=false;

    // تم تعطيل الكهف القديم نهائياً، ويُعاد أي حفظ قديم إلى الجزيرة.
    mode = "island";
    camera = Math.max(0, Math.min(WORLD-canvas.width, player.x-350));

    updateHUD();
    updateTime(0);

    $("saveStatus").textContent = "تم العثور على حفظ سابق.";

    return true;

  } catch(error) {
    console.error(error);
    return false;
  }
}

// --------------------------------
// رسم الجزيرة
// --------------------------------

function drawIsland() {
  const night = getNightAmount();

  const sky = ctx.createLinearGradient(0,0,0,340);

  sky.addColorStop(0,night ? "#101c39" : "#52a9d1");
  sky.addColorStop(1,night ? "#43516b" : "#e3dba5");

  ctx.fillStyle = sky;
  ctx.fillRect(0,0,960,420);

  // الشمس أو القمر
  ctx.fillStyle = night ? "#f0f1dc" : "#ffe58b";

  ctx.beginPath();
  ctx.arc(820-camera*0.08,75,night?25:36,0,Math.PI*2);
  ctx.fill();

  // النجوم
  if(night) {
    for(let i=0;i<40;i++) {
      ctx.fillStyle="rgba(255,255,255,.9)";
      ctx.fillRect((i*83)%960,(i*47)%150,2,2);
    }
  }

  // السحب
  clouds.forEach(c => {
    const x=((c.x-camera*0.15)%1100+1100)%1100;

    ctx.fillStyle=night
      ? "rgba(100,120,145,.5)"
      : "rgba(255,255,255,.8)";

    ctx.beginPath();
    ctx.arc(x,c.y,20,0,Math.PI*2);
    ctx.arc(x+22,c.y-8,24,0,Math.PI*2);
    ctx.arc(x+45,c.y,18,0,Math.PI*2);
    ctx.fill();
  });

  // الجبال
  ctx.fillStyle=night?"#273c43":"#72977c";

  for(let i=0;i<9;i++) {
    let x=i*240-camera*.25;

    ctx.beginPath();
    ctx.moveTo(x,340);
    ctx.lineTo(x+120,170);
    ctx.lineTo(x+240,340);
    ctx.fill();
  }

  // الأرض
  ctx.fillStyle=night?"#82705a":"#d6b276";
  ctx.fillRect(0,340,960,80);

  ctx.fillStyle=night?"#34543c":"#57934e";
  ctx.fillRect(0,340,960,13);

  drawTrees();
  drawOreMountain();
  drawNightMonsters();
  drawCamp();
  drawPond();
  drawStation();

  // ظلام الليل
  if(night) {
    ctx.fillStyle=`rgba(8,15,45,${night*.48})`;
    ctx.fillRect(0,0,960,420);

    drawCampLight();
  }
}

function drawTrees() {
  trees.forEach(tree => {
    if(tree.chopped) {
      // جذع قصير يظل مكان الشجرة حتى تنمو من جديد
      const x=tree.x-camera;
      if(x < -70 || x > 1030) return;
      ctx.fillStyle="#795338";
      ctx.fillRect(x-10,326,20,14);
      return;
    }

    const x=tree.x-camera;
    if(x < -80 || x > 1040) return;

    // جذع متدرج وفروع ظاهرة
    ctx.fillStyle="#50351f";ctx.fillRect(x-11,270,22,70);
    ctx.fillStyle="#795338";ctx.fillRect(x-7,273,7,62);
    ctx.strokeStyle="#604027";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,300);ctx.lineTo(x-25,260);ctx.moveTo(x+2,292);ctx.lineTo(x+28,255);ctx.stroke();
    ctx.fillStyle="#1f633c";ctx.beginPath();ctx.arc(x,245,42,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#2f814b";ctx.beginPath();ctx.arc(x-17,235,25,0,Math.PI*2);ctx.arc(x+18,239,24,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#55a65e";ctx.beginPath();ctx.arc(x-7,222,17,0,Math.PI*2);ctx.fill();

    // ثمار صغيرة على بعض الأشجار
    ctx.fillStyle="#e75b55";
    ctx.beginPath();
    ctx.arc(x+13,247,4,0,Math.PI*2);
    ctx.arc(x-12,258,4,0,Math.PI*2);
    ctx.fill();
  });
}

const CAVE_ENTRANCE = 900; // قيمة قديمة للتوافق فقط، لا يوجد مدخل كهف في اللعبة.

// --------------------------------
// المخيم
// --------------------------------

function drawCamp() {
  if(!camp) return;
  const x=camp.x-camera;
  if(homeUpgraded) {
    // البيت المطوّر من الخشب والحجر
    ctx.fillStyle="#8b6848";
    ctx.fillRect(x-12,278,132,62);
    ctx.fillStyle="#c6a06d";
    ctx.fillRect(x-4,290,116,50);
    ctx.fillStyle="#70452f";
    ctx.beginPath(); ctx.moveTo(x-22,282); ctx.lineTo(x+53,225); ctx.lineTo(x+130,282); ctx.closePath(); ctx.fill();
    ctx.fillStyle="#d8c09a";
    ctx.fillRect(x+8,298,27,25);
    ctx.fillRect(x+75,298,25,42);
    ctx.fillStyle="#4c3426"; ctx.fillRect(x+84,314,5,5);
    ctx.fillStyle="#8fd3e8"; ctx.fillRect(x+14,303,15,15);
    ctx.fillStyle="#fff2cf"; ctx.font="bold 12px Arial"; ctx.fillText("بيتي",x+45,270);
  } else {
    ctx.fillStyle="#b58b54";
    ctx.beginPath(); ctx.moveTo(x,335); ctx.lineTo(x+32,285); ctx.lineTo(x+64,335); ctx.fill();
    ctx.fillStyle="#6b4c30"; ctx.fillRect(x+78,333,30,5);
    ctx.fillStyle="#ff9c32"; ctx.beginPath(); ctx.moveTo(x+85,332); ctx.lineTo(x+91,312); ctx.lineTo(x+98,332); ctx.fill();
    ctx.fillStyle="#ffe16b"; ctx.beginPath(); ctx.moveTo(x+91,332); ctx.lineTo(x+94,320); ctx.lineTo(x+98,332); ctx.fill();
  }
}

function drawCampInterior() {
  const sky = ctx.createLinearGradient(0,0,0,420);
  sky.addColorStop(0,"#332b29"); sky.addColorStop(1,"#171b24");
  ctx.fillStyle=sky; ctx.fillRect(0,0,canvas.width,420);
  ctx.fillStyle=homeUpgraded ? "#9a7654" : "#8a6748"; ctx.fillRect(45,45,870,295);
  ctx.fillStyle=homeUpgraded ? "#6d5039" : "#5b4030"; ctx.fillRect(65,65,830,255);
  ctx.fillStyle=homeUpgraded ? "#d2b58a" : "#c49a68"; ctx.fillRect(85,85,790,215);

  // السرير في الجهة اليسرى
  ctx.fillStyle="#4b3328"; ctx.fillRect(125,245,230,24); ctx.fillRect(140,265,14,38); ctx.fillRect(325,265,14,38);
  ctx.fillStyle="#e7dfcf"; ctx.fillRect(140,205,200,40);
  ctx.fillStyle="#f6f0df"; ctx.fillRect(150,190,55,28);
  ctx.fillStyle="#6689a0"; ctx.fillRect(205,205,135,40);
  ctx.fillStyle="#fff2cf"; ctx.font="bold 19px Arial"; ctx.fillText(homeUpgraded ? "بيتك الجديد" : "داخل المخيم",canvas.width/2-65,112);

  if(day>=18 && !serumObtained && !kingCured) {
    ctx.font="38px Arial"; ctx.textAlign="center"; ctx.fillText("🎭",590,198);
    ctx.fillStyle="#fff7c2"; ctx.font="bold 14px Tahoma,Arial";
    ctx.fillText("ماسك الملك",590,175); ctx.textAlign="start";
  }

  if(homeUpgraded) {
    // مطبخ مستقل في منتصف البيت
    ctx.fillStyle="#6a4933"; ctx.fillRect(390,205,190,28);
    ctx.fillStyle="#b9a18a"; ctx.fillRect(405,165,155,40);
    ctx.fillStyle="#38454b"; ctx.fillRect(425,169,42,28); ctx.fillRect(480,169,42,28);
    ctx.fillStyle="#d5e6e8"; ctx.fillRect(535,173,18,24);
    ctx.fillStyle="#fff2cf"; ctx.font="bold 14px Arial"; ctx.fillText("🍳 المطبخ",435,150);
    // فاصل وباب للحمام في الجهة اليمنى
    ctx.fillStyle="#76543b"; ctx.fillRect(635,120,12,180); ctx.fillRect(635,120,210,12);
    ctx.fillStyle="#d8c09a"; ctx.fillRect(720,132,105,160);
    ctx.fillStyle="#fff2cf"; ctx.font="bold 14px Arial"; ctx.fillText("🚿 الحمام",735,112);
    ctx.fillStyle="#e8e5dc"; ctx.fillRect(755,210,45,42);
    ctx.fillStyle="#c5dce2"; ctx.fillRect(770,155,24,42);
    ctx.fillStyle="#8bb8c6"; ctx.fillRect(775,158,14,28);
    ctx.fillStyle="#fff"; ctx.font="12px Arial"; ctx.fillText("تحرك بـ A و D",canvas.width/2-48,365);
  } else {
    ctx.fillStyle="#fff2cf"; ctx.font="15px Arial"; ctx.fillText("سريرك جاهز للراحة",canvas.width/2-65,145);
    ctx.fillText("طوّر المخيم في اليوم الخامس ليصبح بيتاً",canvas.width/2-145,365);
  }

  // حارس القصر يظهر داخل بيت اللاعب ابتداءً من اليوم 19 ما دام الماسك معه.
  if(day>=19 && serumObtained && !kingCured) {
    const gx=675, gy=GROUND-player.h;
    ctx.fillStyle="#26313c"; ctx.fillRect(gx+5,gy+42,9,13); ctx.fillRect(gx+21,gy+42,9,13);
    ctx.fillStyle="#172330"; ctx.fillRect(gx+2,gy+52,14,5); ctx.fillRect(gx+19,gy+52,14,5);
    ctx.fillStyle="#31516a"; ctx.fillRect(gx+3,gy+18,29,27);
    ctx.fillStyle="#d1ad58"; ctx.fillRect(gx+3,gy+36,29,4);
    ctx.fillStyle="#d9a477"; ctx.fillRect(gx+8,gy+2,19,18);
    ctx.fillStyle="#26313c"; ctx.fillRect(gx+5,gy-2,25,7);
    ctx.fillStyle="#d9b45f"; ctx.fillRect(gx+13,gy-5,10,4);
    ctx.fillStyle="#fff2cf"; ctx.font="bold 13px Arial"; ctx.textAlign="center";
    ctx.fillText("حارس القصر",gx+17,gy-16);
    ctx.fillStyle="#fff7d6"; ctx.fillRect(gx-48,gy-65,132,34);
    ctx.fillStyle="#533d25"; ctx.font="bold 12px Arial";
    ctx.fillText("هات الماسك للملك",gx+18,gy-43); ctx.textAlign="start";
  }

  // فتحة المدخل
  ctx.fillStyle="#171b24"; ctx.fillRect(850,180,55,160);
  // اللاعب يتحرك داخل الغرفة
  const px=Math.max(100,Math.min(canvas.width-105,player.x));
  const py=GROUND-player.h;
  ctx.fillStyle="#263746"; ctx.fillRect(px,py+20,32,35);
  ctx.fillStyle="#d9a477"; ctx.fillRect(px+6,py,21,21);
  ctx.fillStyle="#263746"; ctx.fillRect(px+4,py+50,10,7); ctx.fillRect(px+20,py+50,10,7);
  // أظهر ماسك الملك في يد اللاعب حتى وهو داخل البيت.
  drawHeldMask(px,py);
}

function drawCampLight() {
  if(!camp) return;

  const x=camp.x-camera+94;
  if(x<-100 || x>1060) return;

  const glow=ctx.createRadialGradient(x,325,5,x,325,150);

  glow.addColorStop(0,"rgba(255,170,65,.45)");
  glow.addColorStop(1,"rgba(255,170,65,0)");

  ctx.fillStyle=glow;
  ctx.fillRect(x-150,175,300,300);
}


function drawPond() {
  const x=POND_X-camera;
  if(x < -180 || x > 1140) return;

  // ضفة عشبية حول البركة
  ctx.fillStyle="#6b8b50";
  ctx.beginPath();
  ctx.ellipse(x,337,92,23,0,0,Math.PI*2);
  ctx.fill();

  // مياه البركة
  const water=ctx.createLinearGradient(x-70,315,x+65,350);
  water.addColorStop(0,"#70d8e8");
  water.addColorStop(1,"#197da8");
  ctx.fillStyle=water;
  ctx.beginPath();
  ctx.ellipse(x,335,76,16,0,0,Math.PI*2);
  ctx.fill();

  ctx.strokeStyle="rgba(235,255,255,.8)";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(x-35,332);
  ctx.quadraticCurveTo(x-8,325,x+17,333);
  ctx.stroke();

  ctx.fillStyle="#fff";
  ctx.font="bold 14px Arial";
  ctx.fillText("بركة المياه",x-39,294);
}

// --------------------------------
// محطة الإشارة
// --------------------------------

function drawStation() {
  const x=1690-camera;

  ctx.fillStyle="#53616a";
  ctx.fillRect(x,260,65,80);

  ctx.fillStyle="#a9b5ba";
  ctx.fillRect(x+12,278,40,62);

  ctx.fillStyle="#343e48";
  ctx.fillRect(x+25,295,15,25);

  ctx.fillStyle="#d9d9c9";
  ctx.fillRect(x+25,180,5,80);

  ctx.fillStyle="#efcf4c";
  ctx.beginPath();
  ctx.arc(x+27,178,15,0,Math.PI*2);
  ctx.fill();

  ctx.fillStyle="#fff";
  ctx.font="15px Arial";
  ctx.fillText("SIGNAL",x-5,160);
}

// --------------------------------
// عالم الكهف
// --------------------------------

function drawCave() {
  const bg=ctx.createLinearGradient(0,0,0,420);
  bg.addColorStop(0,"#101923");
  bg.addColorStop(1,"#293440");
  ctx.fillStyle=bg;
  ctx.fillRect(0,0,960,420);

  // سقف وصخور الكهف
  ctx.fillStyle="#39434a";
  for(let i=0;i<12;i++) {
    const x=i*100;
    ctx.beginPath();
    ctx.moveTo(x,0);
    ctx.lineTo(x+35,85+(i%3)*20);
    ctx.lineTo(x+75,0);
    ctx.fill();
  }
  ctx.fillStyle="#34434a";
  ctx.fillRect(0,220,960,120);
  ctx.fillStyle="#55483e";
  ctx.fillRect(0,340,960,80);
  ctx.fillStyle="#81705a";
  ctx.fillRect(0,340,960,12);

  if(caveRoute === "hub") {
    // غرفة المفترق: طريقان واضحان
    ctx.fillStyle="#111b20";
    ctx.beginPath();
    ctx.ellipse(265-camera,292,105,95,0,Math.PI,Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(690-camera,292,105,95,0,Math.PI,Math.PI*2);
    ctx.fill();
    ctx.fillStyle="#f4d98a";
    ctx.font="bold 20px Arial";
    ctx.fillText("طريق الكنز",205-camera,175);
    ctx.fillStyle="#e7a18a";
    ctx.fillText("طريق الوحوش",620-camera,175);
    ctx.fillStyle="#b8c7cf";
    ctx.font="15px Arial";
    ctx.fillText("اختر طريقاً من الأزرار أسفل اللعبة",330,65);
  } else if(caveRoute === "treasure") {
    // طريق الكنز
    ctx.fillStyle="#8c653b";
    for(let i=0;i<5;i++) {
      const x=100+i*180-camera*.2;
      ctx.fillRect(x,250,75,90);
      ctx.fillStyle="#d6a94d";
      ctx.fillRect(x+8,260,59,12);
      ctx.fillStyle="#8c653b";
    }
    treasureLoot.forEach(item => {
      if(item.taken) return;
      const x=item.x-camera;
      ctx.font="30px Arial";
      ctx.fillText(item.emoji,x,235);
    });
    ctx.fillStyle="#ffe29a";
    ctx.font="bold 20px Arial";
    ctx.fillText("ممر الكنز",770,55);
    ctx.font="14px Arial";
    ctx.fillText("اجمع الصناديق والطعام والعملات، وابحث عن الأسلحة الخيالية",430,82);
  } else if(caveRoute === "monsters") {
    // طريق الوحوش
    ctx.fillStyle="#30313c";
    for(let i=0;i<7;i++) {
      const x=i*150-camera*.15;
      ctx.beginPath();
      ctx.moveTo(x,0);
      ctx.lineTo(x+35,115);
      ctx.lineTo(x+75,0);
      ctx.fill();
    }
    ctx.fillStyle="#e8b08c";
    ctx.font="bold 20px Arial";
    ctx.fillText("ممر الوحوش",770,55);
    ctx.font="14px Arial";
    ctx.fillText("اضغط F بالفأس أو سلاح الطاقة لمهاجمة الوحوش",430,82);
    caveMonsters.forEach(monster => {
      if(!monster.alive) return;
      const x=monster.x-camera;
      // لكل وحش هيئة مختلفة
      drawMonsterSprite(x+22,338,monster.type||"zombie",1);
      // شريط صحة الوحش
      ctx.fillStyle="#342b3b";
      ctx.fillRect(x-5,245,55,7);
      ctx.fillStyle="#73d68a";
      ctx.fillRect(x-5,245,55*Math.max(0,monster.hp/monster.maxHp),7);
    });
  }

  // بوابة العودة إلى المفترق في نهاية كل ممر
  if(caveRoute !== "hub") {
    ctx.fillStyle="#111b20";
    ctx.beginPath();
    ctx.ellipse(30-camera,292,75,95,0,Math.PI,Math.PI*2);
    ctx.fill();
    ctx.fillStyle="#e4d8b0";
    ctx.font="14px Arial";
    ctx.fillText("عودة",8-camera,190);
  }

  // بلورات مضيئة
  for(let i=0;i<5;i++) {
    const x=110+i*190-camera*.1;
    ctx.fillStyle="#55c8d4";
    ctx.beginPath();
    ctx.moveTo(x,270);
    ctx.lineTo(x+10,235);
    ctx.lineTo(x+20,270);
    ctx.fill();
  }

  // أحجار قابلة للجمع في المفترق وممر الكنز
  if(caveRoute !== "monsters") {
    caveItems.forEach(item => {
      if(item.collected) return;
      const x=item.x-camera;
      ctx.font="27px Arial";
      ctx.fillText(item.emoji,x,330);
    });
  }

  // إضاءة اللاعب
  const px=player.x-camera+16;
  const light=ctx.createRadialGradient(px,player.y+20,10,px,player.y+20,190);
  light.addColorStop(0,"rgba(255,220,140,.20)");
  light.addColorStop(1,"rgba(0,0,0,.78)");
  ctx.fillStyle=light;
  ctx.fillRect(0,0,960,420);
}

// --------------------------------
// الشخصية والأدوات في اليد
// --------------------------------

function drawHeldTool(x, y) {
  if (equippedTool === "none") return;
  if (equippedTool === "axe" && stats.axe <= 0) return;
  if (equippedTool === "pickaxe" && stats.pickaxe <= 0) return;
  if (equippedTool === "weapon" && !caveWeapon) return;

  // نرسم الأداة بجانب اليد، ونعكسها حسب اتجاه الشخصية
  ctx.save();
  ctx.translate(
    x + (player.facing === 1 ? 28 : 4),
    y + 34
  );
  ctx.scale(player.facing, 1);

  // مقبض خشبي مشترك
  ctx.lineCap = "round";
  ctx.strokeStyle = "#6b4328";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.lineTo(12, -22);
  ctx.stroke();

  if (equippedTool === "axe") {
    // رأس الفأس
    ctx.fillStyle = "#aebbc2";
    ctx.strokeStyle = "#53616a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9, -19);
    ctx.lineTo(13, -29);
    ctx.lineTo(25, -27);
    ctx.lineTo(22, -15);
    ctx.lineTo(13, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // حافة الفأس
    ctx.strokeStyle = "#e5edf0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, -26);
    ctx.lineTo(21, -16);
    ctx.stroke();
  } else if (equippedTool === "pickaxe") {
    // رأس المعول
    ctx.strokeStyle = "#aebbc2";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(5, -24);
    ctx.quadraticCurveTo(15, -34, 27, -25);
    ctx.stroke();

    ctx.strokeStyle = "#e0e7e9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5, -24);
    ctx.quadraticCurveTo(15, -34, 27, -25);
    ctx.stroke();
  } else if (equippedTool === "weapon") {
    // السيف الذي يبدأ به اللاعب من أول اللعبة
    ctx.strokeStyle = "#66eaff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -18);
    ctx.lineTo(25, -42);
    ctx.stroke();
    ctx.strokeStyle = "#e7fbff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -20);
    ctx.lineTo(26, -43);
    ctx.stroke();
    ctx.strokeStyle = "#d6a94d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(5, -16);
    ctx.lineTo(17, -9);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHeldMask(x,y) {
  if(!serumObtained || kingCured) return;
  ctx.save();
  ctx.translate(x + (player.facing===1 ? 27 : 5), y+34);
  ctx.scale(player.facing,1);
  // ماسك صغير بلون تركوازي ظاهر في يد اللاعب.
  ctx.strokeStyle="#d8eee9"; ctx.lineWidth=2.5;
  ctx.beginPath(); ctx.moveTo(1,-2); ctx.quadraticCurveTo(-7,-8,-5,-14); ctx.moveTo(18,-2); ctx.quadraticCurveTo(26,-8,24,-14); ctx.stroke();
  ctx.fillStyle="#47b7ad"; ctx.strokeStyle="#176d70"; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(1,-13); ctx.quadraticCurveTo(9,-19,18,-13); ctx.lineTo(17,-2); ctx.quadraticCurveTo(9,3,2,-2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle="#d9fbf3"; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.moveTo(5,-10); ctx.lineTo(14,-10); ctx.moveTo(5,-6); ctx.lineTo(14,-6); ctx.stroke();
  ctx.restore();
}

function drawPlayer() {
  const x=player.x-camera, y=player.y;
  const walk=player.moving&&!player.jumping?Math.sin(player.anim)*5:0;
  ctx.save();
  ctx.fillStyle="rgba(0,0,0,.22)";ctx.beginPath();ctx.ellipse(x+16,341,19,5,0,0,Math.PI*2);ctx.fill();
  // الساقان والحذاء
  ctx.strokeStyle="#26313c";ctx.lineWidth=8;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(x+11,y+39);ctx.lineTo(x+10+walk,y+53);ctx.moveTo(x+22,y+39);ctx.lineTo(x+23-walk,y+53);ctx.stroke();
  ctx.strokeStyle="#171d25";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x+10+walk,y+53);ctx.lineTo(x+4+walk,y+55);ctx.moveTo(x+23-walk,y+53);ctx.lineTo(x+30-walk,y+55);ctx.stroke();
  // الجسم والملابس
  const shirt=ctx.createLinearGradient(x,y+15,x+30,y+46);shirt.addColorStop(0,crownedKing?"#e2bd54":"#347fa1");shirt.addColorStop(1,crownedKing?"#8c6421":"#174e70");
  ctx.fillStyle=shirt;ctx.beginPath();ctx.roundRect(x+4,y+15,24,30,7);ctx.fill();
  // الذراعان
  ctx.strokeStyle="#d5a17d";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x+6,y+22);ctx.lineTo(x+1,y+39);ctx.moveTo(x+26,y+22);ctx.lineTo(x+31,y+37);ctx.stroke();
  // الرقبة والوجه
  ctx.fillStyle="#c98f69";ctx.fillRect(x+12,y+10,8,9);
  ctx.fillStyle="#e6b38d";ctx.beginPath();ctx.ellipse(x+16,y+7,11,13,0,0,Math.PI*2);ctx.fill();
  // الشعر
  ctx.fillStyle="#34251e";ctx.beginPath();ctx.arc(x+16,y+3,11,Math.PI,Math.PI*2);ctx.lineTo(x+27,y+6);ctx.lineTo(x+22,y+2);ctx.lineTo(x+17,y+5);ctx.lineTo(x+10,y+1);ctx.lineTo(x+5,y+7);ctx.closePath();ctx.fill();
  // العين والأنف بحسب اتجاه النظر
  ctx.fillStyle="#2b211c";ctx.beginPath();ctx.arc(x+(player.facing===1?21:11),y+8,1.7,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#8f5746";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x+(player.facing===1?23:9),y+13);ctx.lineTo(x+(player.facing===1?19:13),y+14);ctx.stroke();
  if(crownedKing){ctx.fillStyle="#e7bf45";ctx.beginPath();ctx.moveTo(x+4,y-3);ctx.lineTo(x+7,y-15);ctx.lineTo(x+15,y-7);ctx.lineTo(x+23,y-16);ctx.lineTo(x+28,y-3);ctx.closePath();ctx.fill();ctx.fillStyle="#fff0a0";ctx.fillRect(x+14,y-10,3,3);}
  drawHeldTool(x,y);
  drawHeldMask(x,y);
  ctx.restore();
}

// --------------------------------
// الموارد على الجزيرة
// --------------------------------

function drawItems() {
  items.forEach(item => {
    if(item.collected) return;

    ctx.font="29px Arial";
    ctx.fillText(item.emoji,item.x-camera,320);
  });
}

function updateRespawns(list, dt) {
  list.forEach(item => {
    if(item.collected && item.respawnIn > 0) {
      item.respawnIn -= dt;
      if(item.respawnIn <= 0) {
        item.respawnIn = 0;
        item.collected = false;
        showMessage("✨ ظهر مورد جديد في الجزيرة!");
      }
    }
  });
}

function respawnDelay(type) {
  if(type === "water") return 60;
  if(type === "food") return 90;
  return 120;
}

function updateTrees(dt) {
  trees.forEach(tree => {
    if(!tree.chopped) return;
    // الشجرة المقطوعة تنمو من جديد مع بداية اليوم التالي، وليس بعد عدد دقائق ثابت.
    if((Number(tree.regrowDay) || (day + 1)) <= day) {
      tree.chopped=false;
      tree.respawnIn=0;
      tree.regrowDay=0;
      showMessage("🌳 رجعت شجرة جديدة مع بداية اليوم!");
      saveGame();
    }
  });
}

function chopNearbyTree() {
  if(!started || finished || mode!=="island" || insideCamp) return;
  if(stats.axe<=0) {
    showMessage("🪓 تحتاج إلى صناعة فأس أولاً لتكسير الأشجار!");
    return;
  }
  const tree=trees.find(t => !t.chopped && Math.abs(player.x-t.x)<78);
  if(!tree) {
    showMessage("اقترب من شجرة سليمة ثم اضغط F لتكسيرها.");
    return;
  }

  tree.chopped=true;
  tree.respawnIn=0;
  tree.regrowDay=day+1;
  stats.wood+=2;
  const foundFruit=Math.random()<0.5;
  if(foundFruit) stats.food+=1;
  showMessage(foundFruit
    ? "🪓 كسرت الشجرة! حصلت على خشبتين وفاكهة 🍎"
    : "🪓 كسرت الشجرة! حصلت على خشبتين.");
  updateHUD();
  saveGame();
}

// --------------------------------
// وحوش الليل في الجزيرة
// --------------------------------

function spawnNightMonsters() {
  if(nightMonsterSpawned || day > 10) return;
  nightMonsterSpawned=true;
  const types=["zombie","ghost","brute"];
  nightMonsters=types.map((type,i)=>({
    x:Math.max(80,Math.min(WORLD-100,player.x+(i-1)*260+(i===1?90:0))),
    hp: type==="brute" ? 100 : 70,
    maxHp: type==="brute" ? 100 : 70,
    attackTimer:0,
    alive:true,
    type
  }));
  showMessage("🌙 الليلة دي ظهروا 3 وحوش! اهزمهم قبل الصباح. (حتى اليوم العاشر)");
}

function updateNightMonsters(dt) {
  if(mode!=="island") return;
  const isNight=getNightAmount()>0.5;
  if(!isNight) {
    if(nightMonsterSpawned) {
      nightMonsters=[];
      nightMonsterSpawned=false;
      showMessage("☀️ اختفت وحوش الليل مع شروق الشمس.");
    }
    return;
  }
  if(day>10) return;
  if(!nightMonsterSpawned) spawnNightMonsters();
  if(insideCamp) return;
  nightCombatCooldown=Math.max(0,nightCombatCooldown-dt);
  nightMonsters.forEach(monster=>{
    if(!monster.alive) return;
    const distance=player.x-monster.x;
    if(Math.abs(distance)>48) {
      monster.x+=Math.sign(distance)*Math.min((monster.type==="brute"?34:48)*dt,Math.abs(distance)-42);
    } else {
      monster.attackTimer+=dt;
      if(monster.attackTimer>=1.5) {
        monster.attackTimer=0;
        stats.health=Math.max(0,stats.health-5);
        updateHUD();
        showMessage("👾 وحش الليل ضربك! خسرت 5 نقاط صحة. اضغط F للقتال.");
      }
    }
  });
}

function drawMonsterSprite(x, groundY, type, scale=1) {
  ctx.save();
  ctx.translate(x,groundY);
  ctx.scale(scale,scale);
  if(type==="zombie") {
    ctx.fillStyle="#527b55"; ctx.fillRect(-18,-43,36,40);
    ctx.fillStyle="#79a66d"; ctx.fillRect(-17,-70,34,29);
    ctx.fillStyle="#f5e7a0"; ctx.fillRect(-10,-60,6,6); ctx.fillRect(5,-60,6,6);
    ctx.fillStyle="#28352b"; ctx.fillRect(-5,-48,13,4);
    ctx.fillStyle="#344b37"; ctx.fillRect(-25,-6,17,7); ctx.fillRect(8,-6,17,7);
  } else if(type==="ghost") {
    ctx.fillStyle="rgba(180,225,235,.92)";
    ctx.beginPath(); ctx.moveTo(-22,-8); ctx.lineTo(-20,-56); ctx.quadraticCurveTo(-18,-78,0,-78); ctx.quadraticCurveTo(22,-76,22,-54); ctx.lineTo(22,-8); ctx.lineTo(10,-17); ctx.lineTo(0,-8); ctx.lineTo(-10,-17); ctx.closePath(); ctx.fill();
    ctx.fillStyle="#34465d"; ctx.fillRect(-10,-57,5,7); ctx.fillRect(6,-57,5,7);
    ctx.fillStyle="#718ca1"; ctx.fillRect(-5,-39,11,4);
  } else {
    ctx.fillStyle="#8d4b43"; ctx.fillRect(-25,-48,50,43);
    ctx.fillStyle="#bd6b58"; ctx.beginPath(); ctx.arc(0,-62,25,0,Math.PI*2); ctx.fill();
    ctx.fillStyle="#e7c17a"; ctx.beginPath(); ctx.moveTo(-18,-78); ctx.lineTo(-27,-96); ctx.lineTo(-7,-83); ctx.fill(); ctx.beginPath(); ctx.moveTo(18,-78); ctx.lineTo(27,-96); ctx.lineTo(7,-83); ctx.fill();
    ctx.fillStyle="#fff0a8"; ctx.fillRect(-12,-66,7,7); ctx.fillRect(6,-66,7,7);
    ctx.fillStyle="#4a302f"; ctx.fillRect(-28,-5,19,7); ctx.fillRect(9,-5,19,7);
  }
  ctx.restore();
}

function drawNightMonsters() {
  if(mode!=="island" || getNightAmount()<=0.5) return;
  nightMonsters.forEach(monster=>{
    if(!monster.alive) return;
    const x=monster.x-camera;
    if(x < -90 || x > 1050) return;
    drawMonsterSprite(x,338,monster.type,1);
    ctx.fillStyle="#241b35"; ctx.fillRect(x-29,235,58,7);
    ctx.fillStyle="#8fe39a"; ctx.fillRect(x-29,235,58*Math.max(0,monster.hp/monster.maxHp),7);
  });
}

function attackNightMonster() {
  if(mode!=="island" || getNightAmount()<=0.5) return false;
  const target=nightMonsters.find(m=>m.alive && Math.abs(m.x-player.x)<105);
  if(!target) return false;
  if(!((equippedTool==="weapon" && caveWeapon) || (equippedTool==="axe" && stats.axe>0))) {
    showMessage("⚠️ جهّز الفأس بالزر 1 أو سلاح الطاقة بالزر 3 لمهاجمة الوحوش.");
    return true;
  }
  if(nightCombatCooldown>0) return true;
  target.hp-=(equippedTool==="axe" ? 25 : 35);
  nightCombatCooldown=0.55;
  if(target.hp<=0) {
    target.hp=0;
    target.alive=false;
    stats.food+=1;
    coins+=10;
    const allNightMonstersDefeated = nightMonsters.length===3 && nightMonsters.every(monster=>!monster.alive);
    if(day===10 && allNightMonstersDefeated) {
      // إنهاء الليلة العاشرة فور هزيمة الوحوش الثلاثة والانتقال إلى صباح اليوم الحادي عشر.
      day=11;
      gameTime=300;
      nightMonsters=[];
      nightMonsterSpawned=false;
      royalSceneStage="dialog";
      royalDialogShown=true;
      showMessage("🌅 انتصرت على وحوش الليلة العاشرة... هناك زائر ينتظرك!");
      updateTime(0);
      showRoyalKingDialog();
      saveGame();
    } else {
      showMessage("✨ هزمت وحش الليل! حصلت على طعام وعشر عملات.");
    }
  } else {
    showMessage("⚡ أصبت وحش الليل بسلاح الطاقة!");
  }
  updateHUD();
  saveGame();
  return true;
}

// --------------------------------
// مشهد الملك والانتقال إلى المملكة بعد اليوم العاشر
// --------------------------------
function ensureRoyalOverlay() {
  let overlay=document.getElementById("royalStoryOverlay");
  if(overlay) return overlay;
  overlay=document.createElement("div");
  overlay.id="royalStoryOverlay";
  overlay.style.cssText="position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;background:rgba(5,8,18,.92);color:#fff;font-family:Arial,sans-serif;padding:22px;box-sizing:border-box;text-align:center";
  overlay.innerHTML=`<div id="royalStoryCard" style="max-width:680px;width:100%;background:linear-gradient(145deg,#26344b,#101827);border:2px solid #c7a45b;border-radius:18px;padding:28px;box-shadow:0 15px 60px #0009"><div style="font-size:64px">👑</div><h2 style="color:#f5d98b;margin:8px 0 14px">ملك المملكة</h2><p id="royalStoryText" style="font-size:21px;line-height:1.9;margin:0 0 22px"></p><button id="royalStoryContinue" style="font-size:18px;padding:12px 28px;border:0;border-radius:10px;background:#d7b56b;color:#201707;font-weight:bold;cursor:pointer">أرافق الملك</button></div>`;
  document.body.appendChild(overlay);
  return overlay;
}

function showRoyalKingDialog() {
  if(royalSceneStage!=="dialog") return;
  const overlay=ensureRoyalOverlay();
  overlay.style.display="flex";
  document.getElementById("royalStoryText").textContent="أنت المحارب الذي كنا نبحث عنه. تعال معي، علينا القضاء على هؤلاء الذين يمتلكون أماكن خارج مملكتنا.";
  const button=document.getElementById("royalStoryContinue");
  button.textContent="أرافق الملك";
  button.onclick=beginRoyalJourney;
}

function beginRoyalJourney() {
  if(royalSceneStage!=="dialog") return;
  royalSceneStage="travel";
  saveGame();
  const overlay=ensureRoyalOverlay();
  const card=document.getElementById("royalStoryCard");
  card.innerHTML=`<div style="font-size:34px;color:#fff">الملك: هيا بنا!</div>`;
  overlay.style.display="flex";
  overlay.style.background="#000";
  setTimeout(()=>{
    royalSceneStage="realm";
    mode="royalRealm";
    player.x=100;
    player.y=GROUND-player.h;
    camera=0;
    overlay.style.display="none";
    showMessage("🏰 وصلت إلى مملكة الملك. استكشف الأرض والقصر والحراس!");
    saveGame();
  },1400);
}


function startPalaceAttack() {
  if(royalSceneStage!=="realm") return;
  royalSceneStage="palaceBattle";
  palaceAttackDone=true;
  mode="royalPalaceBattle";
  player.x=115; player.y=GROUND-player.h; camera=0;
  royalBattleMonsters=Array.from({length:6},(_,i)=>({
    x:330+i*190,hp:90,maxHp:90,alive:true,attackTimer:0,type:"fire"
  }));
  royalAllyTimer=0; royalEnemyTimer=0;
  showMessage("🔥 هجوم مفاجئ! ستة وحوش نارية اقتحموا القصر! قاتلهم مع الملك.");
  saveGame();
}

function showRoyalDialogue(text,buttonText,onContinue) {
  const overlay=ensureRoyalOverlay();
  overlay.style.display="flex";
  overlay.style.background="rgba(5,8,18,.96)";
  const card=document.getElementById("royalStoryCard");
  card.innerHTML=`<div style="font-size:58px">👑🔥</div><h2 style="color:#f5d98b">ملك المملكة</h2><p id="royalStoryText" style="font-size:21px;line-height:1.9">${text}</p><button id="royalStoryContinue" style="font-size:18px;padding:12px 28px;border:0;border-radius:10px;background:#d7b56b;color:#201707;font-weight:bold;cursor:pointer">${buttonText}</button>`;
  document.getElementById("royalStoryContinue").onclick=onContinue;
}

function beginFireKingdomJourney() {
  royalSceneStage="fireRealm";
  mode="fireRealm";
  fireMonsters=Array.from({length:10},(_,i)=>({
    x:380+i*145,hp:75,maxHp:75,alive:true,attackTimer:0
  }));
  fireBossHp=300; royalBossActive=false;
  royalAllyTimer=0; royalEnemyTimer=0;
  player.x=100; player.y=GROUND-player.h; camera=0;
  const overlay=ensureRoyalOverlay();
  overlay.style.display="flex"; overlay.style.background="#000";
  document.getElementById("royalStoryCard").innerHTML='<div style="font-size:32px;color:white">الملك: إلى مملكة النار!</div>';
  setTimeout(()=>{
    overlay.style.display="none";
    showMessage("🔥 وصلت إلى مملكة النار! معك خمسة محاربين. اهزم الوحوش العشرة ثم واجه الملك الناري.");
    saveGame();
  },1300);
}

function startFireBoss() {
  if(royalBossActive) return;
  royalBossActive=true;
  royalSceneStage="fireBoss";
  showMessage("👑🔥 ظهر الملك الناري! اهزمه مع الملك ومحاربيك.");
  saveGame();
}

function finishFireKingdom() {
  royalSceneStage="returnPalace";
  mode="royalRealm";
  player.x=100; camera=0;
  showRoyalDialogue("لقد انتصرنا على مملكة النار! حان وقت العودة إلى قصرنا، فقد أنقذتنا من خطر عظيم.","العودة إلى القصر",()=>{
    document.getElementById("royalStoryOverlay").style.display="none";
    royalSceneStage="realm";
    mode="royalRealm";
    day=Math.max(day,12);
    gameTime=900;
    player.x=100; camera=0;
    showMessage("🏰 عدتم إلى قصر المملكة بعد الانتصار على الملك الناري.");
    saveGame();
  });
}

function finalDialogue(title,text,button,action){
  const overlay=ensureRoyalOverlay(); overlay.style.display="flex"; overlay.style.background="rgba(3,8,20,.96)";
  const card=document.getElementById("royalStoryCard");
  card.innerHTML=`<div style="font-size:58px">❄️👑</div><h2 style="color:#f5d98b">${title}</h2><p style="font-size:21px;line-height:1.9">${text}</p><button id="royalStoryContinue" style="font-size:18px;padding:12px 28px;border:0;border-radius:10px;background:#d7b56b;color:#201707;font-weight:bold;cursor:pointer">${button}</button>`;
  document.getElementById("royalStoryContinue").onclick=action;
}
function startSnowInvasion(){
  if(finalStage!=="none" || royalSceneStage!=="realm" || snowAttackStarted) return;
  snowAttackStarted=true;
  finalStage="snowBattle"; royalSceneStage="snowBattle"; mode="snowBattle"; currentZone="home";
  snowMonsters=Array.from({length:6},(_,i)=>({x:360+i*170,hp:110,maxHp:110,alive:true,attackTimer:0}));
  snowAllyTimer=0; player.x=100; camera=0;
  finalDialogue("هجوم وحوش التل!","في اليوم الخامس عشر، غطّى الثلج أرض المملكة وهاجمت ستة وحوش جليدية القصر! الملك يطلب منك قيادة الدفاع ومطاردتهم حتى الجزيرة الجليدية.","إلى المعركة",()=>{document.getElementById("royalStoryOverlay").style.display="none";saveGame();});
  showMessage("❄️ هجوم وحوش التل! اهزم الوحوش الستة مع الملك."); saveGame();
}
function attackSnowMonster(){
  const target=snowMonsters.find(m=>m.alive && Math.abs(m.x-player.x)<125);
  if(!target){showMessage("اقترب من وحش التل ثم اضغط F.");return;}
  if(!((equippedTool==="weapon"&&caveWeapon)||(equippedTool==="axe"&&stats.axe>0))){showMessage("جهّز الفأس بالزر 1 أو سلاح الطاقة بالزر 3.");return;}
  if(nightCombatCooldown>0)return;
  target.hp-=equippedTool==="axe"?30:42; nightCombatCooldown=.5;
  if(target.hp<=0){target.hp=0;target.alive=false;showMessage("❄️ هزمت وحشًا جليديًا!");}
  if(snowMonsters.every(m=>!m.alive)){
    finalDialogue("انتصار على وحوش التل","نجحت في صد الهجوم. عدت إلى القصر، لكن الملك مرض فجأة. ماسك الملك ستجده داخل بيتك في اليوم الثامن عشر.","العودة إلى المملكة",()=>{
      document.getElementById("royalStoryOverlay").style.display="none";
      finalStage="none"; royalSceneStage="realm"; mode="island"; currentZone="home";
      player.x=820; camera=Math.max(0,player.x-350);
      showMessage("🤒 الملك مريض. في اليوم 18 ادخل بيتك لتحصل على ماسك الملك.");saveGame();
    });
  }
  saveGame();
}
function meetWitch(){
  // لم تعد هناك منطقة كهف أو ساحرة؛ الماسك يُجمع من داخل بيت اللاعب.
  collectSerum();
}
function collectSerum(){
  if(serumObtained || kingCured || day<18 || !insideCamp) return;
  serumObtained=true;
  maskGuardAsked=false;
  showMessage("🎭 حصلت على ماسك الملك! احتفظ به، ففي اليوم 19 سيأتي حارس القصر إلى بيتك ليأخذه.");
  updateHUD(); saveGame();
}
function talkToMaskGuard(){
  // الحارس لا ينتظر اللاعب في ساحة القصر؛ بل يأتي بنفسه إلى بيت اللاعب في اليوم 19.
  if(!insideCamp || day<19 || !serumObtained || kingCured || maskGuardAsked) return;
  maskGuardAsked=true;
  finalDialogue("حارس القصر جاء إلى بيتك","أنا حارس القصر. أرسلني الملك لأحضر الماسك. هاته لي من فضلك، سأوصله إلى الملك فوراً.","أعطيه الماسك",()=>{
    serumObtained=false;
    kingCured=true;
    finalStage="none";
    royalSceneStage="realm";
    mode="island";
    showMessage("🛡️ أعطيت الماسك لحارس القصر، وهو في طريقه إلى الملك!");
    updateHUD();
    finalDialogue("الحارس أخذ الماسك","شكراً لك! سأذهب الآن إلى الملك وأسلمه الماسك. الملك سيبدأ في التعافي، وفي اليوم العشرين سيكون تتويجك.","تمام",()=>{
      const overlay=document.getElementById("royalStoryOverlay");
      if(overlay) overlay.style.display="none";
      saveGame();
    });
    saveGame();
  });
  saveGame();
}

function giveSerumToKing(){
  if(!serumObtained || kingCured) return;
  if(currentZone!=="kingdom" || Math.abs(player.x-610)>230){showMessage("اذهب إلى حارس القصر وسلّمه الماسك.");return;}
  serumObtained=false;
  kingCured=true;
  finalStage="none";
  royalSceneStage="realm";
  mode="island";
  day=Math.max(day,17);
  showMessage("👑 الملك بدأ يتعافى! في اليوم العشرين سيتم تتويجك ملكاً.");
  finalDialogue("الملك يتعافى","أنقذت المملكة بالماسك. عندما يأتي اليوم العشرون، ستتولى حكم المملكة.","العودة إلى الساحة",()=>{
    document.getElementById("royalStoryOverlay").style.display="none";
    saveGame();
  });
  saveGame();
}
function showCoronation(){
  if(crownedKing||finalStage!=="none")return;
  finalStage="coronation";
  finalDialogue("يوم التتويج | اليوم 20","أمام الشعب والحراس، يضع الملك التاج فوق رأسك ويعلن أنك الحاكم الجديد للمملكة والجزيرة كلها!", "أقبل التاج",()=>{
    crownedKing=true;finalStage="none";day=20;lastCityAttackDay=20;
    document.getElementById("royalStoryOverlay").style.display="none";
    showMessage("👑 أصبحت الملك! استعد للدفاع عن مدنك ومملكتك.");saveGame();
  });
}
function startCityAttack(){
  if(finalStage!=="none"||!crownedKing)return;
  finalStage="cityBattle";royalSceneStage="cityBattle";mode="cityBattle";
  finalEnemies=Array.from({length:5},(_,i)=>({x:420+i*190,hp:100,maxHp:100,alive:true}));finalEnemyTimer=0;player.x=100;camera=0;
  finalDialogue("مدينة تهاجم حدودك!","وصلت أخبار أن مدينة مجاورة أرسلت جيشًا نحو مملكتك. تقدّم مع حراسك واهزم المهاجمين.","الدفاع عن المملكة",()=>{document.getElementById("royalStoryOverlay").style.display="none";saveGame();});
  showMessage("⚔️ اهزم جيش المدينة المهاجمة!");saveGame();
}
function attackCityEnemy(){
  const target=finalEnemies.find(m=>m.alive&&Math.abs(m.x-player.x)<130);
  if(!target){showMessage("اقترب من أحد المهاجمين ثم اضغط F.");return;}
  if(!((equippedTool==="weapon"&&caveWeapon)||(equippedTool==="axe"&&stats.axe>0))){showMessage("جهّز سلاحك أولاً بالزر 1 أو 3.");return;}
  target.hp-=equippedTool==="axe"?35:45;
  if(target.hp<=0)target.alive=false;
  if(finalEnemies.every(m=>!m.alive)){
    cityWins++;lastCityAttackDay=day;finalStage="none";royalSceneStage="realm";mode="royalRealm";player.x=100;camera=0;
    finalDialogue("انتصرت المملكة!","هزمت جيش المدينة وحميت شعبك. سيأتيك تحدٍ جديد بعد أيام، فالحاكم الحقيقي لا يتوقف عن حماية مملكته.","العودة إلى القصر",()=>{document.getElementById("royalStoryOverlay").style.display="none";saveGame();});
  }
  saveGame();
}
function startDaySkipTo35(){
  if(finalStage!=="none" || !crownedKing || day<22 || day>=35) return;
  finalStage="daySkip";
  royalSceneStage="daySkip";
  mode="daySkip";
  daySkipTimer=0;
  insideCamp=false;
  insidePalace=false;
  currentZone="kingdom";
  player.x=480;
  player.y=GROUND-player.h;
  camera=0;
  showMessage("📅 اليوم 22: مرت أيام كثيرة بعد التتويج...");
  saveGame();
}

function startBetrayal(){
  if(finalStage!=="none")return;
  day=35;
  finalStage="betrayal";royalSceneStage="betrayal";mode="betrayal";betrayalTimer=0;
  betrayalCombatStarted=false;
  betrayalHitTimer=0;
  betrayalLeaderHitTimer=0;
  betrayalEnemies=Array.from({length:6},(_,i)=>({
    x:120+i*140,
    hp:i===5?999:70,
    maxHp:i===5?999:70,
    alive:i<5,
    leader:i===5
  }));
  player.x=480;player.y=GROUND-player.h;camera=0;
  finalDialogue("اليوم 35 | الخيانة","بعد مرور الأيام، انقلب أهل المملكة عليك! الحراس والناس يهاجمونك. دافع عن نفسك واهزمهم، لكن قائدهم الأخير لن يستسلم بسهولة.","ابدأ القتال",()=>{
    document.getElementById("royalStoryOverlay").style.display="none";
    betrayalCombatStarted=true;
    betrayalTimer=0;
    saveGame();
  });
  saveGame();
}

function attackBetrayalEnemy(){
  if(finalStage!=="betrayal" || !betrayalCombatStarted) return;
  const regular=betrayalEnemies.filter(enemy=>!enemy.leader && enemy.alive);
  const target=regular
    .filter(enemy=>Math.abs(enemy.x-player.x)<135)
    .sort((a,b)=>Math.abs(a.x-player.x)-Math.abs(b.x-player.x))[0];
  if(target){
    const damage=equippedTool==="weapon"&&caveWeapon?55:(equippedTool==="axe"&&stats.axe>0?45:32);
    target.hp=Math.max(0,target.hp-damage);
    if(target.hp===0){target.alive=false;showMessage("⚔️ هزمت أحد المهاجمين!");}
    else showMessage("⚔️ أصبت المهاجم. أكمل الدفاع عن نفسك!");
    if(betrayalEnemies.filter(enemy=>!enemy.leader&&enemy.alive).length===0){
      const leader=betrayalEnemies.find(enemy=>enemy.leader);
      if(leader) leader.alive=true;
      showMessage("⚠️ بقي قائد الحراس وحده! إنه يتقدم نحوك.");
    }
    saveGame();
    return;
  }
  const leader=betrayalEnemies.find(enemy=>enemy.leader&&enemy.alive);
  if(leader && Math.abs(leader.x-player.x)<145){
    showMessage("🛡️ قائد الحراس أقوى من أن تهزمه. حاول الابتعاد عنه!");
  } else {
    showMessage("اقترب من أحد المهاجمين ثم اضغط F للهجوم.");
  }
}

function updateBetrayalBattle(dt){
  if(!betrayalCombatStarted) return;
  player.moving=false;
  if(keys["ArrowRight"]||keys.d){player.x+=player.speed;player.facing=1;player.moving=true;}
  if(keys["ArrowLeft"]||keys.a){player.x-=player.speed;player.facing=-1;player.moving=true;}
  player.x=Math.max(45,Math.min(canvas.width-55,player.x));
  camera=0;
  if(player.moving) player.anim+=dt*10;

  const regular=betrayalEnemies.filter(enemy=>!enemy.leader&&enemy.alive);
  regular.forEach(enemy=>{
    const dx=player.x-enemy.x;
    if(Math.abs(dx)>48) enemy.x+=Math.sign(dx)*32*dt;
  });

  if(regular.length){
    betrayalHitTimer+=dt;
    if(betrayalHitTimer>=1.7){
      betrayalHitTimer=0;
      stats.health=Math.max(0,stats.health-6);
      updateHUD();
      if(stats.health<=0){finishDreamEnding();return;}
    }
  } else {
    const leader=betrayalEnemies.find(enemy=>enemy.leader);
    if(leader && leader.alive){
      const dx=player.x-leader.x;
      if(Math.abs(dx)>52) leader.x+=Math.sign(dx)*Math.max(95,Math.abs(dx)*2)*dt;
      else {
        betrayalLeaderHitTimer+=dt;
        if(betrayalLeaderHitTimer>=0.85){
          betrayalLeaderHitTimer=0;
          stats.health=Math.max(0,stats.health-25);
          updateHUD();
          showMessage("⚔️ قائد الحراس أصابك!");
          if(stats.health<=0){finishDreamEnding();return;}
        }
      }
      // بعد إسقاط بقية المهاجمين، تنتهي المواجهة حتمًا بضربة القائد كما في القصة.
      if(betrayalTimer>=18){
        stats.health=0;
        updateHUD();
        showMessage("💥 قائد الحراس وجّه ضربته الأخيرة!");
        finishDreamEnding();
        return;
      }
    }
  }
  betrayalTimer+=dt;
  if(Math.floor(betrayalTimer)%5===0) {
    // الحفظ التلقائي أثناء المعركة، دون حفظ متكرر في كل إطار.
    if(Math.floor((betrayalTimer-dt)/5)!==Math.floor(betrayalTimer/5)) saveGame();
  }
}
function finishDreamEnding(){
  finalStage="dream";finished=true;royalSceneStage="dream";
  const overlay=ensureRoyalOverlay();overlay.style.display="flex";overlay.style.background="#05070d";
  const card=document.getElementById("royalStoryCard");
  card.innerHTML='<div style="font-size:26px;color:#d7dce8;line-height:2.1">تفتح عينيك ببطء... أنت مستلقٍ على سريرك، وكل شيء هادئ.<br><br><div style="font-size:32px;color:#fff">أوف يا إلهي... ده كان حلم.</div><div style="font-size:64px;font-weight:900;letter-spacing:8px;color:#fff;margin-top:30px">THE END</div></div>';

  // زر إعادة اللعب يظهر في شاشة النهاية ويمسح حفظ الرحلة الحالية قبل البدء من جديد.
  const restart=document.createElement("button");
  restart.id="dreamRestartButton";
  restart.type="button";
  restart.textContent="🔄 إعادة اللعبة من البداية";
  restart.style.cssText=[
    "display:block", "margin:32px auto 0", "padding:14px 28px",
    "border:2px solid #f4d58a", "border-radius:14px",
    "background:linear-gradient(135deg,#8d3030,#542020)",
    "color:#fff", "font-size:19px", "font-weight:800",
    "cursor:pointer", "box-shadow:0 5px 18px rgba(0,0,0,.4)"
  ].join(";");
  restart.addEventListener("click",()=>{
    try { localStorage.removeItem(SAVE_KEY); } catch(error) {}
    window.location.reload();
  });
  card.appendChild(restart);

  saveGame();
}
function updateFinalStages(dt){
  // الوقت يستمر أثناء المهمات، ويثبت على اليوم 35 خلال مشهد الخيانة الأخير.
  if(finalStage!=="betrayal") updateTime(dt);
  if(finalStage==="snowBattle"){
    player.x=Math.max(0,Math.min(1700,player.x+((keys.ArrowRight||keys.d)?player.speed:0)-((keys.ArrowLeft||keys.a)?player.speed:0)));
    if(keys.ArrowRight||keys.d)player.facing=1;if(keys.ArrowLeft||keys.a)player.facing=-1;
    camera=Math.max(0,Math.min(1800-canvas.width,player.x-350));
    snowAllyTimer+=dt;finalEnemyTimer+=dt;nightCombatCooldown=Math.max(0,nightCombatCooldown-dt);
    if(snowAllyTimer>1.4){snowAllyTimer=0;const m=snowMonsters.find(x=>x.alive);if(m){m.hp-=20;if(m.hp<=0)m.alive=false;}}
    if(finalEnemyTimer>2.5){finalEnemyTimer=0;if(snowMonsters.some(m=>m.alive)){stats.health=Math.max(1,stats.health-4);updateHUD();}}
  } else if(finalStage==="iceCave"){
    player.x=Math.max(0,Math.min(900,player.x+((keys.ArrowRight||keys.d)?player.speed:0)-((keys.ArrowLeft||keys.a)?player.speed:0)));
    if(keys.ArrowRight||keys.d)player.facing=1;if(keys.ArrowLeft||keys.a)player.facing=-1;
    camera=Math.max(0,Math.min(900-canvas.width,player.x-350));
    if(finalFood>=4){/* الرفيقان يختفيان بعد جمع الطعام */}

  } else if(finalStage==="returnKing"){
    player.x=Math.max(0,Math.min(1700,player.x+((keys.ArrowRight||keys.d)?player.speed:0)-((keys.ArrowLeft||keys.a)?player.speed:0)));
    camera=Math.max(0,Math.min(1800-canvas.width,player.x-350));
    if(player.x>650){player.x=100;camera=0;giveSerumToKing();}
  } else if(finalStage==="cityBattle"){
    player.x=Math.max(0,Math.min(1700,player.x+((keys.ArrowRight||keys.d)?player.speed:0)-((keys.ArrowLeft||keys.a)?player.speed:0)));
    if(keys.ArrowRight||keys.d)player.facing=1;if(keys.ArrowLeft||keys.a)player.facing=-1;
    camera=Math.max(0,Math.min(1800-canvas.width,player.x-350));
    finalEnemyTimer+=dt;
    if(finalEnemyTimer>1.5){finalEnemyTimer=0;const m=finalEnemies.find(x=>x.alive);if(m)m.hp-=20;if(m&&m.hp<=0)m.alive=false;}
  } else if(finalStage==="daySkip"){
    daySkipTimer+=dt;
    if(daySkipTimer>=3.8){
      day=35;
      finalStage="none";
      royalSceneStage="realm";
      mode="island";
      startBetrayal();
    }
  } else if(finalStage==="betrayal"){
    updateBetrayalBattle(dt);
  }
  player.y=GROUND-player.h;if(player.moving)player.anim+=dt*10;
}
function drawSnowMonster(x){
  ctx.save();ctx.translate(x,338);
  ctx.fillStyle="#b9e8f2";ctx.beginPath();ctx.ellipse(0,-36,25,31,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#e9fbff";ctx.beginPath();ctx.arc(0,-70,22,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#287d9b";ctx.fillRect(-13,-75,7,7);ctx.fillRect(7,-75,7,7);
  ctx.strokeStyle="#d9f8ff";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-20,-43);ctx.lineTo(-39,-22);ctx.moveTo(20,-43);ctx.lineTo(39,-22);ctx.stroke();
  ctx.fillStyle="#557c91";ctx.fillRect(-18,-8,14,8);ctx.fillRect(5,-8,14,8);ctx.restore();
}
function drawFinalScene(){
  const w=canvas.width,h=canvas.height;const ice=finalStage==="snowBattle"||finalStage==="iceCave";
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,ice?"#8ac6df":"#493b35");g.addColorStop(1,ice?"#e8f7fa":"#a88b66");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle=ice?"#eafaff":"#8b7154";ctx.fillRect(0,310,w,110);
  if(finalStage==="snowBattle"){
    for(let i=0;i<8;i++){let x=i*150-camera*.3;ctx.fillStyle="#d8f3fa";ctx.beginPath();ctx.moveTo(x,310);ctx.lineTo(x+75,170);ctx.lineTo(x+150,310);ctx.fill();}
    snowMonsters.forEach(m=>{if(!m.alive)return;let x=m.x-camera;drawSnowMonster(x);ctx.fillStyle="#1b3d55";ctx.fillRect(x-27,226,54,7);ctx.fillStyle="#54d8ef";ctx.fillRect(x-27,226,54*m.hp/m.maxHp,7);});
    // الملك ورفيقان يساندون اللاعب
    for(let i=0;i<3;i++)drawGuardSprite(170+i*55-camera,i===0?"king":"guard");
    ctx.fillStyle="#163b51";ctx.fillRect(16,16,330,42);ctx.fillStyle="white";ctx.font="16px Arial";ctx.fillText("هجوم وحوش التل | المتبقي: "+snowMonsters.filter(m=>m.alive).length,28,43);
  } else if(finalStage==="iceCave"){
    ctx.fillStyle="#162b3a";ctx.fillRect(0,0,w,310);for(let i=0;i<10;i++){let x=i*110-camera*.3;ctx.fillStyle="#4e8194";ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+28,65+(i%3)*20);ctx.lineTo(x+55,0);ctx.fill();}
    // نقاط الإمدادات داخل الكهف
    const foods=[180,300,430,560],waters=[245,490];
    foods.forEach((x,i)=>{if(!finalFoodPicked[i]&&x-camera> -30&&x-camera<w+30){ctx.font="30px Arial";ctx.fillText("🍖",x-camera,285);}});
    waters.forEach((x,i)=>{if(!finalWaterPicked[i]&&x-camera> -30&&x-camera<w+30){ctx.font="30px Arial";ctx.fillText("💧",x-camera,285);}});
    ctx.font="58px Arial";ctx.fillText("🧙‍♀️",820-camera,285);
    if(finalFood<4){drawGuardSprite(100-camera,"guard");drawGuardSprite(145-camera,"guard");}
    ctx.fillStyle="#10202c";ctx.fillRect(16,16,420,48);ctx.fillStyle="white";ctx.font="15px Arial";ctx.fillText(`كهف الساحرة | الطعام ${finalFood}/4 (E) | الماء ${finalWater}/2 (G)`,28,45);
  } else if(finalStage==="returnKing"){
    ctx.fillStyle="#8e765b";ctx.fillRect(600-camera,125,300,185);ctx.fillStyle="#d7c59d";ctx.fillRect(635-camera,155,230,155);ctx.fillStyle="#4a392d";ctx.fillRect(720-camera,225,55,85);
    ctx.fillStyle="#fff";ctx.font="bold 17px Arial";ctx.fillText("العودة إلى القصر بالماسك",30,48);
    drawGuardSprite(500-camera,"king");
  } else if(finalStage==="cityBattle"){
    ctx.fillStyle="#8e765b";ctx.fillRect(610-camera,125,270,185);ctx.fillStyle="#d7bf91";ctx.fillRect(650-camera,155,190,155);ctx.fillStyle="#5b4939";ctx.fillRect(720-camera,225,50,85);
    finalEnemies.forEach(m=>{if(!m.alive)return;drawGuardSprite(m.x-camera,"enemy");ctx.fillStyle="#331";ctx.fillRect(m.x-camera-22,225,44,6);ctx.fillStyle="#db5c51";ctx.fillRect(m.x-camera-22,225,44*m.hp/m.maxHp,6);});
    for(let i=0;i<5;i++)drawGuardSprite(130+i*42-camera,"guard");
    ctx.fillStyle="#18283a";ctx.fillRect(16,16,380,44);ctx.fillStyle="white";ctx.font="16px Arial";ctx.fillText("الدفاع عن المملكة | المهاجمون: "+finalEnemies.filter(m=>m.alive).length,28,44);
  } else if(finalStage==="daySkip"){
    drawDaySkipScene(w,h);
  } else if(finalStage==="betrayal"){
    drawBetrayalAnimation(w,h);
  }
}
function drawDaySkipScene(w,h){
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,"#15283d");g.addColorStop(1,"#4b5260");
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle="#f1d58b";ctx.font="bold 30px Arial";ctx.textAlign="center";
  ctx.fillText("مرت الأيام بعد التتويج...",w/2,110);
  const pulse=(Math.sin(daySkipTimer*5)+1)/2;
  ctx.fillStyle=`rgba(255,255,255,${.55+pulse*.4})`;
  ctx.font="bold 52px Arial";ctx.fillText("22   ➜   35",w/2,220);
  ctx.fillStyle="#d7e6f2";ctx.font="20px Arial";
  ctx.fillText("تستعد المملكة لليوم الذي ستنكشف فيه الخيانة",w/2,285);
  ctx.textAlign="start";
}

function drawBetrayalAnimation(w,h){
  ctx.fillStyle="#17131b";ctx.fillRect(0,0,w,h);
  const wall=ctx.createLinearGradient(0,90,0,310);
  wall.addColorStop(0,"#51404a");wall.addColorStop(1,"#241d27");
  ctx.fillStyle=wall;ctx.fillRect(w*.12,110,w*.76,200);
  ctx.fillStyle="#3a2930";ctx.fillRect(0,310,w,110);
  // أعمدة القصر وأضواء خافتة.
  for(let i=0;i<4;i++){
    const x=110+i*245;ctx.fillStyle="#8d6a48";ctx.fillRect(x,130,18,180);
    ctx.fillStyle="#e1b967";ctx.beginPath();ctx.arc(x+9,117,11,0,Math.PI*2);ctx.fill();
  }
  const regular=betrayalEnemies.filter(enemy=>!enemy.leader&&enemy.alive);
  betrayalEnemies.forEach(enemy=>{
    if(!enemy.alive)return;
    drawGuardSprite(enemy.x-camera, "enemy");
    if(!enemy.leader){
      ctx.fillStyle="#251a20";ctx.fillRect(enemy.x-camera-24,220,48,7);
      ctx.fillStyle="#db655c";ctx.fillRect(enemy.x-camera-24,220,48*Math.max(0,enemy.hp/enemy.maxHp),7);
    }else{
      ctx.fillStyle="#ffd37a";ctx.font="bold 17px Arial";ctx.fillText("القائد الأخير",enemy.x-camera-54,200);
    }
  });
  ctx.fillStyle="rgba(8,15,25,.82)";ctx.fillRect(16,16,390,55);
  ctx.fillStyle="#fff";ctx.font="bold 17px Arial";
  ctx.fillText("اليوم 35 | المهاجمون المتبقون: "+regular.length,30,40);
  ctx.font="13px Arial";ctx.fillText(regular.length?"اقترب منهم واضغط F للهجوم":"قائد الحراس الأخير يقترب...",30,60);
}

function drawGuardSprite(x,type="guard"){
  ctx.save();ctx.translate(x,0);
  ctx.fillStyle=type==="enemy"?"#552c35":type==="king"?"#8a6424":"#334b65";ctx.beginPath();ctx.moveTo(-13,270);ctx.lineTo(13,270);ctx.lineTo(19,311);ctx.lineTo(-19,311);ctx.closePath();ctx.fill();
  ctx.fillStyle=type==="king"?"#d7b56b":"#b98561";ctx.beginPath();ctx.arc(0,254,12,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=type==="king"?"#f1c94e":"#aebdca";ctx.fillRect(-14,238,28,6);ctx.fillRect(-9,228,5,12);ctx.fillRect(4,228,5,12);
  ctx.strokeStyle="#cbd6df";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(16,260);ctx.lineTo(25,300);ctx.stroke();
  if(type==="king"){ctx.fillStyle="#eac54f";ctx.beginPath();ctx.moveTo(-12,244);ctx.lineTo(-8,229);ctx.lineTo(0,239);ctx.lineTo(8,227);ctx.lineTo(13,244);ctx.fill();}
  ctx.restore();
}

function attackRoyalEnemy() {
  if(finalStage==="snowBattle"){attackSnowMonster();return;}
  if(finalStage==="cityBattle"){attackCityEnemy();return;}
  if(!["palaceBattle","fireRealm","fireBoss"].includes(royalSceneStage)) return;
  const isFire=royalSceneStage==="fireRealm";
  const list=isFire?fireMonsters:royalBattleMonsters;
  let target=null;
  if(royalSceneStage==="fireBoss") {
    if(Math.abs(player.x-950)>180) { showMessage("اقترب من الملك الناري لمهاجمته!"); return; }
    fireBossHp-=equippedTool==="axe"?25:35;
    showMessage("⚔️ أصبت الملك الناري!");
    if(fireBossHp<=0) {
      fireBossHp=0;
      finishFireKingdom();
    }
    saveGame(); return;
  }
  target=list.find(m=>m.alive && Math.abs(m.x-player.x)<145);
  if(!target) { showMessage("اقترب من أحد الوحوش واضغط F للهجوم."); return; }
  if(!((equippedTool==="weapon" && caveWeapon) || (equippedTool==="axe" && stats.axe>0))) {
    showMessage("جهّز الفأس بالزر 1 أو سلاح الطاقة بالزر 3 أولاً."); return;
  }
  if(nightCombatCooldown>0) return;
  target.hp-=equippedTool==="axe"?25:35;
  nightCombatCooldown=.5;
  if(target.hp<=0) {
    target.hp=0; target.alive=false;
    showMessage("🔥 هزمت وحشاً نارياً!");
    if(list.every(m=>!m.alive)) {
      if(isFire) startFireBoss();
      else {
        royalSceneStage="fireDialog";
        showRoyalDialogue("كانت هذه وحوش مملكة النار! لقد هاجمونا من أرضهم. علينا أن نستعد للهجوم عليهم أيضاً ونأخذ منهم مملكتهم!","انطلق إلى مملكة النار",beginFireKingdomJourney);
      }
    }
  } else showMessage("⚔️ ضربة قوية! الوحش الناري ما زال يقاتل.");
  saveGame();
}

function updateRoyalBattle(dt) {
  const isFire=royalSceneStage==="fireRealm" || royalSceneStage==="fireBoss";
  const list=isFire?fireMonsters:royalBattleMonsters;
  royalAllyTimer+=dt; royalEnemyTimer+=dt;
  // الملك ومحاربوه يساندون اللاعب ويصيبون أقرب وحش كل فترة.
  if(royalAllyTimer>=1.15) {
    royalAllyTimer=0;
    const target=list.find(m=>m.alive);
    if(target) {
      // في مملكة النار يهاجم المحاربون الخمسة معاً، وكل سلاح يسبب 10 ضرر.
      target.hp-=isFire?50:10;
      if(target.hp<=0) {
        target.hp=0; target.alive=false;
        if(list.every(m=>!m.alive)) {
          if(isFire) startFireBoss();
          else {
            royalSceneStage="fireDialog";
            showRoyalDialogue("كانت هذه وحوش مملكة النار! لقد هاجمونا من أرضهم. علينا أن نستعد للهجوم عليهم أيضاً ونأخذ منهم مملكتهم!","انطلق إلى مملكة النار",beginFireKingdomJourney);
          }
        }
      }
    } else if(royalSceneStage==="fireBoss") {
      fireBossHp-=50;
      if(fireBossHp<=0) { fireBossHp=0; finishFireKingdom(); }
    }
  }
  if(royalEnemyTimer>=2.2) {
    royalEnemyTimer=0;
    const alive=list.filter(m=>m.alive);
    if(alive.length) {
      stats.health=Math.max(0,stats.health-10);
      updateHUD();
      showMessage("🔥 وحش ناري أصابك! خسرت 10 نقاط صحة.");
    } else if(royalSceneStage==="fireBoss") {
      stats.health=Math.max(0,stats.health-10);
    }
  }
  // لا تظهر شاشة "نهاية اللعبة" عند خسارة الصحة؛ تستمر المغامرة.
}

function drawFireCreature(x,groundY,boss=false) {
  ctx.save(); ctx.translate(x,groundY);
  const scale=boss?1.65:1;
  ctx.scale(scale,scale);
  ctx.fillStyle="#a92d18"; ctx.fillRect(-20,-48,40,43);
  ctx.fillStyle="#f05b20"; ctx.beginPath(); ctx.arc(0,-62,24,0,Math.PI*2); ctx.fill();
  ctx.fillStyle="#ffb52e";
  ctx.beginPath(); ctx.moveTo(-17,-77); ctx.lineTo(-25,-105); ctx.lineTo(-5,-84); ctx.fill();
  ctx.beginPath(); ctx.moveTo(17,-77); ctx.lineTo(25,-105); ctx.lineTo(5,-84); ctx.fill();
  ctx.fillStyle="#fff1a8"; ctx.fillRect(-11,-67,7,8); ctx.fillRect(5,-67,7,8);
  ctx.fillStyle="#4a1b12"; ctx.fillRect(-27,-5,18,7); ctx.fillRect(9,-5,18,7);
  ctx.restore();
}

function drawRoyalBattleScene() {
  const w=canvas.width,h=canvas.height;
  const fire=royalSceneStage==="fireRealm" || royalSceneStage==="fireBoss";
  const sky=ctx.createLinearGradient(0,0,0,h);
  if(fire) { sky.addColorStop(0,"#260d12"); sky.addColorStop(1,"#9a321c"); }
  else { sky.addColorStop(0,"#53677c"); sky.addColorStop(1,"#c1a477"); }
  ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
  ctx.fillStyle=fire?"#3c211d":"#9a865d"; ctx.fillRect(0,310,w,110);
  if(fire) {
    for(let i=0;i<12;i++) {
      const fx=i*105-camera*.5;
      ctx.fillStyle="#e65a1e"; ctx.beginPath(); ctx.moveTo(fx,310); ctx.lineTo(fx+28,240+(i%3)*25); ctx.lineTo(fx+58,310); ctx.fill();
    }
    ctx.fillStyle="#b65b2b"; ctx.fillRect(690-camera,125,300,185);
    ctx.fillStyle="#e85b2a"; ctx.fillRect(725-camera,90,230,40);
    ctx.fillStyle="#471b16"; ctx.fillRect(810-camera,215,60,95);
    ctx.fillStyle="#fff0b0"; ctx.font="bold 18px Arial"; ctx.fillText("مملكة النار",735-camera,115);
  } else {
    ctx.fillStyle="#80664c"; ctx.fillRect(570-camera,135,310,175);
    ctx.fillStyle="#d6c39a"; ctx.fillRect(600-camera,160,250,150);
    ctx.fillStyle="#514032"; ctx.fillRect(690-camera,235,60,75);
    ctx.fillStyle="#e5cb8b"; ctx.beginPath(); ctx.moveTo(560-camera,160); ctx.lineTo(725-camera,70); ctx.lineTo(890-camera,160); ctx.fill();
    ctx.fillStyle="#f4df9a"; ctx.font="bold 18px Arial"; ctx.fillText("قصر المملكة",650-camera,145);
  }
  // خمسة محاربين مع الملك في مملكة النار، والملك حاضر أيضاً في معركة القصر.
  const allyCount=fire?5:1;
  for(let i=0;i<allyCount;i++) {
    const ax=player.x+115+i*42-camera;
    drawGuardSprite(ax,i===0?"king":"guard");
  }
  const list=fire?fireMonsters:royalBattleMonsters;
  list.forEach(m=>{
    if(!m.alive) return;
    const x=m.x-camera;
    drawFireCreature(x,338,false);
    ctx.fillStyle="#241b35"; ctx.fillRect(x-28,230,56,7);
    ctx.fillStyle="#ff8a36"; ctx.fillRect(x-28,230,56*Math.max(0,m.hp/m.maxHp),7);
  });
  if(royalSceneStage==="fireBoss") {
    drawFireCreature(950-camera,338,true);
    ctx.fillStyle="#211"; ctx.fillRect(w/2-120,24,240,12);
    ctx.fillStyle="#ff6b2d"; ctx.fillRect(w/2-120,24,240*Math.max(0,fireBossHp/300),12);
    ctx.fillStyle="#fff"; ctx.font="16px Arial"; ctx.fillText("الملك الناري",w/2-48,18);
  }
  ctx.fillStyle="rgba(20,10,10,.75)"; ctx.fillRect(16,16,390,48);
  ctx.fillStyle="#fff"; ctx.font="15px Arial";
  const left=list.filter(m=>m.alive).length;
  ctx.fillText(fire?`مملكة النار | الوحوش المتبقية: ${left}`:`هجوم على القصر | الوحوش المتبقية: ${left}`,28,45);
}

function drawPalaceInterior() {
  const w=canvas.width, h=canvas.height;
  const bg=ctx.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,"#26334b"); bg.addColorStop(1,"#6b5542");
  ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);
  ctx.fillStyle="#d5bd8b"; ctx.fillRect(35,35,w-70,h-70);
  ctx.fillStyle="#8b6849"; ctx.fillRect(55,55,w-110,h-110);
  ctx.fillStyle="#e5d0a2"; ctx.fillRect(75,75,w-150,h-150);
  // عرش الملك في منتصف القاعة
  ctx.fillStyle="#68402f"; ctx.fillRect(390,165,180,145);
  ctx.fillStyle="#b88b43"; ctx.fillRect(410,145,140,25);
  ctx.fillStyle="#d7b65f"; ctx.beginPath(); ctx.moveTo(400,150); ctx.lineTo(425,95); ctx.lineTo(455,130); ctx.lineTo(480,85); ctx.lineTo(505,130); ctx.lineTo(535,95); ctx.lineTo(560,150); ctx.closePath(); ctx.fill();
  ctx.fillStyle="#fff1c5"; ctx.font="bold 24px Tahoma,Arial"; ctx.textAlign="center";
  ctx.fillText("قاعة عرش المملكة",480,55);
  ctx.font="18px Tahoma,Arial"; ctx.fillText("الملك ينتظرك",480,335);
  ctx.textAlign="start";
  drawGuardSprite(265,"guard"); drawGuardSprite(695,"guard");
  drawGuardSprite(465,"king");
  const px=Math.max(100,Math.min(w-100,player.x));
  const py=GROUND-player.h;
  ctx.fillStyle="#347fa1"; ctx.fillRect(px,py+18,25,31);
  ctx.fillStyle="#e6b38d"; ctx.beginPath(); ctx.arc(px+13,py+8,11,0,Math.PI*2); ctx.fill();
  ctx.fillStyle="#34251e"; ctx.beginPath(); ctx.arc(px+13,py+3,11,Math.PI,Math.PI*2); ctx.fill();
  ctx.fillStyle="#fff"; ctx.font="14px Tahoma,Arial"; ctx.textAlign="center";
  ctx.fillText("تحرك داخل القاعة، واضغط زر الخروج للعودة للساحة",480,390);
  ctx.textAlign="start";
}

function drawRoyalRealm() {
  const w=canvas.width,h=canvas.height;
  const night=getNightAmount();
  const sky=ctx.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,night>0.5?"#101c39":"#668eb4");
  sky.addColorStop(1,night>0.5?"#43516b":"#d8c58d");
  ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
  ctx.fillStyle=night>0.5?"#f0f1dc":"#ffe58b";
  ctx.beginPath(); ctx.arc(820-camera*.08,75,night>0.5?25:36,0,Math.PI*2); ctx.fill();
  if(night>0.5){for(let i=0;i<40;i++){ctx.fillStyle="rgba(255,255,255,.85)";ctx.fillRect((i*83)%960,(i*47)%150,2,2);}}
  // تلال بعيدة
  ctx.fillStyle="#66815b";
  for(let i=0;i<5;i++) {
    const x=i*250-(camera*.25%250);
    ctx.beginPath(); ctx.moveTo(x-80,310); ctx.quadraticCurveTo(x+70,120,x+230,310); ctx.fill();
  }
  // الأرض الواسعة وساحة المملكة
  ctx.fillStyle="#9a865d"; ctx.fillRect(0,310,w,110);
  ctx.fillStyle="#c6ae79"; ctx.fillRect(0,310,w,18);
  // أرض خضراء موحدة تضم القصر والحراس وبيت اللاعب.
  ctx.fillStyle="#4d9a50"; ctx.fillRect(0,328,w,12);
  ctx.fillStyle="#79bd61"; ctx.fillRect(0,340,w,80);
  // أشجار حقيقية قابلة للقطع بالفأس، موزعة داخل المنطقة الخضراء.
  drawTrees();
  drawAnimals();
  // بيت اللاعب داخل منطقة الملك، بالقرب من القصر والحراس.
  if(camp) drawCamp();
  // القصر الكبير في منتصف المشهد
  const cx=610-camera;
  ctx.fillStyle="#6e5542"; ctx.fillRect(cx-145,155,290,155);
  ctx.fillStyle="#b9a078"; ctx.fillRect(cx-125,175,250,135);
  ctx.fillStyle="#554235"; ctx.fillRect(cx-28,235,56,75);
  ctx.fillStyle="#d6c39a"; ctx.fillRect(cx-180,125,75,185); ctx.fillRect(cx+105,125,75,185);
  ctx.fillStyle="#80664c";
  ctx.beginPath(); ctx.moveTo(cx-195,130); ctx.lineTo(cx-142,65); ctx.lineTo(cx-90,130); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx+90,130); ctx.lineTo(cx+142,65); ctx.lineTo(cx+195,130); ctx.fill();
  ctx.fillStyle="#e5cb8b"; ctx.beginPath(); ctx.moveTo(cx-155,175); ctx.lineTo(cx,90); ctx.lineTo(cx+155,175); ctx.fill();
  ctx.fillStyle="#46352c"; ctx.fillRect(cx-15,125,30,45);
  ctx.fillStyle="#f4df9a"; ctx.font="bold 20px Arial"; ctx.textAlign="center"; ctx.fillText("قصر المملكة",cx,145); ctx.textAlign="start";
  // رايات القصر
  ctx.fillStyle="#d8bd69"; ctx.fillRect(cx-150,48,4,75); ctx.fillRect(cx+146,48,4,75);
  ctx.fillStyle="#9b3d3d"; ctx.beginPath(); ctx.moveTo(cx-146,50); ctx.lineTo(cx-105,62); ctx.lineTo(cx-146,78); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx+150,50); ctx.lineTo(cx+190,62); ctx.lineTo(cx+150,78); ctx.fill();
  // حراس موزعون حول القصر وعلى الطريق
  for(let i=0;i<8;i++) {
    const gx=170+i*115-camera;
    if(gx<-35 || gx>w+35) continue;
    drawGuardSprite(gx,"guard");
  }
  if(crownedKing){drawGuardSprite(500-camera,"king");ctx.fillStyle="#fff2bd";ctx.font="bold 17px Arial";ctx.fillText("الملك الجديد",455-camera,205);}
  // لافتة المهمة التالية
  ctx.fillStyle="rgba(25,35,45,.78)"; ctx.fillRect(18,18,330,48);
  ctx.fillStyle="#fff"; ctx.font="16px Arial"; ctx.fillText("مملكة الملك | استكشف القصر وساحة الحراس",32,48);
  if(night>0){ctx.fillStyle=`rgba(8,15,45,${night*.48})`;ctx.fillRect(0,0,w,h);}
}

function drawOreMountain() {
  if(oreMountain.broken) return;
  const x=oreMountain.x-camera;
  if(x < -130 || x > 1100) return;
  ctx.fillStyle="#626d75";
  ctx.beginPath(); ctx.moveTo(x-95,340); ctx.lineTo(x-72,280); ctx.lineTo(x-42,245); ctx.lineTo(x-12,205); ctx.lineTo(x+18,232); ctx.lineTo(x+48,255); ctx.lineTo(x+88,340); ctx.closePath(); ctx.fill();
  ctx.fillStyle="#87949a";
  ctx.beginPath(); ctx.moveTo(x-42,245); ctx.lineTo(x-12,205); ctx.lineTo(x+18,232); ctx.lineTo(x+2,251); ctx.closePath(); ctx.fill();
  ctx.fillStyle="#b9c4c8";
  ctx.fillRect(x-45,286,13,5); ctx.fillRect(x+28,270,16,5); ctx.fillRect(x-5,310,12,5);
  ctx.fillStyle="#d7a65c";
  ctx.fillRect(x+5,285,8,5); ctx.fillRect(x-27,316,7,4);
}

function mineOreMountain() {
  if(!started || finished || mode!=="island" || insideCamp) return false;
  if(oreMountain.broken || Math.abs(player.x-oreMountain.x)>115) return false;
  if(stats.pickaxe<=0 || equippedTool!=="pickaxe") {
    showMessage("⛏️ تحتاج إلى صناعة وتجهيز المعول بالزر 2 لتكسير الجبل.");
    return true;
  }
  if(miningCooldown>0) return true;
  oreMountain.broken=true;
  oreMountain.respawnDay=day+1;
  stats.stone+=7;
  stats.iron=(stats.iron||0)+1;
  miningCooldown=1;
  showMessage("⛏️ كسرت الجبل! حصلت على 7 أحجار وقطعة حديد. سيعود غداً.");
  updateHUD(); saveGame();
  return true;
}

function updateOreMountain() {
  if(oreMountain.broken && oreMountain.respawnDay>0 && day>=oreMountain.respawnDay) {
    oreMountain.broken=false;
    oreMountain.respawnDay=0;
    showMessage("🏔️ عاد جبل المعادن من جديد! يمكنك استخراج 7 أحجار وحديد.");
    saveGame();
  }
}

function checkDayFiveMission() {
  if(day>=5 && !dayFiveMessageShown && !homeUpgraded) {
    dayFiveMessageShown=true;
    showMessage("📜 مهمة اليوم الخامس: اجمع 10 خشبات و10 أحجار، ثم طوّر المخيم إلى بيت!");
    updateHUD();
  }
}

function updateHouseUpgradeButton() {
  if(!window.houseUpgradeButton) return;
  const canShow = started && !finished && day>=5 && !!camp && !homeUpgraded && stats.wood>=10 && stats.stone>=10;
  houseUpgradeButton.style.display = canShow ? "inline-block" : "none";
}

function upgradeCampToHouse() {
  if(!started || finished || day<5 || !camp || homeUpgraded) return;
  if(stats.wood<2 || stats.stone<10) {
    showMessage("🏠 تطوير البيت يحتاج 10 أحجار وخشبتين.");
    return;
  }
  if(stats.wood<10 || stats.stone<10) {
    showMessage("📜 أكمل مهمة اليوم الخامس أولاً: اجمع 10 خشبات و10 أحجار.");
    return;
  }
  stats.wood-=2;
  stats.stone-=10;
  homeUpgraded=true;
  insideCamp=false;
  showMessage("🏠 مبروك! المخيم بقى بيتاً، وفيه سرير ومطبخ وحمام. ادخل واستكشفه!");
  updateHUD();
  saveGame();
}

function checkDayTenMission() {
  if(day>=10 && !dayTenMessageShown) {
    dayTenMessageShown=true;
    showMessage("📜 مهمة اليوم العاشر: اجمع 10 خشبات و4 أحجار!");
    updateHUD();
  }
}

function drawAnimals() {
  animals.forEach(animal => {
    if(!animal.alive) return;
    const x=animal.x-camera;
    if(x < -60 || x > 1020) return;
    ctx.save();ctx.translate(x,0);
    const deer=animal.name==="غزال",boar=animal.name==="خنزير بري",goat=animal.name==="ماعز بري";
    ctx.fillStyle=deer?"#a96e3c":boar?"#624535":goat?"#8a8172":"#e8e1d4";
    ctx.beginPath();ctx.ellipse(0,310,deer?21:boar?22:18,12,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(deer?14:boar?17:13,298,8,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=deer?"#79512f":"#4d4136";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-12,316);ctx.lineTo(-14,333);ctx.moveTo(9,316);ctx.lineTo(11,333);ctx.stroke();
    if(deer){ctx.strokeStyle="#79512f";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(15,291);ctx.lineTo(10,279);ctx.lineTo(6,276);ctx.moveTo(15,291);ctx.lineTo(21,279);ctx.lineTo(25,276);ctx.stroke();}
    else if(goat){ctx.strokeStyle="#eee2c9";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(9,292);ctx.lineTo(5,281);ctx.moveTo(17,292);ctx.lineTo(21,281);ctx.stroke();}
    else if(!boar){ctx.fillStyle="#d5c9b5";ctx.beginPath();ctx.ellipse(-11,293,6,12,-.5,0,Math.PI*2);ctx.ellipse(0,291,6,12,.5,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle="#211b18";ctx.beginPath();ctx.arc((deer?17:boar?20:15),296,1.8,0,Math.PI*2);ctx.fill();ctx.restore();
  });
}

function updateAnimals(dt) {
  animalsHuntCooldown=Math.max(0,animalsHuntCooldown-dt);
  animals.forEach(animal => {
    if(!animal.alive) {
      animal.respawnIn=Math.max(0,animal.respawnIn-dt);
      if(animal.respawnIn===0) {
        animal.alive=true;
        animal.x=animal.minX+Math.random()*(animal.maxX-animal.minX);
        animal.dir=Math.random()<0.5?-1:1;
      }
      return;
    }

    // الحيوان يهرب مسافة قصيرة إذا اقترب اللاعب، وإلا يتجول ذهاباً وإياباً.
    const distance=player.x-animal.x;
    if(mode==="island" && !insideCamp && Math.abs(distance)<115) {
      animal.dir=distance>=0?-1:1;
      animal.x+=animal.dir*animal.speed*2.2*dt;
    } else {
      animal.x+=animal.dir*animal.speed*dt;
      if(animal.x<=animal.minX || animal.x>=animal.maxX) {
        animal.x=Math.max(animal.minX,Math.min(animal.maxX,animal.x));
        animal.dir*=-1;
      }
    }
  });
}

function huntNearbyAnimal() {
  if(!started || finished || !(currentZone==="kingdom" || royalSceneStage==="realm") || mode!=="island" || insideCamp) return false;
  const animal=animals.find(a => a.alive && Math.abs(player.x-a.x)<72);
  if(!animal) return false;
  if(animalsHuntCooldown>0) {
    showMessage("انتظر لحظة قبل التفاعل مع حيوان آخر.");
    return true;
  }

  animal.alive=false;
  animal.respawnIn=75;
  animalsHuntCooldown=0.7;
  const foodAmount=animal.name==="غزال" || animal.name==="خنزير بري" ? 4 : 2;
  stats.food+=foodAmount;
  showMessage(`🍖 حصلت على ${foodAmount} طعام من ${animal.name}! سيعود الحيوان بعد قليل.`);
  updateHUD();
  saveGame();
  updateWorldInteractionButton();
  return true;
}

function collectPondWater() {
  if(!started || finished || mode!=="island" || insideCamp) return;
  if(Math.abs(player.x-POND_X)>105) {
    showMessage("اقترب من بركة المياه أولاً.");
    return;
  }
  if(pondCooldown>0) {
    showMessage("انتظر لحظة قبل ملء الماء مرة أخرى.");
    return;
  }
  stats.water+=2;
  pondCooldown=1.5;
  showMessage("💧 ملأت زجاجاتك من البركة وحصلت على وحدتين من الماء!");
  updateHUD();
  saveGame();
}

function updateWorldInteractionButton() {
  const active=started && !finished && (mode==="island" || mode==="royalRealm") && !insideCamp && !insidePalace;
  const pond=$('pondCollectBtn'), chop=$('chopTreeBtn'), hunt=$('huntAnimalBtn');
  if(pond) pond.style.display=active && currentZone==="home" && Math.abs(player.x-POND_X)<=115 ? "inline-block" : "none";
  if(chop) chop.style.display=active && currentZone==="home" && trees.some(t => !t.chopped && Math.abs(player.x-t.x)<=90) ? "inline-block" : "none";
  if(hunt) hunt.style.display=active && (currentZone==="kingdom" || royalSceneStage==="realm") && animals.some(a => a.alive && Math.abs(player.x-a.x)<=82) ? "inline-block" : "none";
  if(typeof refreshContextActions === "function") refreshContextActions();
}

function collectIslandItems() {
  items.forEach(item => {
    if(item.collected) return;

    if(Math.abs(player.x-item.x)<35) {
      item.collected=true;
      item.respawnIn=respawnDelay(item.type);
      stats[item.type]++;

      showMessage("جمعت "+item.emoji+"!");
      updateHUD();
      saveGame();
    }
  });
}


// --------------------------------
// المناطق الجديدة والتنقل بينها
// --------------------------------
const ZONE_PORTALS = [
  {x:1450, zone:"market", label:"المخيم التجاري", color:"#d6a65d"},
  {x:1740, zone:"kingdom", label:"مملكة الملك", color:"#d8bd69"}
];

function kingdomUnlocked() {
  return royalSceneStage !== "none" || crownedKing;
}

function zoneMessage(text) {
  showMessage(text);
  zoneNoticeTimer = 3;
}

function travelToZone(zone) {
  if(zone === "kingdom") {
    if(!kingdomUnlocked()) {
      zoneMessage("🔒 منطقة الملك لم تُفتح بعد. أكمل مهمة القصة أولاً.");
      return;
    }
    // نستخدم مشهد المملكة الأصلي مع الاحتفاظ بمرحلة القصة كما هي.
    currentZone = "kingdom";
    mode = "island";
    // توحيد منطقة اللاعب مع منطقة الملك: البيت يصبح داخل ساحة المملكة.
    if(!camp) camp = {x:1050,built:true};
    camp.x = 1050;
    camp.built = true;
    homeUpgraded = true;
    insideCamp = false;
    player.x = 80;
    player.y = GROUND-player.h;
    camera = 0;
    zoneMessage("🏰 وصلت إلى مملكة الملك. تقدر تستكشفها وترجع من بوابة المملكة.");
    saveGame();
    return;
  }

  if(zone !== "market") return;
  if(currentZone === "home") zoneReturnX = player.x;
  currentZone = zone;
  mode = "island";
  player.x = 90;
  player.y = GROUND-player.h;
  player.vy = 0;
  camera = 0;
  zoneMessage("🏕️ وصلت إلى المخيم التجاري. اقترب من التاجر للتعامل معه.");
  saveGame();
}

function returnFromZone() {
  if(currentZone === "home") return;
  const previous = currentZone;
  currentZone = "home";
  mode = "island";
  player.x = Math.max(40, Math.min(WORLD-80, zoneReturnX || 120));
  player.y = GROUND-player.h;
  player.vy = 0;
  camera = Math.max(0, Math.min(WORLD-canvas.width, player.x-350));
  zoneMessage("رجعت إلى منطقتك الرئيسية.");
  saveGame();
}

function drawZonePortal(x, label, color) {
  const sx = x-camera;
  if(sx < -100 || sx > canvas.width+100) return;
  ctx.fillStyle="#65452f";
  ctx.fillRect(sx-32,245,64,95);
  ctx.fillStyle=color;
  ctx.fillRect(sx-25,252,50,82);
  ctx.fillStyle="#38271d";
  ctx.fillRect(sx-12,287,24,53);
  ctx.fillStyle="#fff";
  ctx.font="bold 13px Arial";
  ctx.textAlign="center";
  ctx.fillText(label,sx,226);
  ctx.textAlign="start";
  ctx.fillStyle="#fff3b0";
  ctx.font="12px Arial";
  ctx.fillText("اضغط E",sx-23,365);
}

function drawExtraZone() {
  const w=canvas.width;
  const night=getNightAmount();
  const market=currentZone==="market";
  const sky=ctx.createLinearGradient(0,0,0,340);
  sky.addColorStop(0, market ? "#87b9d4" : "#8fc9e4");
  sky.addColorStop(1, market ? "#e8d6a0" : "#d9edb1");
  ctx.fillStyle=sky; ctx.fillRect(0,0,w,420);
  ctx.fillStyle=market ? "#b99766" : "#7cae62";
  ctx.fillRect(0,340,w,80);
  ctx.fillStyle=market ? "#d5b77e" : "#4f914c";
  ctx.fillRect(0,340,w,13);

  if(market) {
    // أكشاك السوق
    for(let i=0;i<4;i++) {
      const x=150+i*205-camera;
      ctx.fillStyle="#805438"; ctx.fillRect(x-55,230,110,110);
      ctx.fillStyle=["#c85c4c","#d7a64f","#6c9c68","#a76eaa"][i];
      ctx.beginPath(); ctx.moveTo(x-70,235); ctx.lineTo(x,175); ctx.lineTo(x+70,235); ctx.closePath(); ctx.fill();
      ctx.fillStyle="#f4e6c7"; ctx.fillRect(x-42,255,84,40);
      ctx.fillStyle="#39291d"; ctx.font="bold 13px Arial"; ctx.textAlign="center";
      ctx.fillText(i===0?"طعام":i===1?"أدوات":i===2?"موارد":"تاجر",x,278);
      ctx.textAlign="start";
    }
    drawGuardSprite(760-camera,"guard");
    ctx.fillStyle="#fff"; ctx.font="bold 18px Arial"; ctx.fillText("المخيم التجاري",24,38);
    ctx.font="14px Arial"; ctx.fillText("اقترب من التاجر واضغط E للشراء",24,62);
  } else {
    // موطن الحيوانات: مساحة عشبية وأشجار ومياه
    ctx.fillStyle="#75a9d2"; ctx.beginPath(); ctx.ellipse(720-camera,330,120,22,0,0,Math.PI*2); ctx.fill();
    for(let i=0;i<5;i++) {
      const x=170+i*175-camera;
      ctx.fillStyle="#68472d"; ctx.fillRect(x-8,270,16,70);
      ctx.fillStyle="#347b45"; ctx.beginPath(); ctx.arc(x,245,38,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#58a65c"; ctx.beginPath(); ctx.arc(x-15,235,22,0,Math.PI*2); ctx.fill();
    }
    animals.forEach((a,i)=>{
      if(!a.alive) return;
      const x=190+i*125-camera;
      ctx.font="30px Arial"; ctx.fillText(a.emoji,x,325);
    });
    ctx.fillStyle="#fff"; ctx.font="bold 18px Arial"; ctx.fillText("منطقة الحيوانات",24,38);
    ctx.font="14px Arial"; ctx.fillText("الحيوانات هنا تعيش في موطنها الخاص",24,62);
  }

  // بوابة العودة
  drawZonePortal(55,"العودة للجزيرة","#8aaf78");
  if(zoneNoticeTimer>0) {
    ctx.fillStyle="rgba(20,30,25,.72)"; ctx.fillRect(250,18,460,42);
    ctx.fillStyle="#fff"; ctx.font="15px Arial"; ctx.textAlign="center";
    ctx.fillText(market?"المخيم التجاري":"موطن الحيوانات",480,45);
    ctx.textAlign="start";
  }
}

function updateExtraZone(dt) {
  player.moving=false;
  if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
  if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
  player.x=Math.max(25,Math.min(850,player.x));
  player.vy+=0.55; player.y+=player.vy;
  if(player.y+player.h>=GROUND) { player.y=GROUND-player.h; player.vy=0; player.jumping=false; }
  if(player.moving) player.anim+=dt*10;
  camera=0;
  zoneNoticeTimer=Math.max(0,zoneNoticeTimer-dt);
  updateTime(dt);
  if(keys["e"] && player.x<145) returnFromZone();
  autosaveTimer+=dt;
  if(autosaveTimer>=10) { autosaveTimer=0; saveGame(); }
}

function updateHomeZonePortals() {
  if(currentZone!=="home" || mode!=="island" || insideCamp) return;
  const near=ZONE_PORTALS.find(p=>Math.abs(player.x-p.x)<65);
  if(near && keys["e"]) {
    keys["e"]=false;
    travelToZone(near.zone);
  }
}

function drawHomeZonePortals() {
  if(currentZone!=="home" || mode!=="island") return;
  ZONE_PORTALS.forEach(p=>{
    if(p.zone==="kingdom" && !kingdomUnlocked()) return;
    drawZonePortal(p.x,p.label,p.color);
  });
  ctx.fillStyle="rgba(20,30,25,.72)";
  ctx.fillRect(12,12,245,32);
  ctx.fillStyle="#fff"; ctx.font="13px Arial";
  ctx.fillText("E عند البوابة: الانتقال إلى منطقة الملك أو المخيم التجاري",22,33);
}


// --------------------------------
// شريط التنقل بين المناطق أعلى الشاشة
// --------------------------------
function createZoneNavigation() {
  const old = document.getElementById("zoneNavigation");
  if(old) old.remove();
}

function refreshZoneNavigation() {
  const nav = document.getElementById("zoneNavigation");
  if(!nav) return;
  const kingButton = nav.querySelector('[data-zone="kingdom"]');
  if(kingButton) {
    const unlocked = kingdomUnlocked();
    kingButton.disabled = !unlocked;
    kingButton.style.opacity = unlocked ? "1" : ".55";
    kingButton.title = unlocked ? "اذهب إلى منطقة الملك" : "أكمل القصة لفتح منطقة الملك";
  }
}


// --------------------------------
// موارد الكهف القديمة (معطلة ولا تظهر في اللعبة)
// --------------------------------

function collectCaveItems() {
  if(caveRoute === "monsters") return;
  caveItems.forEach(item => {
    if(item.collected) return;

    if(Math.abs(player.x-item.x)<38) {
      item.collected=true;
      item.respawnIn=120;
      stats.stone++;

      showMessage(
        item.emoji==="💎"
          ? "وجدت بلورة نادرة!"
          : "جمعت حجراً من الكهف!"
      );

      updateHUD();
      saveGame();
    }
  });
}

function collectTreasureLoot() {
  if(caveRoute !== "treasure") return;
  treasureLoot.forEach(item => {
    if(item.taken || Math.abs(player.x-item.x)>38) return;
    item.taken=true;
    if(item.type === "coins") coins += item.amount;
    if(item.type === "food") stats.food += item.amount;
    if(item.type === "water") stats.water += item.amount;
    if(item.type === "weapon") {
      caveWeapon=true;
      equippedTool="weapon";
      showMessage("⚔️ وجدت سلاح الطاقة وجهزته! اضغط 3 لتجهيزه مرة أخرى عند الحاجة.");
    } else {
      showMessage("🎁 حصلت على غنيمة من الكنز!");
    }
    updateHUD();
    saveGame();
  });
}

function chooseCaveRoute(route) {
  if(mode !== "cave" || finished) return;
  if(route !== "treasure" && route !== "monsters") return;
  caveRoute=route;
  player.x=55;
  player.y=GROUND-player.h;
  player.vy=0;
  camera=0;
  if(route === "monsters" && !caveWeapon) {
    showMessage("⚠️ ممر الوحوش خطر! خذ عصا الطاقة من ممر الكنز أولاً.");
  } else if(route === "treasure") {
    showMessage("💰 دخلت ممر الكنز. اجمع الصناديق وابحث عن سلاح الطاقة!");
  } else {
    showMessage("👾 دخلت ممر الوحوش! استخدم F للدفاع عن نفسك.");
  }
  updateCaveButtons();
  saveGame();
}

function returnToCaveHub() {
  if(mode !== "cave" || caveRoute === "hub") return;
  if(player.x > 100) {
    showMessage("ارجع إلى بداية الممر للوصول إلى المفترق.");
    return;
  }
  caveRoute="hub";
  player.x=440;
  camera=0;
  showMessage("وصلت إلى المفترق. اختر الطريق التالي.");
  updateCaveButtons();
  saveGame();
}

function updateCaveButtons() {
  if(!$('caveRouteControls')) return;
  $('caveRouteControls').style.display = mode === "cave" ? "flex" : "none";
  $('chooseTreasure').style.display = mode === "cave" && caveRoute === "hub" ? "inline-block" : "none";
  $('chooseMonsters').style.display = mode === "cave" && caveRoute === "hub" ? "inline-block" : "none";
  $('returnCaveHub').style.display = mode === "cave" && caveRoute !== "hub" ? "inline-block" : "none";
  $('attackMonsterBtn').style.display = mode === "cave" && caveRoute === "monsters" ? "inline-block" : "none";
}

function attackMonster() {
  if(mode !== "cave" || caveRoute !== "monsters" || finished) return;
  if(!((equippedTool==="weapon" && caveWeapon) || (equippedTool==="axe" && stats.axe>0))) {
    showMessage("جهّز الفأس بالزر 1 أو سلاح الطاقة بالزر 3 أولاً.");
    return;
  }
  if(combatCooldown > 0) return;
  const target = caveMonsters.find(m => m.alive && Math.abs(m.x-player.x) < 105);
  if(!target) {
    showMessage("اقترب من أحد الوحوش أولاً.");
    return;
  }
  target.hp -= (equippedTool==="axe" ? 25 : 35);
  combatCooldown = 0.55;
  if(target.hp <= 0) {
    target.hp=0;
    target.alive=false;
    coins += 15;
    showMessage("✨ هزمت وحشاً! حصلت على 15 عملة.");
  } else {
    showMessage("⚡ أصبت الوحش بسلاح الطاقة!");
  }
  updateHUD();
  saveGame();
}

function updateMonsters(dt) {
  if(mode !== "cave" || caveRoute !== "monsters") return;
  combatCooldown=Math.max(0,combatCooldown-dt);
  caveMonsters.forEach(monster => {
    if(!monster.alive) return;
    const distance=player.x-monster.x;
    if(Math.abs(distance)>55) {
      monster.x += Math.sign(distance)*Math.min(42*dt,Math.abs(distance)-45);
    } else {
      monster.attackTimer += dt;
      if(monster.attackTimer >= 1.25) {
        monster.attackTimer=0;
        stats.health=Math.max(0,stats.health-5);
        updateHUD();
        showMessage("👾 الوحش اقترب! ابتعد أو استخدم F بسلاح الطاقة.");
        // لا نوقف اللعب ولا نعرض شاشة إعادة المحاولة عند نفاد الصحة.
      }
    }
  });
}

// --------------------------------
// وظائف الكهف القديمة غير مستخدمة
// --------------------------------

function enterCave() {
  // تم حذف الكهف من اللعبة نهائياً.
  mode = "island";
  showMessage("استكشف الجزيرة بحرية!");
}

function exitCave() {
  mode = "island";
  currentZone = "home";
  updateHUD();
}

function toggleCave() {
  showMessage("تم حذف الكهف من اللعبة.");
}

// --------------------------------
// المخيم والنوم
// --------------------------------

function buildCamp() {
  if(!started || finished || mode!=="island") return;

  if(camp) {
    showMessage("لديك مخيم بالفعل!");
    return;
  }

  if(stats.wood<3) {
    showMessage("تحتاج إلى 3 أخشاب!");
    return;
  }

  stats.wood-=3;

  camp={
    x:player.x,
    built:true
  };

  showMessage("🏕️ بنيت مخيمك!");
  updateHUD();
  saveGame();
}

function sleep() {
  if(!camp || mode!=="island") {
    showMessage("تحتاج إلى بيت أو مخيم على الجزيرة!");
    return;
  }

  // زر النوم لا يقدّم الساعة ولا يغيّر رقم اليوم؛ إنه يبقي اللاعب داخل البيت فقط.
  if(insideCamp) {
    showMessage("🛏️ أنت داخل البيت بالفعل. الوقت يستمر بشكل طبيعي، والنوم لا يقدّم الأيام.");
    saveGame();
    return;
  }

  if(Math.abs(player.x-camp.x)>110) {
    showMessage("اقترب من مدخل البيت أولاً.");
    return;
  }

  insideCamp = true;
  player.x = 660;
  player.y = GROUND-player.h;
  player.vy = 0;
  showMessage("🏠 دخلت البيت. الساعة تواصل سيرها بشكل طبيعي، ولن يتغير اليوم بسبب النوم.");
  if(day>=18 && !serumObtained && !kingCured) collectSerum();
  refreshContextActions();
  saveGame();
}

function exitCamp() {
  if(!insideCamp || !camp) return;
  insideCamp = false;
  player.x = camp.x + 125;
  player.y = GROUND-player.h;
  player.vy = 0;
  camera = Math.max(0, Math.min((currentZone === "kingdom" ? 1800 : WORLD) - canvas.width, player.x - 350));
  showMessage("🚪 خرجت من البيت. الوقت استمر بشكل طبيعي أثناء وجودك بالداخل.");
  refreshContextActions();
  updateHUD();
  saveGame();
}

// --------------------------------
// الأكل والشرب
// --------------------------------

function eat() {
  if(stats.food<=0) {
    showMessage("ليس لديك طعام!");
    return;
  }

  if(stats.hunger>=100) {
    showMessage("أنت لست جائعاً!");
    return;
  }

  stats.food--;
  stats.hunger=Math.min(100,stats.hunger+35);

  showMessage("🍓 تناولت الطعام.");
  updateHUD();
  saveGame();
}

function drink() {
  if(stats.water<=0) {
    showMessage("ليس لديك ماء!");
    return;
  }

  if(stats.thirst>=100) {
    showMessage("أنت لست عطشاناً!");
    return;
  }

  stats.water--;
  stats.thirst=Math.min(100,stats.thirst+40);

  showMessage("💧 شربت الماء.");
  updateHUD();
  saveGame();
}

// --------------------------------
// التصنيع
// --------------------------------

function craftAxe() {
  if(!started || finished) return;

  if(stats.axe>0) {
    showMessage("لديك فأس بالفعل!");
    return;
  }

  if(stats.wood<3 || stats.stone<2) {
    showMessage("تحتاج 3 خشب و2 حجر لصناعة الفأس!");
    return;
  }

  stats.wood-=3;
  stats.stone-=2;
  stats.axe++;
  equippedTool = "axe";

  showMessage("🪓 صنعت فأساً خشبياً وجهزته في يدك!");
  updateHUD();
  saveGame();
}

function craftPickaxe() {
  if(!started || finished) return;

  if(stats.pickaxe>0) {
    showMessage("لديك معول بالفعل!");
    return;
  }

  if(stats.wood<2 || stats.stone<3) {
    showMessage("تحتاج 2 خشب و3 حجر لصناعة المعول!");
    return;
  }

  stats.wood-=2;
  stats.stone-=3;
  stats.pickaxe++;
  equippedTool = "pickaxe";

  showMessage("⛏️ صنعت معولاً حجرياً وجهزته في يدك!");
  updateHUD();
  saveGame();
}


function restartMissionAfterZeroHealth(){
  if(stats.health>0) return;
  stats.health=100; stats.hunger=Math.max(60,stats.hunger); stats.thirst=Math.max(60,stats.thirst);
  player.vy=0; player.jumping=false; player.x=80; camera=0;
  if(finalStage==="snowBattle") {
    snowMonsters.forEach(m=>{m.hp=m.maxHp||110;m.alive=true;m.attackTimer=0;});
    player.x=100;
  } else if(["palaceBattle","fireRealm","fireBoss"].includes(royalSceneStage)) {
    royalBattleMonsters.forEach(m=>{m.hp=m.maxHp||100;m.alive=true;});
    fireMonsters.forEach(m=>{m.hp=m.maxHp||100;m.alive=true;});
    fireBossHp=300; royalBossActive=false; player.x=100;
  } else if(finalStage==="cityBattle") {
    finalEnemies.forEach(m=>{m.hp=m.maxHp||100;m.alive=true;}); player.x=100;
  } else if(finalStage==="iceCave") {
    finalFood=0; finalWater=0; finalFoodPicked=[false,false,false,false]; finalWaterPicked=[false,false]; player.x=60;
  }
  showMessage("❤️ وصلت صحتك للصفر، فبدأت المهمة الحالية من أولها. حاول مرة أخرى!");
  updateHUD(); saveGame();
}

// --------------------------------
// تحديث اللاعب والعالم
// --------------------------------

function jump() {
  if(started && !finished && !player.jumping) {
    player.vy=-11;
    player.jumping=true;
  }
}

function update(dt) {
  if(!started || finished) return;
  if(stats.health<=0) {
    if(finalStage==="betrayal") { finishDreamEnding(); return; }
    restartMissionAfterZeroHealth();
  }
  if(["snowBattle","iceCave","returnKing","cityBattle","daySkip","betrayal"].includes(finalStage)){
    updateFinalStages(dt);
    return;
  }
  player.moving=false;

  if(currentZone==="market") {
    updateExtraZone(dt);
    return;
  }

  if(insidePalace) {
    player.moving=false;
    if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
    if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
    player.x=Math.max(100,Math.min(canvas.width-100,player.x));
    if(player.moving) player.anim+=dt*10;
    player.y=GROUND-player.h;
    updateTime(dt); refreshContextActions();
    return;
  }

  if(currentZone==="kingdom") {
    if(insideCamp) {
      player.moving=false;
      if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
      if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
      player.x=Math.max(105,Math.min(canvas.width-115,player.x));
      if(player.moving) player.anim+=dt*10;
      player.y=GROUND-player.h;
      updateTime(dt);
      return;
    }
    updateAnimals(dt);
    player.moving=false;
    if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
    if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
    player.x=Math.max(0,Math.min(1800,player.x));
    camera=Math.max(0,Math.min(1800-canvas.width,player.x-350));
    player.y=GROUND-player.h;
    if(player.moving) player.anim+=dt*10;
    if(player.x<140 && keys["e"]) {
      currentZone="home"; player.x=1740; camera=Math.max(0,Math.min(WORLD-canvas.width,player.x-350));
      zoneMessage("رجعت من مملكة الملك إلى الجزيرة الرئيسية."); saveGame();
    }
    updateTime(dt);
    if(royalSceneStage==="realm" && day>=15 && finalStage==="none" && !snowAttackStarted) startSnowInvasion();
    autosaveTimer+=dt;
    if(autosaveTimer>=10) { autosaveTimer=0; saveGame(); }
    return;
  }

  if(royalSceneStage==="realm") {
    updateAnimals(dt);
    if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
    if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
    player.x=Math.max(0,Math.min(1800,player.x));
    camera=Math.max(0,Math.min(1800-canvas.width,player.x-350));
    if(player.moving) player.anim+=dt*10;
    player.y=GROUND-player.h;
    updateTime(dt);
    if(royalSceneStage==="realm" && day>=15 && finalStage==="none" && !snowAttackStarted) startSnowInvasion();
    if(royalSceneStage==="realm" && day>=12 && !palaceAttackDone) startPalaceAttack();
    autosaveTimer+=dt;
    if(autosaveTimer>=10) { autosaveTimer=0; saveGame(); }
    return;
  }

  if(["palaceBattle","fireRealm","fireBoss"].includes(royalSceneStage)) {
    player.moving=false;
    if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
    if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
    player.x=Math.max(0,Math.min(1700,player.x));
    camera=Math.max(0,Math.min(1800-canvas.width,player.x-350));
    player.y=GROUND-player.h;
    if(player.moving) player.anim+=dt*10;
    nightCombatCooldown=Math.max(0,nightCombatCooldown-dt);
    updateTime(dt);
    updateRoyalBattle(dt);
    return;
  }

  updateRespawns(items,dt);
  updateRespawns(caveItems,dt);
  updateTrees(dt);
  updateOreMountain();
  miningCooldown=Math.max(0,miningCooldown-dt);
  updateNightMonsters(dt);
  pondCooldown=Math.max(0,pondCooldown-dt);
  updateMonsters(dt);

  if(insideCamp) {
    player.moving=false;
    if(keys["ArrowRight"] || keys["d"]) { player.x+=player.speed; player.facing=1; player.moving=true; }
    if(keys["ArrowLeft"] || keys["a"]) { player.x-=player.speed; player.facing=-1; player.moving=true; }
    player.x=Math.max(105,Math.min(canvas.width-115,player.x));
    if(player.moving) player.anim+=dt*10;
    player.vy+=0.55;
    player.y+=player.vy;
    if(player.y+player.h>=GROUND) { player.y=GROUND-player.h; player.vy=0; player.jumping=false; }
    updateTime(dt);
    updateHUD();
    return;
  }

  if(keys["ArrowRight"] || keys["d"]) {
    player.x+=player.speed;
    player.facing=1;
    player.moving=true;
  }

  if(keys["ArrowLeft"] || keys["a"]) {
    player.x-=player.speed;
    player.facing=-1;
    player.moving=true;
  }

  const maxX=WORLD-35;

  player.x=Math.max(0,Math.min(maxX,player.x));

  if(player.moving) {
    player.anim+=dt*10;
  }

  player.vy+=0.55;
  player.y+=player.vy;

  if(player.y+player.h>=GROUND) {
    player.y=GROUND-player.h;
    player.vy=0;
    player.jumping=false;
  }

  if(mode==="island") {
    camera=Math.max(0,Math.min(
      WORLD-canvas.width,
      player.x-350
    ));

    collectIslandItems();
  } else {
    camera=Math.max(0,Math.min(
      900-canvas.width,
      player.x-350
    ));

    collectCaveItems();
    collectTreasureLoot();
    if(caveRoute !== "hub" && player.x <= 35) {
      // البوابة قريبة من بداية الممر، ويعود اللاعب للمفترق بزر الواجهة.
    }
  }

  updateTime(dt);
  updateHomeZonePortals();
  updateWorldInteractionButton();
  refreshContextActions();

  // استهلاك الطعام والماء
  survivalTimer+=dt;

  if(survivalTimer>=25) {
    survivalTimer=0;

    stats.hunger=Math.max(0,stats.hunger-1);
    stats.thirst=Math.max(0,stats.thirst-2);

    if(stats.hunger===0 || stats.thirst===0) {
      stats.health=Math.max(0,stats.health-5);
    }

    updateHUD();
  }
  if(stats.health<=0) restartMissionAfterZeroHealth();

  // عند نفاد الصحة تبدأ المهمة الحالية من جديد بدلاً من إنهاء اللعبة.

  // محطة الإشارة لم تعد تنهي اللعبة؛ سنضيف شروط النهاية لاحقاً.

  // الحفظ التلقائي
  autosaveTimer+=dt;

  if(autosaveTimer>=10) {
    autosaveTimer=0;
    saveGame();
  }
}

// زر تطوير المخيم يظهر بعد إكمال مهمة اليوم الخامس.
const houseUpgradeButton=document.createElement("button");
houseUpgradeButton.id="houseUpgradeBtn";
houseUpgradeButton.textContent="🏠 تطوير المخيم إلى بيت (10 أحجار + خشبتين)";
houseUpgradeButton.style.display="none";
houseUpgradeButton.style.margin="6px";
houseUpgradeButton.style.padding="9px 12px";
houseUpgradeButton.style.borderRadius="8px";
houseUpgradeButton.style.border="1px solid #8b6848";
houseUpgradeButton.style.background="#d9b47b";
houseUpgradeButton.style.color="#24180f";
houseUpgradeButton.style.fontWeight="bold";
const houseButtonAnchor=$("build");
if(houseButtonAnchor && houseButtonAnchor.parentElement) houseButtonAnchor.parentElement.appendChild(houseUpgradeButton);
houseUpgradeButton.onclick=upgradeCampToHouse;
window.houseUpgradeButton=houseUpgradeButton;

// --------------------------------
// التحكم بلوحة المفاتيح
// --------------------------------

document.addEventListener("keydown",e => {
  const key=e.key.length===1 ? e.key.toLowerCase() : e.key;
  keys[key]=true;

  if(["ArrowLeft","ArrowRight"," "].includes(e.key)) {
    e.preventDefault();
  }

  if(e.repeat) return;

  if(e.key===" " || key==="w") jump();
  if(e.key.toLowerCase()==="b") buildCamp();
  if(e.key.toLowerCase()==="e") {
    if(insideCamp && day>=18 && !serumObtained) {
      collectSerum();
    } else if(insidePalace) {
      showMessage("👑 تحدثت مع الملك. تابع مهام المملكة من ساحة القصر.");
    } else if(currentZone==="kingdom" && serumObtained && !kingCured && Math.abs(player.x-515)<=125) {
      showMessage("🛡️ الحارس سيأتي إلى بيتك في اليوم 19 ليأخذ الماسك.");
    } else if(mode==="island" && currentZone==="home") {
      {
        const portal=ZONE_PORTALS.find(p=>Math.abs(player.x-p.x)<75);
        if(portal) travelToZone(portal.zone);
        else if(camp&&Math.abs(player.x-camp.x)<125) sleep();
      }
    } else if(currentZone==="kingdom" && camp && Math.abs(player.x-camp.x)<140) {
      sleep();
    } else if(currentZone==="kingdom" && Math.abs(player.x-610)<145) {
      insidePalace=true;player.x=480;player.y=GROUND-player.h;showMessage("🏰 دخلت قاعة عرش المملكة.");saveGame();
    } else if(currentZone==="market" && player.x<145) returnFromZone();
  }
  if(e.key.toLowerCase()==="f") {
    if(finalStage==="betrayal") { attackBetrayalEnemy(); return; }
    if(currentZone==="market" && player.x>690 && player.x<825){if(coins>=5 && stats.food<20){coins-=5;stats.food+=2;showMessage("اشتريت وحدتين طعام مقابل 5 عملات.");updateHUD();saveGame();}else showMessage(coins<5?"تحتاج إلى 5 عملات لشراء الطعام.":"حقيبتك مليئة بالطعام.");return;}
    if(finalStage==="iceCave" && Math.abs(player.x-820)<65){meetWitch();return;}
    if(["palaceBattle","fireRealm","fireBoss"].includes(royalSceneStage) || finalStage==="snowBattle" || finalStage==="cityBattle") attackRoyalEnemy();
    else if(!attackNightMonster() && !mineOreMountain() && !huntNearbyAnimal()) chopNearbyTree();
  }
  if(e.key.toLowerCase()==="g") {
    if(finalStage==="iceCave"){
      const points=[245,490];const wi=points.findIndex((x,i)=>!finalWaterPicked[i]&&Math.abs(player.x-x)<55);
      if(wi!==-1 && finalWater<2){finalWaterPicked[wi]=true;finalWater++;showMessage(`💧 جمعت ماء ${finalWater}/2`);if(finalFood>=4&&finalWater>=2)showMessage("🧙‍♀️ اذهب إلى الساحرة في نهاية الكهف.");saveGame();}
    } else collectPondWater();
  }
  if(e.key==="1") {
    if(stats.axe > 0) {
      equippedTool = "axe";
      showMessage("🪓 جهزت الفأس!");
      saveGame();
    } else {
      showMessage("اصنع الفأس أولاً!");
    }
  }

  if(e.key==="2") {
    if(stats.pickaxe > 0) {
      equippedTool = "pickaxe";
      showMessage("⛏️ جهزت المعول!");
      saveGame();
    } else {
      showMessage("اصنع المعول أولاً!");
    }
  }

  if(e.key==="3") {
    if(caveWeapon) {
      equippedTool = "weapon";
      showMessage("⚔️ جهزت سلاح الطاقة! اضغط F لمهاجمة الوحوش.");
      saveGame();
    } else {
      showMessage("ابحث عن سلاح الطاقة في صندوق ممر الكنز أولاً!");
    }
  }

  if(e.key==="0") {
    equippedTool = "none";
    showMessage("أزلت الأداة من يدك.");
    saveGame();
  }
});

window.addEventListener("blur",()=>{keys={};});
document.addEventListener("keyup",e => {
  const key=e.key.length===1 ? e.key.toLowerCase() : e.key;
  keys[key]=false;
});

// --------------------------------
// أزرار الشاشة
// --------------------------------

function holdButton(id,key) {
  const btn=$(id);

  btn.style.touchAction="none";
  btn.addEventListener("pointerdown",e => {
    e.preventDefault();
    keys[key]=true;
  });

  ["pointerup","pointerleave","pointercancel"].forEach(event => {
    btn.addEventListener(event,() => {
      keys[key]=false;
    });
  });
}

holdButton("left","ArrowLeft");
holdButton("right","ArrowRight");


// إعداد شاشة الموبايل وملء الشاشة بزر واضح داخل اللعبة.
(function setupResponsiveFullscreen(){
  let viewport=document.querySelector('meta[name="viewport"]');
  if(!viewport){viewport=document.createElement("meta");viewport.name="viewport";document.head.appendChild(viewport);}
  viewport.content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover";
  const host=canvas.parentElement || document.body;
  if(host!==document.body && getComputedStyle(host).position==="static") host.style.position="relative";
  const style=document.createElement("style");
  style.textContent=`
    html,body{margin:0;min-height:100%;overscroll-behavior:none}
    body.game-fullscreen{overflow:hidden!important;background:#000!important;padding:0!important}
    body.game-fullscreen .game-container{width:100vw!important;max-width:none!important;margin:0!important;padding:0!important}
    body.game-fullscreen .game-container > :not(.game-screen){display:none!important}
    body.game-fullscreen .game-screen{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;overflow:hidden!important;z-index:1399!important}
    body.game-fullscreen #game{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;object-fit:fill!important;z-index:1400!important}
    body.game-fullscreen #mobileGameControls{position:fixed!important;inset:0!important;z-index:1501!important}
    body.game-fullscreen #inGameActions{position:fixed!important;z-index:1502!important}
    body.game-fullscreen #fullRestartButton{position:fixed!important;z-index:1503!important}
    #gameFullscreenButton{position:absolute;top:8px;right:8px;z-index:1600;padding:6px 9px;border:1px solid #fff9;border-radius:9px;background:#102b3ddd;color:#fff;font:bold 12px Arial;touch-action:manipulation}
    body.game-fullscreen #gameFullscreenButton{position:fixed;top:max(7px,env(safe-area-inset-top));right:max(7px,env(safe-area-inset-right))}
    @media(max-width:700px){#gameFullscreenButton{font-size:11px;padding:5px 7px}}
  `;
  document.head.appendChild(style);
  const button=document.createElement("button");
  button.id="gameFullscreenButton";button.type="button";button.textContent="⛶ ملء الشاشة";
  host.appendChild(button);
  const update=()=>{const active=!!document.fullscreenElement || document.body.classList.contains("game-fullscreen");button.textContent=active?"⤢ خروج من ملء الشاشة":"⛶ ملء الشاشة";};
  button.addEventListener("click",async()=>{
    if(document.fullscreenElement){try{await document.exitFullscreen();}catch(e){} document.body.classList.remove("game-fullscreen");}
    else if(document.body.classList.contains("game-fullscreen")){document.body.classList.remove("game-fullscreen");}
    else {
      document.body.classList.add("game-fullscreen");
      try{if(host.requestFullscreen) await host.requestFullscreen();}catch(e){}
    }
    update();
  });
  document.addEventListener("fullscreenchange",update);
})();

// تحكم موحّد للموبايل: عصا اتجاهات وأزرار للقفز والتفاعل والقتال وجمع الموارد.
(function createMobileControls(){
  const host = canvas.parentElement || document.body;
  if(host !== document.body && getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }
  const style = document.createElement("style");
  style.id = "mobileGameControlsStyle";
  style.textContent = `
    #mobileGameControls{display:none;position:absolute;inset:0;z-index:1500;pointer-events:none;direction:ltr;user-select:none;-webkit-user-select:none}
    #mobileGameControls .mobile-pad{position:absolute;bottom:10px;display:flex;gap:6px;align-items:flex-end;pointer-events:auto}
    #mobileGameControls .mobile-left{left:9px}
    #mobileGameControls .mobile-right{right:9px;flex-wrap:wrap;justify-content:flex-end;max-width:43%}
    #mobileGameControls button{width:38px;height:38px;border:2px solid rgba(255,255,255,.82);border-radius:11px;background:rgba(17,39,55,.78);color:#fff;font:bold 16px Arial;box-shadow:0 3px 8px #0008;touch-action:none}
    #mobileGameControls button.action{width:43px;height:31px;font-size:10px;border-radius:9px}
    #mobileGameControls button:active{background:rgba(45,125,105,.95);transform:scale(.96)}
    @media (pointer:coarse),(max-width:700px){#mobileGameControls{display:block}#inGameActions{bottom:82px!important;max-height:34%;overflow:auto}#fullRestartButton{font-size:11px!important;padding:6px 8px!important}}
    @media (max-width:420px){#mobileGameControls .mobile-pad{gap:4px;bottom:7px}#mobileGameControls .mobile-left{left:7px}#mobileGameControls .mobile-right{right:7px}#mobileGameControls button{width:35px;height:35px;border-radius:10px;font-size:15px}#mobileGameControls button.action{width:40px;height:29px;font-size:9px}}
  `;
  document.head.appendChild(style);

  const wrap=document.createElement("div");
  wrap.id="mobileGameControls";
  wrap.innerHTML=`
    <div class="mobile-pad mobile-left">
      <button type="button" data-hold="ArrowLeft" aria-label="يسار">◀</button>
      <button type="button" data-hold="ArrowRight" aria-label="يمين">▶</button>
    </div>
    <div class="mobile-pad mobile-right">
      <button type="button" data-tap=" " aria-label="قفز">⬆</button>
      <button type="button" class="action" data-tap="e">تفاعل E</button>
      <button type="button" class="action" data-tap="f">هجوم F</button>
      <button type="button" class="action" data-tap="g">جمع G</button>
      <button type="button" class="action" data-tap="b">بناء B</button>
    </div>`;
  host.appendChild(wrap);

  const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  if(!isTouch) wrap.style.display="none";

  const release = key => { keys[key]=false; };
  wrap.querySelectorAll("[data-hold]").forEach(button=>{
    const key=button.dataset.hold;
    button.addEventListener("pointerdown",event=>{
      event.preventDefault();
      button.setPointerCapture?.(event.pointerId);
      keys[key]=true;
    });
    ["pointerup","pointercancel","lostpointercapture","pointerleave"].forEach(name=>{
      button.addEventListener(name,()=>release(key));
    });
  });
  wrap.querySelectorAll("[data-tap]").forEach(button=>{
    const key=button.dataset.tap;
    button.addEventListener("pointerdown",event=>{
      event.preventDefault();
      if(key===" ") jump();
      else document.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true}));
    });
  });
  wrap.querySelectorAll("[data-tap]").forEach(button=>{
    const key=button.dataset.tap;
    if(key===" ") return;
    button.addEventListener("pointerup",()=>document.dispatchEvent(new KeyboardEvent("keyup",{key,bubbles:true})));
    button.addEventListener("pointercancel",()=>document.dispatchEvent(new KeyboardEvent("keyup",{key,bubbles:true})));
  });
  window.addEventListener("blur",()=>{keys.ArrowLeft=false;keys.ArrowRight=false;});
})();
$("jump").onclick=jump;
$("build").onclick=buildCamp;
$("sleep").onclick=sleep;
$("eat").onclick=eat;
$("drink").onclick=drink;
if($("enterCave")) $("enterCave").style.display="none";
if($("exitCave")) $("exitCave").style.display="none";
$("save").onclick=saveGame;

// أزرار اختيار الطريق والرجوع للمفترق، تُضاف تلقائياً دون تعديل HTML.
const caveRouteControls=document.createElement("div");
caveRouteControls.id="caveRouteControls";
caveRouteControls.className="buttons";
caveRouteControls.style.display="none";
caveRouteControls.style.flexWrap="wrap";
caveRouteControls.style.gap="8px";
caveRouteControls.style.marginTop="10px";
const chooseTreasure=document.createElement("button");
chooseTreasure.id="chooseTreasure";
chooseTreasure.textContent="💰 دخول طريق الكنز";
chooseTreasure.onclick=()=>chooseCaveRoute("treasure");
const chooseMonsters=document.createElement("button");
chooseMonsters.id="chooseMonsters";
chooseMonsters.textContent="👾 دخول طريق الوحوش";
chooseMonsters.onclick=()=>chooseCaveRoute("monsters");
const returnCaveHub=document.createElement("button");
returnCaveHub.id="returnCaveHub";
returnCaveHub.textContent="↩️ العودة إلى المفترق";
returnCaveHub.onclick=returnToCaveHub;
const attackMonsterBtn=document.createElement("button");
attackMonsterBtn.id="attackMonsterBtn";
attackMonsterBtn.textContent="⚡ استخدام سلاح الطاقة (F)";
attackMonsterBtn.onclick=attackMonster;
caveRouteControls.append(chooseTreasure,chooseMonsters,returnCaveHub,attackMonsterBtn);
$("caveStatus").parentElement.appendChild(caveRouteControls);

const chopTreeBtn=document.createElement("button");
chopTreeBtn.id="chopTreeBtn";
chopTreeBtn.textContent="🪓 تكسير الشجرة (F)";
chopTreeBtn.style.display="none";
chopTreeBtn.style.marginTop="8px";
chopTreeBtn.onclick=chopNearbyTree;
$("caveStatus").parentElement.appendChild(chopTreeBtn);

const huntAnimalBtn=document.createElement("button");
huntAnimalBtn.id="huntAnimalBtn";
huntAnimalBtn.textContent="🍖 اصطياد الحيوان (F)";
huntAnimalBtn.style.display="none";
huntAnimalBtn.style.marginTop="8px";
huntAnimalBtn.onclick=huntNearbyAnimal;
$("caveStatus").parentElement.appendChild(huntAnimalBtn);

const pondCollectBtn=document.createElement("button");
pondCollectBtn.id="pondCollectBtn";
pondCollectBtn.textContent="💧 جمع المياه من البركة (G)";
pondCollectBtn.style.display="none";
pondCollectBtn.style.marginTop="8px";
pondCollectBtn.onclick=collectPondWater;
$("caveStatus").parentElement.appendChild(pondCollectBtn);

// أزرار تفاعلية تظهر داخل شاشة اللعبة عند الاقتراب من المكان المناسب.
const inGameActions=document.createElement("div");
inGameActions.id="inGameActions";
inGameActions.dir="rtl";
inGameActions.style.cssText="position:absolute;z-index:1100;left:8px;right:8px;bottom:8px;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;pointer-events:none;";
const gameScreen=canvas.parentElement;
if(gameScreen){
  if(getComputedStyle(gameScreen).position==="static") gameScreen.style.position="relative";
  gameScreen.appendChild(inGameActions);
}
function addContextButton(id,label,action){
  const b=document.createElement("button"); b.id=id; b.type="button"; b.textContent=label;
  b.style.cssText="pointer-events:auto;padding:8px 11px;border:1px solid #f3d994;border-radius:9px;background:rgba(28,73,61,.96);color:#fff;font-weight:bold;font-size:13px;box-shadow:0 2px 8px #0008;";
  b.onclick=action; inGameActions.appendChild(b); return b;
}
const contextButtons={
  enterCamp:addContextButton("worldEnterCamp","🏠 دخول البيت",()=>sleep()),
  exitCamp:addContextButton("worldExitCamp","🚪 الخروج من البيت",exitCamp),
  enterMarket:addContextButton("worldEnterMarket","🏕️ دخول المخيم التجاري",()=>travelToZone("market")),
  enterKingdom:addContextButton("worldEnterKingdom","👑 الذهاب لمملكة الملك",()=>travelToZone("kingdom")),
  enterPalace:addContextButton("worldEnterPalace","🏰 دخول القصر",()=>{if(currentZone!=="kingdom")return;if(Math.abs(player.x-610)>145){showMessage("اقترب من باب القصر أولاً.");return;}insidePalace=true;player.x=480;player.y=GROUND-player.h;showMessage("🏰 دخلت قاعة عرش المملكة.");saveGame();}),
  exitPalace:addContextButton("worldExitPalace","🚪 الخروج من القصر",()=>{insidePalace=false;player.x=610;player.y=GROUND-player.h;showMessage("خرجت إلى ساحة المملكة.");saveGame();}),
  returnZone:addContextButton("worldReturnZone","↩️ العودة للجزيرة",returnFromZone),
  buyFood:addContextButton("worldBuyFood","🛒 شراء طعام (5 عملات)",()=>{if(coins>=5&&stats.food<20){coins-=5;stats.food+=2;showMessage("اشتريت وحدتين طعام مقابل 5 عملات.");updateHUD();saveGame();}else showMessage(coins<5?"تحتاج إلى 5 عملات.":"حقيبتك مليئة بالطعام.");}),
  sleep:addContextButton("worldSleep","🛏️ راحة داخل البيت",sleep),
  attackBetrayal:addContextButton("worldBetrayalAttack","⚔️ هاجم (F)",attackBetrayalEnemy)
};
function setContextButton(name,show){const b=contextButtons[name];if(b)b.style.display=show?"inline-block":"none";}
function refreshContextActions(){
  if(!inGameActions) return;
  const active=started&&!finished;
  Object.keys(contextButtons).forEach(k=>setContextButton(k,false));
  if(!active) return;
  if(finalStage==="betrayal") { setContextButton("attackBetrayal",betrayalCombatStarted); return; }
  if(finalStage==="daySkip") return;
  if(insidePalace){setContextButton("exitPalace",true);return;}
  if(insideCamp){setContextButton("sleep",true);setContextButton("exitCamp",true);return;}
  if(currentZone==="kingdom"){
    setContextButton("returnZone",player.x<145);
    setContextButton("enterPalace",Math.abs(player.x-610)<=145);
    setContextButton("enterCamp",!!camp&&Math.abs(player.x-camp.x)<=135);
    return;
  }
  if(currentZone==="market"){
    setContextButton("returnZone",player.x<145);
    setContextButton("buyFood",player.x>690&&player.x<825);
    return;
  }
  if($("exitCave")) $("exitCave").style.display="none";
  if($("enterCave")) $("enterCave").style.display="none";
  if(currentZone!=="home") return;
  setContextButton("enterCamp",!!camp&&Math.abs(player.x-camp.x)<=125);
  setContextButton("enterMarket",Math.abs(player.x-1450)<=75);
  setContextButton("enterKingdom",kingdomUnlocked()&&Math.abs(player.x-1740)<=75);
}

// انقل أزرار الكهف والموارد القديمة إلى مساحة اللعبة نفسها بدلاً من وضعها أسفل الصفحة.
[caveRouteControls,chopTreeBtn,huntAnimalBtn,pondCollectBtn,$("enterCave"),$("exitCave")].forEach(el=>{if(el)inGameActions.appendChild(el);});
[caveRouteControls,chopTreeBtn,huntAnimalBtn,pondCollectBtn,$("enterCave"),$("exitCave")].forEach(el=>{if(el)el.style.pointerEvents="auto";});
$("enterCave").style.display="none";
$("exitCave").style.display="none";
if(caveRouteControls) caveRouteControls.style.display="none";
if($("caveStatus") && $("caveStatus").parentElement) $("caveStatus").parentElement.style.display="none";

$("craftAxe").onclick=craftAxe;
$("craftPickaxe").onclick=craftPickaxe;

// --------------------------------
// بداية اللعبة
// --------------------------------

$("start").onclick=() => {
  $("intro").classList.add("hidden");
  started=true;
  equippedTool="weapon";
  caveWeapon=true;

  showMessage(hasSave ? "مرحباً بعودتك إلى الجزيرة المنسية!" : "أهلاً بك في الجزيرة المنسية!");
  checkDayFiveMission();
  saveGame();
};

// --------------------------------
// الرسم والتشغيل
// --------------------------------

function draw() {
  refreshZoneNavigation();
  refreshContextActions();
  ctx.clearRect(0,0,canvas.width,canvas.height);

  if(insidePalace) {
    drawPalaceInterior();
    return;
  }

  if(insideCamp) {
    drawCampInterior();
    return;
  }

  if(["snowBattle","iceCave","returnKing","cityBattle","daySkip","betrayal"].includes(finalStage)){
    drawFinalScene();
    if(finalStage==="snowBattle"||finalStage==="iceCave"||finalStage==="returnKing"||finalStage==="cityBattle"||(finalStage==="betrayal"&&betrayalCombatStarted))drawPlayer();
    return;
  }

  if(currentZone==="kingdom") {
    drawRoyalRealm();
    drawZonePortal(80,"العودة للجزيرة","#8aaf78");
    drawPlayer();
    return;
  }
  if(["palaceBattle","fireRealm","fireBoss"].includes(royalSceneStage)) {
    drawRoyalBattleScene();
    drawPlayer();
    return;
  }

  if(royalSceneStage==="realm" || royalSceneStage==="returnPalace") {
    drawRoyalRealm();
    drawPlayer();
    return;
  }

  if(currentZone==="market") {
    drawExtraZone();
    drawPlayer();
    return;
  }

  mode="island";
  drawIsland();
  drawItems();
  drawHomeZonePortals();

  drawPlayer();
}

createZoneNavigation();

// زر إعادة اللعبة بالكامل: يمسح الحفظ الحالي ويعيد تحميل اللعبة من البداية.
function createFullRestartButton() {
  if(document.getElementById("fullRestartButton")) return;
  const host = canvas.parentElement || document.body;
  if(host !== document.body && getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }
  const button = document.createElement("button");
  button.id = "fullRestartButton";
  button.type = "button";
  button.textContent = "🔄 إعادة اللعبة";
  button.title = "ابدأ الجزيرة المنسية من اليوم الأول";
  button.style.cssText = [
    "position:absolute", "top:8px", "right:8px", "z-index:2000",
    "padding:8px 12px", "border:1px solid #f4d58a", "border-radius:10px",
    "background:rgba(105,35,35,.96)", "color:#fff", "font-weight:700",
    "font-size:13px", "cursor:pointer", "box-shadow:0 2px 8px rgba(0,0,0,.35)"
  ].join(";");
  button.addEventListener("click", () => {
    const confirmed = window.confirm("هل تريد إعادة اللعبة من البداية؟ سيتم حذف تقدمك الحالي.");
    if(!confirmed) return;
    try { localStorage.removeItem(SAVE_KEY); } catch(error) {}
    window.location.reload();
  });
  host.appendChild(button);
}

createFullRestartButton();

function gameLoop(timestamp) {
  const dt=lastTime
    ? Math.min((timestamp-lastTime)/1000,0.05)
    : 0;

  lastTime=timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

// تعطيل شاشة نهاية اللعبة وزر إعادة المحاولة نهائياً.
const endingPanel = $("ending");
if(endingPanel) {
  endingPanel.classList.add("hidden");
  endingPanel.style.display = "none";
  endingPanel.querySelectorAll("button").forEach(button => button.remove());
}

// استعادة الحفظ
const hasSave=loadGame();
if(hasSave && finished && finalStage !== "dream") finished=false;
if(hasSave && (finalStage==="iceCave" || finalStage==="returnKing")) {
  finalStage="none"; mode="island"; currentZone="home"; royalSceneStage="realm";
  if(!serumObtained) { day=Math.max(day,17); player.x=820; camera=Math.max(0,player.x-350); }
}
if($("ending")) { $("ending").classList.add("hidden"); $("ending").style.display="none"; }

updateHUD();
updateCaveButtons();
updateWorldInteractionButton();
refreshContextActions();

if(royalSceneStage==="fireDialog") {
  $("intro").classList.add("hidden");
  showRoyalDialogue("كانت هذه وحوش مملكة النار! لقد هاجمونا من أرضهم. علينا أن نستعد للهجوم عليهم أيضاً ونأخذ منهم مملكتهم!","انطلق إلى مملكة النار",beginFireKingdomJourney);
} else if(royalSceneStage==="dialog") {
  $("intro").classList.add("hidden");
  showRoyalKingDialog();
} else if(royalSceneStage==="travel") {
  $("intro").classList.add("hidden");
  royalSceneStage="dialog";
  showRoyalKingDialog();
} else if(hasSave && finalStage==="dream") {
  $("intro").classList.add("hidden");
  finishDreamEnding();
} else if(hasSave && finalStage==="snowBattle") {
  $("intro").classList.add("hidden");
  finalDialogue("هجوم وحوش التل!","اهزم الوحوش الجليدية الستة مع الملك.","متابعة المعركة",()=>document.getElementById("royalStoryOverlay").style.display="none");
} else if(hasSave && finalStage==="cityBattle") {
  $("intro").classList.add("hidden");
  finalDialogue("مدينة تهاجم حدودك!","تقدّم مع حراسك واهزم جيش المدينة المهاجمة.","متابعة المعركة",()=>document.getElementById("royalStoryOverlay").style.display="none");
} else if(hasSave && finalStage==="daySkip") {
  $("intro").classList.add("hidden");
} else if(hasSave && finalStage==="betrayal") {
  $("intro").classList.add("hidden");
  if(!betrayalEnemies.length) {
    betrayalEnemies=Array.from({length:6},(_,i)=>({x:120+i*140,hp:i===5?999:70,maxHp:i===5?999:70,alive:i<5,leader:i===5}));
  }
  if(betrayalCombatStarted) {
    const overlay=document.getElementById("royalStoryOverlay"); if(overlay) overlay.style.display="none";
  } else {
    finalDialogue("اليوم 35 | الخيانة","الحراس انقلبوا عليك. ابدأ الدفاع عن نفسك!","ابدأ القتال",()=>{document.getElementById("royalStoryOverlay").style.display="none";betrayalCombatStarted=true;saveGame();});
  }
} else if(hasSave && finalStage==="coronation") {
  $("intro").classList.add("hidden");
  finalDialogue("يوم التتويج | اليوم 20","الملك يضع التاج فوق رأسك ويعلن أنك الحاكم الجديد.","أقبل التاج",()=>{crownedKing=true;finalStage="none";day=20;lastCityAttackDay=20;document.getElementById("royalStoryOverlay").style.display="none";saveGame();});
} else {
  $("intro").classList.remove("hidden");

  // حوار افتتاح اللعبة، يظهر عند بدء رحلة جديدة فقط وليس عند متابعة حفظ قديم.
  if(!hasSave && !$("openingStoryText")) {
    const opening = document.createElement("div");
    opening.id = "openingStoryText";
    opening.dir = "rtl";
    opening.style.cssText = [
      "max-width:680px", "margin:0 auto 18px", "padding:18px 22px",
      "border:1px solid rgba(244,213,138,.75)", "border-radius:16px",
      "background:linear-gradient(145deg,rgba(13,25,39,.96),rgba(35,48,62,.94))",
      "color:#fff", "font-family:Arial,sans-serif", "text-align:center",
      "line-height:2", "font-size:20px", "box-shadow:0 8px 24px rgba(0,0,0,.35)",
      "white-space:pre-line"
    ].join(";");
    opening.textContent = "أوف يا إلهي، إيه اللي حصل؟\nأنا كنت بلعب مع أصحابي! إيه اللي جابني في الجزيرة دي؟\nطب أنا دلوقتي مش عارف أعمل إيه؟";
    $("intro").insertBefore(opening, $("intro").firstChild);
  }

  if(hasSave) {
    $("start").textContent="متابعة الرحلة";
  }
}

requestAnimationFrame(gameLoop);

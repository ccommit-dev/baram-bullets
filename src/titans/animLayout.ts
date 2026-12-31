/** 애니메이션 2판 배치 — scripts/assemble-anim2.mjs 가 art-gen/anim-layout.json 에서 쓴다 (손대지 말 것).
 * 시트는 줄 = 동작 · 칸 = 프레임. ms 는 한 바퀴(loop) 또는 한 번 재생 시간. 게임(SpriteArt · EquippedCharacter · player · sprite-anim.css)이 이 값으로 칸을 넘긴다 */
export type AnimAction = { row: number; frames: number; ms: number; loop: boolean };
export type HeroSheet = { width: number; frames: number; ms: number; loop: boolean };
export const ANIM_LAYOUT = {
  "ally": {
    "cell": [
      360,
      274
    ],
    "feet": 0.87,
    "cols": 8,
    "actions": {
      "idle": {
        "row": 0,
        "frames": 6,
        "ms": 1200,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "ms": 600,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 8,
        "ms": 560,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 4,
        "ms": 320,
        "loop": false
      }
    }
  },
  "monster": {
    "cell": [
      384,
      384
    ],
    "feet": 0.955,
    "cols": 4,
    "actions": {
      "idle": {
        "row": 0,
        "frames": 4,
        "ms": 1400,
        "loop": true
      },
      "prepare": {
        "row": 1,
        "frames": 2,
        "ms": 240,
        "loop": false
      },
      "attack": {
        "row": 2,
        "frames": 4,
        "ms": 420,
        "loop": false
      },
      "hit": {
        "row": 3,
        "frames": 2,
        "ms": 240,
        "loop": false
      }
    }
  },
  "mount": {
    "cell": [
      480,
      480
    ],
    "feet": 0.945,
    "pivotX": 0.53,
    "cols": 6,
    "actions": {
      "idle": {
        "row": 0,
        "frames": 4,
        "ms": 1400,
        "loop": true
      },
      "walk": {
        "row": 1,
        "frames": 6,
        "ms": 600,
        "loop": true
      },
      "attack": {
        "row": 2,
        "frames": 6,
        "ms": 480,
        "loop": false
      },
      "guard": {
        "row": 3,
        "frames": 4,
        "ms": 480,
        "loop": false
      }
    }
  },
  "hero": {
    "cellHeight": 754,
    "feet": [
      0.4795,
      0.999
    ],
    "sheets": {
      "idle": {
        "width": 377,
        "frames": 6,
        "ms": 1200,
        "loop": true
      },
      "walk": {
        "width": 377,
        "frames": 6,
        "ms": 600,
        "loop": true
      },
      "attack": {
        "width": 470,
        "frames": 8,
        "ms": 480,
        "loop": false
      },
      "guard": {
        "width": 377,
        "frames": 4,
        "ms": 480,
        "loop": false
      }
    },
    "ride": {
      "feetY": 0.87
    }
  }
} as const;
export const ALLY_ANIM_SET: readonly string[] = ["abyss","anvil","ari","ari-blaze","ash","aurora","autumn","bao","birch","blaze","bobo","bronn","bronn-iron","brook","bunny","cat","celes","cinder","coco","coral","dodo","dot","duck","ember","ember-ruby","flint","frost","gaia","gale","garen","garen-magma","gugu","haha","hilda","hawk","inferno","kiki","kong","leon","leon-frost","leviathan","lulu","luna","luna-eclipse","marina","mia","momo","moss","nana","nox","nox-abyss","onyx","orion","orion-nova","pebble","phoenix","pipi","pyro","rara","reed","rex","rocky","ruby","sage","season-1","season-2","sera","sisi","solar","squirrel","storm","tempest","tide","titan","toto","volt","willow"];
export const MONSTER_ANIM_SET: readonly string[] = ["abyss-titan","ancient-treant","armored-ogre","bone-dragon","dragon","fire-demon","flame-wyvern-clean","frost-wolf","goblin","goblin-shaman","goblin-warlord","golden-lion-clean","hellhound","lava-drake","magma-golem","magma-imp","minotaur","moon-wolf-king-clean","moss-golem-clean","mount-boar","mount-deer","mount-drake","mount-wolf","ogre","pet-boss","pet-cat","pet-dragon","pet-fox","pet-frog","pet-goblin","pet-ogre","pet-penguin","pet-eaglechick","pet-skywolf","pet-lamb","pet-goatkid","pet-bankhar","pet-slime","pet-wolf","ruin-sentinel","sf-bat","sf-cyclops","sf-dragon-blue","sf-dragon-red","sf-eyeplant","sf-ghost","sf-iceelemental","sf-icegolem","sf-insect","sf-lavagolem","sf-magicgolem","sf-magmahound","sf-mushking","sf-mushy","sf-plant","sf-sandgolem","sf-tentacle","sf-treefellow","sf-werewolf","shadow-wolf-clean","skeleton-goblin","slime","spider-queen","stone-troll","storm-drake","thorn-boar-king","void-imp","void-lich","wolf-king-clean","m8-marmot","m8-pika","m8-dungbeetle","m8-cheesethief","m8-grassspirit","m8-sheepbandit","m8-sandbandit","m8-skullshaman","m8-ambusharcher","m8-gobiwolf","m8-scorpion","m8-agama","m8-frostwolf","m8-lynx","m8-goldeneagle","m8-almas","m8-brownbear","m8-balbal","m8-shieldguard","m8-rambrute","m8-engineer","m8-crossbow","m8-firepot","m8-warcrow","m8-stormarcher","m8-smokewolf","m8-scout","m8-glaiveguard","m8-drummer","m8-stormshaman","m8-shamanghost","m8-duskwolf","m8-saiga","m8-horsearcher","m8-lassoman","m8-wrestler","m8-warbull","m8-claybrute","m8-protofossil","m8-dhole","m8-raptorfossil","m8-slinger","m8-vulture","m8-wolverine","m8-snowleopard","m8-snowyowl","m8-almaselder","m8-iceaxe","m8-snowballer","m8-ironknight","m8-executioner","m8-gatekeeper","m8-firelance","m8-arrowcart","m8-falconer","m8-borte","m8-maral","m8-skyeagle","m8-skyguard","m8-cloudyak","b8-cairn","b8-marmotkhan","b8-banditchief","b8-scorpionking","b8-sandworm","b8-camelbandit","b8-whitewolfking","b8-almaschief","b8-icecolossus","b8-ironhelm","b8-siegecart","b8-stonelion","b8-greatshaman","b8-thunderyak","b8-duskcaptain","b8-wrestlerkhan","b8-shewolf","b8-tarbofossil","b8-banditqueen","b8-motherscorpion","b8-frostgiant","b8-cavebear","b8-blizzardshaman","b8-blackkhan","b8-ironwarhorse","b8-mastersmith","b8-stormdragon","b8-khanspirit","b8-skywolfking","pet-slime-2","pet-goblin-2","pet-wolf-2","pet-slime-3","pet-goblin-3","pet-wolf-3","pet-ogre-2","pet-ogre-3","pet-dragon-2","pet-dragon-3","pet-boss-2","pet-boss-3","pet-cat-2","pet-cat-3","pet-frog-2","pet-frog-3","pet-fox-2","pet-fox-3","pet-penguin-2","pet-penguin-3","pet-eaglechick-2","pet-eaglechick-3","pet-skywolf-2","pet-skywolf-3","pet-lamb-2","pet-goatkid-2","pet-bankhar-2","pet-lamb-3","pet-goatkid-3","pet-bankhar-3"];
export const HERO_ANIM_READY = true;
/** 큰 칸(576²) 대장 시트가 있는 종 → 원래 원화(PNG)에서 몸이 차지한 세로 비율(그 화면 크기를 지키려고) */
export const MONSTER_HD: Readonly<Record<string, number>> = {"abyss-titan":0.841,"ancient-treant":0.829,"bone-dragon":0.596,"fire-demon":0.774,"flame-wyvern-clean":0.69,"goblin-warlord":0.785,"magma-golem":0.679,"minotaur":0.857,"moon-wolf-king-clean":0.848,"moss-golem-clean":0.94,"ruin-sentinel":0.708,"spider-queen":0.678,"thorn-boar-king":0.846,"void-lich":0.94,"wolf-king-clean":0.789,"sf-iceelemental":0.939,"sf-icegolem":0.679,"sf-insect":0.668,"sf-magmahound":0.848,"sf-mushking":0.785,"sf-treefellow":0.828,"sf-werewolf":0.848,"b8-cairn":0.85,"b8-marmotkhan":0.85,"b8-banditchief":0.85,"b8-scorpionking":0.85,"b8-sandworm":0.85,"b8-camelbandit":0.85,"b8-whitewolfking":0.85,"b8-almaschief":0.85,"b8-icecolossus":0.85,"b8-ironhelm":0.85,"b8-siegecart":0.85,"b8-stonelion":0.85,"b8-greatshaman":0.85,"b8-thunderyak":0.85,"b8-duskcaptain":0.85,"b8-wrestlerkhan":0.85,"b8-shewolf":0.85,"b8-tarbofossil":0.85,"b8-banditqueen":0.85,"b8-motherscorpion":0.85,"b8-frostgiant":0.85,"b8-cavebear":0.85,"b8-blizzardshaman":0.85,"b8-blackkhan":0.85,"b8-ironwarhorse":0.85,"b8-mastersmith":0.85,"b8-stormdragon":0.85,"b8-khanspirit":0.85,"b8-skywolfking":0.85};

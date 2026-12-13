# Mongol Pixel Hunter (`public/mongol-px/`) 드롭인 에셋 가이드

외부에서 **나노바나나 3** + **`aldegad/sprite-gen`**으로 제작한 픽셀 리소스를 이 폴더에 넣으면, 코드 수정 없이 게임 Canvas 2D 전투 엔진이 자동으로 감지해서 교체합니다.
아직 파일이 없는 항목은 내장 프로시저럴 픽셀 아트(몽골 전사·천사 날개·초원 배경·몬스터)가 자동으로 표시됩니다.

## 폴더 구조

```text
public/mongol-px/
├── hero/
│   ├── khan-base/        # manifest.json + sprite-sheet-alpha.png (또는 sheet.png)
│   └── khan-wings/       # 천사 날개 오버레이 시트 (선택)
├── monsters/
│   ├── slime/            # 또는 steppe-wolf 등 kind 이름 매칭
│   ├── goblin/
│   ├── wolf/
│   ├── ogre/
│   ├── dragon/
│   └── boss/
├── allies/
│   └── hawk-archer/
├── fx/
│   ├── slash-gold/
│   └── tengri-bolt/
└── backgrounds/
    ├── area1-steppe/     # sky.png, mid.png, ground.png
    ├── area2-gobi/
    ├── area3-altai/
    ├── area4-karakoram/
    └── area5-tengri/
```

## `manifest.json` 예시 (`aldegad/sprite-gen` 호환)

```json
{
  "image": "sprite-sheet-alpha.png",
  "frameWidth": 64,
  "frameHeight": 64,
  "rows": {
    "idle": { "row": 0, "frames": 4, "fps": 6, "loop": true },
    "run": { "row": 1, "frames": 6, "fps": 12, "loop": true },
    "attack_sword": { "row": 2, "frames": 6, "fps": 14, "loop": false },
    "attack_bow": { "row": 3, "frames": 6, "fps": 14, "loop": false },
    "skill": { "row": 4, "frames": 6, "fps": 12, "loop": false },
    "hit": { "row": 5, "frames": 2, "fps": 10, "loop": false }
  }
}
```

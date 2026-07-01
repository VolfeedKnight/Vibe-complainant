from __future__ import annotations

GAME_DATA = {
    "game": {
        "title": "민원 종결전선",
        "winScore": 2400,
        "maxStress": 100,
    },
    "stages": [
        {
            "id": "ruined-hall",
            "name": "폐허가 된 민원실",
            "theme": "ash-dawn",
            "length": 2400,
            "enemies": [
                {"type": "walker", "x": 520, "hp": 2, "dialogueGroup": "frontline"},
                {"type": "shouter", "x": 1020, "hp": 3, "dialogueGroup": "frontline"},
                {"type": "charger", "x": 1660, "hp": 4, "dialogueGroup": "frontline"},
            ],
        },
        {
            "id": "radio-avenue",
            "name": "폐허 방송가",
            "theme": "red-noon",
            "length": 3200,
            "enemies": [
                {"type": "walker", "x": 560, "hp": 3, "dialogueGroup": "broadcast"},
                {"type": "shouter", "x": 1320, "hp": 3, "dialogueGroup": "broadcast"},
                {"type": "shouter", "x": 2060, "hp": 4, "dialogueGroup": "broadcast"},
                {"type": "charger", "x": 2660, "hp": 5, "dialogueGroup": "broadcast"},
            ],
        },
        {
            "id": "archive-road",
            "name": "기록 보관소 도로",
            "theme": "steel-night",
            "length": 3800,
            "enemies": [
                {"type": "walker", "x": 700, "hp": 3, "dialogueGroup": "archive"},
                {"type": "walker", "x": 1180, "hp": 3, "dialogueGroup": "archive"},
                {"type": "shouter", "x": 1840, "hp": 4, "dialogueGroup": "archive"},
                {"type": "charger", "x": 2500, "hp": 5, "dialogueGroup": "archive"},
                {"type": "boss", "x": 3200, "hp": 8, "dialogueGroup": "archive-boss"},
            ],
        },
        {
            "id": "citadel-steps",
            "name": "도청의 계단",
            "theme": "black-ember",
            "length": 4400,
            "enemies": [
                {"type": "walker", "x": 640, "hp": 4, "dialogueGroup": "citadel"},
                {"type": "shouter", "x": 1380, "hp": 4, "dialogueGroup": "citadel"},
                {"type": "charger", "x": 2140, "hp": 5, "dialogueGroup": "citadel"},
                {"type": "boss", "x": 3060, "hp": 10, "dialogueGroup": "citadel-boss"},
            ],
        },
    ],
    "dialogues": {
        "frontline": [
            "시장 나오라 그래!",
            "담당자 당장 바꿔!",
            "왜 아직도 안 됐어?",
            "이 문제 오늘 안에 끝내!",
        ],
        "broadcast": [
            "지금 바로 답해!",
            "내가 몇 번이나 말했는지 알아?",
            "상위기관에 다 넣을 거야!",
            "누가 책임질 건데?",
        ],
        "archive": [
            "서류가 왜 이 모양이야!",
            "기록 다시 확인해!",
            "이건 행정이 아니야!",
            "전부 원점으로 돌려!",
        ],
        "archive-boss": [
            "결재 라인 전부 불러와!",
            "오늘 여기서 끝장을 보자!",
            "이 민원은 절대 못 넘겨!",
        ],
        "citadel": [
            "도청에 직접 올 거야!",
            "책임자 전원 호출!",
            "지금 안 움직이면 난리 난다!",
            "민원 처리 속도가 이게 뭐야!",
        ],
        "citadel-boss": [
            "이 건물 전체를 뒤집어 놓겠어!",
            "최종 결재권자 나와!",
            "끝까지 밀어붙인다!",
        ],
    },
    "scoreRules": {
        "stomp": 140,
        "paperHit": 100,
        "enemyDown": 160,
        "clearBonus": 600,
        "stageClearBonus": 300,
    },
}

SCOREBOARD: list[dict[str, object]] = []


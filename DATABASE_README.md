# Reverse Kahoot 数据库说明

## 导入方式

1. 在 Navicat 连接 MySQL。
2. 新建查询，把 `reverse_kahoot_schema.sql` 的内容复制进去并执行。
3. 执行成功后会出现 `reverse_kahoot` 数据库和项目需要的表。

## 表的作用

| 表 | 用途 |
|---|---|
| `users` | 可选的注册用户资料；项目也支持游客进入游戏 |
| `players` | 玩家昵称 |
| `quizzes` | 主持人创建的 quiz |
| `questions` | quiz 的题目、题目类型和顺序 |
| `answer_options` | 每道题的 2–4 个选项及正确答案 |
| `powerup_types` | 六种道具的固定定义 |
| `game_rooms` | Lobby 房间、6 位房间码和游戏状态 |
| `game_players` | 房间中的玩家、分数、连胜和倍率 |
| `game_rounds` | 某一场游戏实际展示过的题目 |
| `player_answers` | 玩家选了什么、是否正确、耗时和得分 |
| `player_powerups` | 玩家目前持有的道具数量 |
| `powerup_uses` | 道具使用记录，每一回合最多一件 |

## 和项目功能的对应关系

- Lobby：`game_rooms` + `game_players`
- 自定义 Quiz：`quizzes` + `questions` + `answer_options`
- 30 秒计时：`quizzes.default_time_seconds` 或 `questions.time_seconds`
- 计分与排行榜：`game_players.total_score`、`streak`、`multiplier`
- 答题记录：`player_answers`
- Bonus question：`questions.question_kind = 'BONUS'`，并在答对后通过 `reward_powerup_id` 发放道具
- 道具库存和消耗：`player_powerups` + `powerup_uses`

## 给后端同学的关键操作

### 加入 Lobby

```sql
SELECT game_id, quiz_id, status
FROM game_rooms
WHERE room_code = ? AND status = 'WAITING';

INSERT INTO game_players (game_id, player_id)
VALUES (?, ?);
```

### 写入答题结果

```sql
INSERT INTO player_answers
  (round_id, game_player_id, selected_option_id, is_correct,
   response_time_ms, base_points, points_earned,
   multiplier_before, multiplier_after)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
```

### 查询前五名

```sql
SELECT p.nickname, gp.total_score
FROM game_players gp
JOIN players p ON p.player_id = gp.player_id
WHERE gp.game_id = ?
ORDER BY gp.total_score DESC, gp.joined_at ASC
LIMIT 5;
```

注意：MySQL 的外键能保证引用有效，但“每道题必须有 2–4 个选项”“每三道普通题出现 bonus question”等规则需要在 Node.js 后端验证。


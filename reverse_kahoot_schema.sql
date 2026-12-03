-- Reverse Kahoot unified database setup
-- CS4440 Group Project
-- Compatible with MySQL 5.5.53+ / Navicat
-- Import this file to create all tables, six power-up types, and demo questions.
-- All project modules use the same reverse_kahoot database.
-- Re-running this file preserves existing tables and records.

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS reverse_kahoot
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE reverse_kahoot;

-- Optional account record. The game can also be played by guests.
CREATE TABLE IF NOT EXISTS users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  display_name VARCHAR(50) NOT NULL,
  -- 191 characters keeps the utf8mb4 unique index within MySQL 5.5 limits.
  email VARCHAR(191) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A player is a name used in a game. user_id is nullable for guest players.
CREATE TABLE IF NOT EXISTS players (
  player_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  nickname VARCHAR(30) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (player_id),
  KEY ix_players_user (user_id),
  CONSTRAINT fk_players_user
    FOREIGN KEY (user_id) REFERENCES users (user_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A quiz created by a host. Questions belong to a quiz.
-- Power-up definitions. The game can seed these rows once during setup.
CREATE TABLE IF NOT EXISTS powerup_types (
  powerup_id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(30) NOT NULL,
  name VARCHAR(60) NOT NULL,
  description VARCHAR(255) NOT NULL,
  PRIMARY KEY (powerup_id),
  UNIQUE KEY uq_powerups_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS quizzes (
  quiz_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_by_user_id BIGINT UNSIGNED NULL,
  title VARCHAR(150) NOT NULL,
  description VARCHAR(500) NULL,
  default_time_seconds SMALLINT UNSIGNED NOT NULL DEFAULT 30,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- MySQL 5.5 permits automatic CURRENT_TIMESTAMP on only one column per table.
  -- The Node.js backend should update this field when a quiz changes.
  updated_at DATETIME NULL,
  PRIMARY KEY (quiz_id),
  KEY ix_quizzes_published (is_published, updated_at),
  CONSTRAINT fk_quizzes_creator
    FOREIGN KEY (created_by_user_id) REFERENCES users (user_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  KEY ix_quizzes_time (default_time_seconds)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- question_kind = NORMAL for ordinary questions and BONUS for the power-up question.
CREATE TABLE IF NOT EXISTS questions (
  question_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  quiz_id BIGINT UNSIGNED NOT NULL,
  question_text VARCHAR(1000) NOT NULL,
  question_kind ENUM('NORMAL','BONUS') NOT NULL DEFAULT 'NORMAL',
  question_type ENUM('MULTIPLE_CHOICE','TRUE_FALSE') NOT NULL DEFAULT 'MULTIPLE_CHOICE',
  question_order SMALLINT UNSIGNED NOT NULL,
  time_seconds SMALLINT UNSIGNED NULL,
  reward_powerup_id TINYINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (question_id),
  UNIQUE KEY uq_questions_order (quiz_id, question_order),
  KEY ix_questions_quiz_kind (quiz_id, question_kind, question_order),
  CONSTRAINT fk_questions_quiz
    FOREIGN KEY (quiz_id) REFERENCES quizzes (quiz_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_questions_reward_powerup
    FOREIGN KEY (reward_powerup_id) REFERENCES powerup_types (powerup_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  KEY ix_questions_time (time_seconds)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- The application should enforce 2-4 options per normal question.
CREATE TABLE IF NOT EXISTS answer_options (
  option_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id BIGINT UNSIGNED NOT NULL,
  option_text VARCHAR(500) NOT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  option_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (option_id),
  UNIQUE KEY uq_options_order (question_id, option_order),
  KEY ix_options_question_correct (question_id, is_correct),
  CONSTRAINT fk_options_question
    FOREIGN KEY (question_id) REFERENCES questions (question_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- A lobby/game session. room_code is the code players enter to join.
CREATE TABLE IF NOT EXISTS game_rooms (
  game_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  quiz_id BIGINT UNSIGNED NOT NULL,
  room_code CHAR(6) NOT NULL,
  host_player_id BIGINT UNSIGNED NULL,
  status ENUM('WAITING','IN_PROGRESS','FINISHED','CANCELLED') NOT NULL DEFAULT 'WAITING',
  current_round_no SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  PRIMARY KEY (game_id),
  UNIQUE KEY uq_game_rooms_code (room_code),
  KEY ix_game_rooms_status (status, created_at),
  CONSTRAINT fk_game_rooms_quiz
    FOREIGN KEY (quiz_id) REFERENCES quizzes (quiz_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_game_rooms_host
    FOREIGN KEY (host_player_id) REFERENCES players (player_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  KEY ix_game_rooms_round (current_round_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Players currently connected to a particular lobby/game.
CREATE TABLE IF NOT EXISTS game_players (
  game_player_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_id BIGINT UNSIGNED NOT NULL,
  player_id BIGINT UNSIGNED NOT NULL,
  is_host TINYINT(1) NOT NULL DEFAULT 0,
  total_score INT NOT NULL DEFAULT 0,
  streak SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  left_at DATETIME NULL,
  PRIMARY KEY (game_player_id),
  UNIQUE KEY uq_game_players_player (game_id, player_id),
  KEY ix_game_players_score (game_id, total_score),
  CONSTRAINT fk_game_players_game
    FOREIGN KEY (game_id) REFERENCES game_rooms (game_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_game_players_player
    FOREIGN KEY (player_id) REFERENCES players (player_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  KEY ix_game_players_multiplier (multiplier)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per question shown in a game. The application inserts bonus rounds
-- after every three normal rounds.
CREATE TABLE IF NOT EXISTS game_rounds (
  round_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_id BIGINT UNSIGNED NOT NULL,
  question_id BIGINT UNSIGNED NOT NULL,
  round_number SMALLINT UNSIGNED NOT NULL,
  started_at DATETIME NULL,
  ended_at DATETIME NULL,
  PRIMARY KEY (round_id),
  UNIQUE KEY uq_game_round_number (game_id, round_number),
  KEY ix_game_rounds_game (game_id, round_number),
  CONSTRAINT fk_game_rounds_game
    FOREIGN KEY (game_id) REFERENCES game_rooms (game_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_game_rounds_question
    FOREIGN KEY (question_id) REFERENCES questions (question_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Each player's answer and the points awarded for that answer.
CREATE TABLE IF NOT EXISTS player_answers (
  answer_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  round_id BIGINT UNSIGNED NOT NULL,
  game_player_id BIGINT UNSIGNED NOT NULL,
  selected_option_id BIGINT UNSIGNED NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  response_time_ms INT UNSIGNED NULL,
  base_points INT NOT NULL DEFAULT 0,
  points_earned INT NOT NULL DEFAULT 0,
  multiplier_before DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  multiplier_after DECIMAL(3,2) NOT NULL DEFAULT 1.00,
  answered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (answer_id),
  UNIQUE KEY uq_player_answers_once (round_id, game_player_id),
  KEY ix_player_answers_round (round_id, is_correct),
  CONSTRAINT fk_player_answers_round
    FOREIGN KEY (round_id) REFERENCES game_rounds (round_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_player_answers_player
    FOREIGN KEY (game_player_id) REFERENCES game_players (game_player_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_player_answers_option
    FOREIGN KEY (selected_option_id) REFERENCES answer_options (option_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Current inventory. quantity allows a player to hold multiple power-ups.
CREATE TABLE IF NOT EXISTS player_powerups (
  inventory_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_player_id BIGINT UNSIGNED NOT NULL,
  powerup_id TINYINT UNSIGNED NOT NULL,
  quantity TINYINT UNSIGNED NOT NULL DEFAULT 1,
  acquired_round_id BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (inventory_id),
  UNIQUE KEY uq_player_powerup (game_player_id, powerup_id),
  CONSTRAINT fk_player_powerups_player
    FOREIGN KEY (game_player_id) REFERENCES game_players (game_player_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_player_powerups_type
    FOREIGN KEY (powerup_id) REFERENCES powerup_types (powerup_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_player_powerups_round
    FOREIGN KEY (acquired_round_id) REFERENCES game_rounds (round_id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Audit log for power-up use. It also records the result needed for debugging.
CREATE TABLE IF NOT EXISTS powerup_uses (
  use_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_player_id BIGINT UNSIGNED NOT NULL,
  powerup_id TINYINT UNSIGNED NOT NULL,
  round_id BIGINT UNSIGNED NOT NULL,
  effect_result VARCHAR(500) NULL,
  used_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (use_id),
  UNIQUE KEY uq_powerup_use_once (game_player_id, round_id),
  KEY ix_powerup_uses_round (round_id),
  CONSTRAINT fk_powerup_uses_player
    FOREIGN KEY (game_player_id) REFERENCES game_players (game_player_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_powerup_uses_type
    FOREIGN KEY (powerup_id) REFERENCES powerup_types (powerup_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_powerup_uses_round
    FOREIGN KEY (round_id) REFERENCES game_rounds (round_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed the six power-ups from the project proposal.
INSERT INTO powerup_types (code, name, description) VALUES
  ('MULTIPLIER', 'Multiplier', 'Increase the player multiplier by 0.10, up to 2.00x.'),
  ('DEBUFF', 'Point Debuff', 'Reduce the points gained by the target by 10.'),
  ('SHIELD', 'Shield', 'Protect the player from one point debuff.'),
  ('DOUBLE_OR_NOTHING', 'Double or Nothing', 'Double points when correct; lose double points when wrong.'),
  ('POINT_FREEZE', 'Point Freeze', 'Freeze point gains for everyone except the user for this round.'),
  ('FIFTY_FIFTY', '50 / 50 Guess', 'Remove two incorrect answer options for the player.')
ON DUPLICATE KEY UPDATE
  powerup_id = powerup_id;

-- Example leaderboard query: top five players in one finished game.
-- Replace 1 with the game_id.
-- SELECT gp.game_player_id, p.nickname, gp.total_score
-- FROM game_players gp
-- JOIN players p ON p.player_id = gp.player_id
-- WHERE gp.game_id = 1
-- ORDER BY gp.total_score DESC, gp.joined_at ASC
-- LIMIT 5;

-- Demo quiz: three regular questions and two bonus questions.
-- Existing demo rows are kept when this file is imported again.
START TRANSACTION;

INSERT INTO quizzes (title, description, default_time_seconds, is_published)
SELECT 'Reverse Kahoot Demo Quiz', 'Sample questions for database integration.', 30, 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quizzes WHERE title = 'Reverse Kahoot Demo Quiz');
SET @rk_quiz_id = (SELECT quiz_id FROM quizzes WHERE title = 'Reverse Kahoot Demo Quiz' ORDER BY quiz_id LIMIT 1);

INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
VALUES
  (@rk_quiz_id, 'What is the capital of Japan?', 'NORMAL', 'MULTIPLE_CHOICE', 1, 30),
  (@rk_quiz_id, 'The Earth revolves around the Sun.', 'NORMAL', 'TRUE_FALSE', 2, 20),
  (@rk_quiz_id, 'Which language runs in a web browser?', 'NORMAL', 'MULTIPLE_CHOICE', 3, 30),
  (@rk_quiz_id, 'Which planet is known as the Red Planet?', 'BONUS', 'MULTIPLE_CHOICE', 4, 20),
  (@rk_quiz_id, 'Which animal is the largest mammal in the world?', 'BONUS', 'MULTIPLE_CHOICE', 5, 20)
ON DUPLICATE KEY UPDATE question_id = question_id;

SET @rk_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_quiz_id AND question_order = 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
VALUES (@rk_question_id, 'Seoul', 0, 0), (@rk_question_id, 'Tokyo', 1, 1),
       (@rk_question_id, 'Beijing', 0, 2), (@rk_question_id, 'Bangkok', 0, 3)
ON DUPLICATE KEY UPDATE option_id = option_id;

SET @rk_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_quiz_id AND question_order = 2);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
VALUES (@rk_question_id, 'True', 1, 0), (@rk_question_id, 'False', 0, 1)
ON DUPLICATE KEY UPDATE option_id = option_id;

SET @rk_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_quiz_id AND question_order = 3);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
VALUES (@rk_question_id, 'Java', 0, 0), (@rk_question_id, 'C++', 0, 1),
       (@rk_question_id, 'JavaScript', 1, 2), (@rk_question_id, 'Python', 0, 3)
ON DUPLICATE KEY UPDATE option_id = option_id;

SET @rk_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_quiz_id AND question_order = 4);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
VALUES (@rk_question_id, 'Venus', 0, 0), (@rk_question_id, 'Mars', 1, 1),
       (@rk_question_id, 'Jupiter', 0, 2), (@rk_question_id, 'Saturn', 0, 3)
ON DUPLICATE KEY UPDATE option_id = option_id;

SET @rk_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_quiz_id AND question_order = 5);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
VALUES (@rk_question_id, 'Elephant', 0, 0), (@rk_question_id, 'Giraffe', 0, 1),
       (@rk_question_id, 'Blue Whale', 1, 2), (@rk_question_id, 'Shark', 0, 3)
ON DUPLICATE KEY UPDATE option_id = option_id;

COMMIT;
SELECT DATABASE() AS database_name, @rk_quiz_id AS demo_quiz_id;


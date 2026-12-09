"use strict";

// Reverse Kahoot power-up mechanics.
// One PowerUpManager instance should be created per multiplayer room.
// Bonus inventory is now synchronized; activation and scoring integration come next.

const POWER_UPS = Object.freeze({
  MULTIPLIER: "MULTIPLIER",
  SHIELD: "SHIELD",
  BLUE_SHELL: "BLUE_SHELL",
});

const MULTIPLIER_OPTIONS = Object.freeze([0.5, 1.0, 1.5, 2.0]);

class PowerUpManager {
  constructor(random = Math.random) {
    if (typeof random !== "function") throw new TypeError("random must be a function");
    this.random = random;
    this.players = new Map();
    this.phase = "between_questions";
    this.questionNumber = 0;
  }

  addPlayer(id) {
    if (typeof id !== "string" || !id.trim()) throw new Error("Player id is required");
    if (this.players.has(id)) throw new Error("Player already exists");
    this.players.set(id, {
      id,
      score: 0,
      inventory: null,
      nextMultiplier: 1,
      multiplierQueued: false,
      shieldRoundsLeft: 0,
      debuffNextQuestion: false,
      targetedThisRound: false,
      answered: false,
    });
    return this.getPlayer(id);
  }

  _player(id) {
    const player = this.players.get(id);
    if (!player) throw new Error(`Unknown player: ${id}`);
    return player;
  }

  removePlayer(id) {
    return this.players.delete(id);
  }

  _requireIntermission() {
    if (this.phase !== "between_questions") {
      throw new Error("Power-ups can only be awarded or activated between questions");
    }
  }

  // Call only AFTER your quiz backend validates a correct bonus-question answer.
  grantPowerUp(playerId, type) {
    this._requireIntermission();
    const player = this._player(playerId);
    if (!Object.values(POWER_UPS).includes(type)) throw new Error("Unknown power-up type");
    if (player.inventory !== null) throw new Error("Inventory is full (one power-up max)");
    player.inventory = type;
    return { playerId, awarded: type };
  }

  // The client can REQUEST activation, but only the server calls this method.
  activatePowerUp(playerId, targetId = null) {
    this._requireIntermission();
    const player = this._player(playerId);
    const type = player.inventory;
    if (type === null) throw new Error("No power-up in inventory");

    let outcome;
    if (type === POWER_UPS.MULTIPLIER) {
      if (player.multiplierQueued) throw new Error("A multiplier is already pending");
      const r = this.random();
      if (!Number.isFinite(r) || r < 0 || r >= 1) {
        throw new Error("Random function must return a number in [0, 1)");
      }
      const multiplier = MULTIPLIER_OPTIONS[Math.floor(r * MULTIPLIER_OPTIONS.length)];
      player.nextMultiplier = multiplier;
      player.multiplierQueued = true;
      outcome = { type, playerId, multiplier, appliesTo: "next_question" };
    } else if (type === POWER_UPS.SHIELD) {
      if (player.shieldRoundsLeft > 0) throw new Error("A shield is already active");
      player.shieldRoundsLeft = 2;
      outcome = { type, playerId, lastsForQuestions: 2 };
    } else {
      if (typeof targetId !== "string" || !targetId || targetId === playerId) {
        throw new Error("Choose a different player as your target");
      }
      const target = this._player(targetId);
      if (target.targetedThisRound) throw new Error("Target has already been attacked this round");
      target.targetedThisRound = true;
      const blocked = target.shieldRoundsLeft > 0;
      if (blocked) {
        target.shieldRoundsLeft = 0; // Shield absorbs one attack.
      } else {
        target.debuffNextQuestion = true;
      }
      outcome = { type, playerId, targetId, blocked, debuff: blocked ? 1 : 0.5 };
    }
    player.inventory = null; // Single-use power-ups.
    return outcome;
  }

  beginQuestion() {
    this._requireIntermission();
    this.phase = "question";
    this.questionNumber += 1;
    for (const player of this.players.values()) player.answered = false;
    return { questionNumber: this.questionNumber, phase: this.phase };
  }

  // Feed in the base points already computed from the team's time-based formula.
  // The backend MUST independently validate correct answers and basePoints.
  scoreAnswer(playerId, { correct, basePoints }) {
    if (this.phase !== "question") throw new Error("No question is currently active");
    const player = this._player(playerId);
    if (player.answered) throw new Error("This player already answered the current question");
    if (typeof correct !== "boolean") throw new Error("correct must be boolean");
    if (typeof basePoints !== "number" || !Number.isFinite(basePoints) || basePoints < 0) {
      throw new Error("basePoints must be a non-negative finite number");
    }
    const multiplier = player.nextMultiplier;
    const blueShellFactor = player.debuffNextQuestion ? 0.5 : 1;
    const pointsEarned = correct ? Math.round(basePoints * multiplier * blueShellFactor) : 0;
    player.score += pointsEarned;
    player.answered = true;

    // The effect is consumed by the NEXT question attempt, even if the answer is wrong.
    player.nextMultiplier = 1;
    player.multiplierQueued = false;
    player.debuffNextQuestion = false;
    return { playerId, correct, basePoints, multiplier, blueShellFactor, pointsEarned, totalScore: player.score };
  }

  endQuestion() {
    if (this.phase !== "question") throw new Error("No active question to end");
    for (const player of this.players.values()) {
      // Unanswered questions also consume next-question effects.
      player.nextMultiplier = 1;
      player.multiplierQueued = false;
      player.debuffNextQuestion = false;
      if (player.shieldRoundsLeft > 0) player.shieldRoundsLeft -= 1;
      player.targetedThisRound = false;
    }
    this.phase = "between_questions";
    return { questionNumber: this.questionNumber, phase: this.phase };
  }

  getPlayer(id) {
    return { ...this._player(id) }; // Snapshot, not a mutable reference.
  }

  getLeaderboard(limit = 5) {
    return [...this.players.values()]
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
      .slice(0, limit)
      .map(({ id, score }) => ({ id, score }));
  }
}

module.exports = { PowerUpManager, POWER_UPS, MULTIPLIER_OPTIONS };

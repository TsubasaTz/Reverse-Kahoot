"use strict";

// A small integration layer for the Reverse Kahoot project.
// ONE PowerUpManager per lobby. i dont think we'll have more than one, but just in case??
const { PowerUpManager, POWER_UPS } = require("./powerups");
const AWARDS = Object.freeze([
  POWER_UPS.MULTIPLIER,
  POWER_UPS.SHIELD,
  POWER_UPS.BLUE_SHELL,
]);

class PowerUpRooms {
  constructor(random = Math.random) {
    if (typeof random !== "function") throw new TypeError("random must be a function");
    this.random = random;
    this.rooms = new Map();
  }

  createRoom(roomCode) {
    if (typeof roomCode !== "string" || !roomCode.trim()) {
      throw new Error("Room code is required");
    }
    if (this.rooms.has(roomCode)) throw new Error("Room already exists");
    const manager = new PowerUpManager(this.random);
    this.rooms.set(roomCode, manager);
    return manager;
  }

  getRoom(roomCode) {
    const manager = this.rooms.get(roomCode);
    if (!manager) throw new Error(`Unknown room: ${roomCode}`);
    return manager;
  }

  addPlayer(roomCode, playerId) {
    return this.getRoom(roomCode).addPlayer(playerId);
  }

  removePlayer(roomCode, playerId) {
    return this.getRoom(roomCode).removePlayer(playerId);
  }

  // Call only after the SERVER validates a correct BONUS answer.
  // The bonus question isn't scored by this module.
  grantRandomBonus(roomCode, playerId) {
    const manager = this.getRoom(roomCode);
    const player = manager.getPlayer(playerId);
    if (player.inventory !== null) {
      return { playerId, awarded: null, reason: "inventory_full" };
    }
    const pick = this.random();
    if (!Number.isFinite(pick) || pick < 0 || pick >= 1) {
      throw new Error("Random function must return a number in [0, 1)");
    }
    const type = AWARDS[Math.floor(pick * AWARDS.length)];
    return manager.grantPowerUp(playerId, type);
  }

  // Call between questions; server must identify player from their socket session.
  activate(roomCode, playerId, targetId = null) {
    return this.getRoom(roomCode).activatePowerUp(playerId, targetId);
  }

  beginRegularQuestion(roomCode) {
    return this.getRoom(roomCode).beginQuestion();
  }

  // Call once per player, per regular question, using SERVER-validated basePoints.
  scoreRegularAnswer(roomCode, playerId, correct, basePoints) {
    return this.getRoom(roomCode).scoreAnswer(playerId, { correct, basePoints });
  }

  endRegularQuestion(roomCode) {
    return this.getRoom(roomCode).endQuestion();
  }

  leaderboard(roomCode) {
    return this.getRoom(roomCode).getLeaderboard();
  }

  playerState(roomCode, playerId) {
    return this.getRoom(roomCode).getPlayer(playerId);
  }

  removeRoom(roomCode) {
    return this.rooms.delete(roomCode);
  }
}

module.exports = { PowerUpRooms, POWER_UPS };

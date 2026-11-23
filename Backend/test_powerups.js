"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { PowerUpManager, POWER_UPS } = require("./powerups");

function room(random = () => 0.99) {
  const engine = new PowerUpManager(random);
  engine.addPlayer("alice");
  engine.addPlayer("bob");
  engine.addPlayer("charlie");
  return engine;
}

test("2x multiplier only applies once, to the next question", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER);
  const result = engine.activatePowerUp("alice");
  assert.equal(result.multiplier, 2);
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("alice", { correct: true, basePoints: 133 }).pointsEarned, 266);
  engine.endQuestion();
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("alice", { correct: true, basePoints: 133 }).pointsEarned, 133);
});

test("Wrong answer earns zero and consumes active multiplier", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER);
  engine.activatePowerUp("alice");
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("alice", { correct: false, basePoints: 150 }).pointsEarned, 0);
  assert.equal(engine.getPlayer("alice").nextMultiplier, 1);
});

test("Shield blocks the Blue Shell and is consumed", () => {
  const engine = room();
  engine.grantPowerUp("bob", POWER_UPS.SHIELD);
  engine.activatePowerUp("bob");
  engine.grantPowerUp("alice", POWER_UPS.BLUE_SHELL);
  const outcome = engine.activatePowerUp("alice", "bob");
  assert.equal(outcome.blocked, true);
  assert.equal(engine.getPlayer("bob").shieldRoundsLeft, 0);
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("bob", { correct: true, basePoints: 140 }).pointsEarned, 140);
});

test("Unshielded Blue Shell halves the next correct answer's points", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.BLUE_SHELL);
  assert.equal(engine.activatePowerUp("alice", "bob").blocked, false);
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("bob", { correct: true, basePoints: 150 }).pointsEarned, 75);
  engine.endQuestion();
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("bob", { correct: true, basePoints: 150 }).pointsEarned, 150);
});

test("Shield expires after two completed questions", () => {
  const engine = room();
  engine.grantPowerUp("bob", POWER_UPS.SHIELD);
  engine.activatePowerUp("bob");
  engine.beginQuestion(); engine.endQuestion();
  assert.equal(engine.getPlayer("bob").shieldRoundsLeft, 1);
  engine.beginQuestion(); engine.endQuestion();
  assert.equal(engine.getPlayer("bob").shieldRoundsLeft, 0);
});

test("Multiple active effects multiply together", () => {
  const engine = room();
  engine.grantPowerUp("bob", POWER_UPS.MULTIPLIER);
  engine.activatePowerUp("bob"); // 2x
  engine.grantPowerUp("alice", POWER_UPS.BLUE_SHELL);
  engine.activatePowerUp("alice", "bob"); // 0.5x
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("bob", { correct: true, basePoints: 133 }).pointsEarned, 133);
});

test("Inventory is limited to one unused power-up", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.SHIELD);
  assert.throws(() => engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER), /Inventory is full/);
});

test("Cannot attack self or spam same target in one intermission", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.BLUE_SHELL);
  assert.throws(() => engine.activatePowerUp("alice", "alice"), /different player/);
  engine.activatePowerUp("alice", "bob");
  engine.grantPowerUp("charlie", POWER_UPS.BLUE_SHELL);
  assert.throws(() => engine.activatePowerUp("charlie", "bob"), /already been attacked/);
});

test("Cannot activate in the middle of a timed question", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER);
  engine.beginQuestion();
  assert.throws(() => engine.activatePowerUp("alice"), /between questions/);
});

test("Cannot submit two scores for one question", () => {
  const engine = room();
  engine.beginQuestion();
  engine.scoreAnswer("alice", { correct: true, basePoints: 150 });
  assert.throws(() => engine.scoreAnswer("alice", { correct: true, basePoints: 150 }), /already answered/);
});

test("End-of-question cleanup consumes effects even when player does not answer", () => {
  const engine = room();
  engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER);
  engine.activatePowerUp("alice");
  engine.beginQuestion(); engine.endQuestion();
  engine.beginQuestion();
  assert.equal(engine.scoreAnswer("alice", { correct: true, basePoints: 100 }).pointsEarned, 100);
});

test("Independent managers keep room scores separate", () => {
  const a = room();
  const b = room();
  a.beginQuestion();
  a.scoreAnswer("alice", { correct: true, basePoints: 125 });
  assert.equal(a.getPlayer("alice").score, 125);
  assert.equal(b.getPlayer("alice").score, 0);
});

test("Leaderboard returns top five descending", () => {
  const engine = room();
  engine.beginQuestion();
  engine.scoreAnswer("alice", { correct: true, basePoints: 120 });
  engine.scoreAnswer("bob", { correct: true, basePoints: 150 });
  assert.deepEqual(engine.getLeaderboard(), [
    { id: "bob", score: 150 }, { id: "alice", score: 120 }, { id: "charlie", score: 0 }
  ]);
});


test("1x random multiplier still counts as pending and cannot be rerolled", () => {
  const engine = room(() => 0.3); // 1x roll.
  engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER);
  assert.equal(engine.activatePowerUp("alice").multiplier, 1);
  engine.grantPowerUp("alice", POWER_UPS.MULTIPLIER);
  assert.throws(() => engine.activatePowerUp("alice"), /already pending/);
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { PowerUpRooms, POWER_UPS } = require("./powerupRooms");

test("room state is isolated", () => {
  const rooms = new PowerUpRooms(() => 0);
  rooms.createRoom("123456");
  rooms.createRoom("654321");
  rooms.addPlayer("123456", "Alice");
  rooms.addPlayer("654321", "Alice");
  rooms.beginRegularQuestion("123456");
  rooms.scoreRegularAnswer("123456", "Alice", true, 100);
  rooms.endRegularQuestion("123456");
  assert.equal(rooms.playerState("123456", "Alice").score, 100);
  assert.equal(rooms.playerState("654321", "Alice").score, 0);
});

test("correct bonus can award an item that is activated next intermission", () => {
  const rooms = new PowerUpRooms(() => 0);
  rooms.createRoom("123456");
  rooms.addPlayer("123456", "Alice");
  assert.equal(rooms.grantRandomBonus("123456", "Alice").awarded, POWER_UPS.MULTIPLIER);
  assert.equal(rooms.grantRandomBonus("123456", "Alice").reason, "inventory_full");
  assert.equal(rooms.activate("123456", "Alice").multiplier, 0.5);
  rooms.beginRegularQuestion("123456");
  assert.equal(rooms.scoreRegularAnswer("123456", "Alice", true, 100).pointsEarned, 50);
  rooms.endRegularQuestion("123456");
});

test("shield blocks blue shell from another player", () => {
  let draws = [0.5, 0.99]; // award shield, then award blue shell
  const rooms = new PowerUpRooms(() => draws.shift());
  rooms.createRoom("123456");
  rooms.addPlayer("123456", "Alice");
  rooms.addPlayer("123456", "Bob");
  assert.equal(rooms.grantRandomBonus("123456", "Alice").awarded, POWER_UPS.SHIELD);
  rooms.activate("123456", "Alice");
  assert.equal(rooms.grantRandomBonus("123456", "Bob").awarded, POWER_UPS.BLUE_SHELL);
  assert.equal(rooms.activate("123456", "Bob", "Alice").blocked, true);
  rooms.beginRegularQuestion("123456");
  assert.equal(rooms.scoreRegularAnswer("123456", "Alice", true, 100).pointsEarned, 100);
});

test("a duplicate answer is rejected", () => {
  const rooms = new PowerUpRooms();
  rooms.createRoom("123456");
  rooms.addPlayer("123456", "Alice");
  rooms.beginRegularQuestion("123456");
  rooms.scoreRegularAnswer("123456", "Alice", true, 100);
  assert.throws(() => rooms.scoreRegularAnswer("123456", "Alice", true, 100), /already answered/);
});

test("cannot activate items during a regular question", () => {
  const rooms = new PowerUpRooms(() => 0.5);
  rooms.createRoom("123456");
  rooms.addPlayer("123456", "Alice");
  rooms.grantRandomBonus("123456", "Alice");
  rooms.beginRegularQuestion("123456");
  assert.throws(() => rooms.activate("123456", "Alice"), /between questions/);
});

test("room cleanup removes its power-up state", () => {
  const rooms = new PowerUpRooms();
  rooms.createRoom("123456");
  assert.equal(rooms.removeRoom("123456"), true);
  assert.throws(() => rooms.getRoom("123456"), /Unknown room/);
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { PowerUpRooms } = require("../powerupRooms");

test("rooms keep separate inventories and clear departed players", () => {
    const rooms = new PowerUpRooms(() => 0.7); // BLUE_SHELL
    rooms.createRoom("111111");
    rooms.createRoom("222222");
    rooms.addPlayer("111111", "Alice");
    rooms.addPlayer("222222", "Alice");
    assert.equal(rooms.grantRandomBonus("111111", "Alice").awarded, "BLUE_SHELL");
    assert.equal(rooms.playerState("222222", "Alice").inventory, null);
    assert.equal(rooms.removePlayer("111111", "Alice"), true);
    rooms.addPlayer("111111", "Alice");
    assert.equal(rooms.playerState("111111", "Alice").inventory, null);
    assert.equal(rooms.removeRoom("111111"), true);
});

"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { PowerUpRooms } = require("../powerupRooms");

function makeRoom(random = () => 0.99) {
    const rooms = new PowerUpRooms(random);
    rooms.createRoom("room");
    for (const id of ["alice", "bob", "charlie"]) rooms.addPlayer("room", id);
    return { rooms, manager: rooms.getRoom("room") };
}

test("multiplier modifies server-computed base points and is consumed", () => {
    const { rooms, manager } = makeRoom(() => 0.99);
    manager.grantPowerUp("alice", "MULTIPLIER");
    assert.equal(rooms.activate("room", "alice").multiplier, 2);
    rooms.beginRegularQuestion("room");
    assert.equal(rooms.scoreRegularAnswer("room", "alice", true, 133).pointsEarned, 266);
    rooms.endRegularQuestion("room");
    rooms.beginRegularQuestion("room");
    assert.equal(rooms.scoreRegularAnswer("room", "alice", true, 133).pointsEarned, 133);
    rooms.endRegularQuestion("room");
});

test("shield consumes blue shell without affecting points", () => {
    const { rooms, manager } = makeRoom();
    manager.grantPowerUp("bob", "SHIELD");
    rooms.activate("room", "bob");
    manager.grantPowerUp("alice", "BLUE_SHELL");
    assert.equal(rooms.activate("room", "alice", "bob").blocked, true);
    rooms.beginRegularQuestion("room");
    assert.equal(rooms.scoreRegularAnswer("room", "bob", true, 150).pointsEarned, 150);
    rooms.endRegularQuestion("room");
});

test("unblocked shell reduces only target's next regular question", () => {
    const { rooms, manager } = makeRoom();
    manager.grantPowerUp("alice", "BLUE_SHELL");
    assert.equal(rooms.activate("room", "alice", "bob").blocked, false);
    rooms.beginRegularQuestion("room");
    assert.equal(rooms.scoreRegularAnswer("room", "bob", true, 150).pointsEarned, 75);
    assert.equal(rooms.scoreRegularAnswer("room", "charlie", true, 150).pointsEarned, 150);
    rooms.endRegularQuestion("room");
    rooms.beginRegularQuestion("room");
    assert.equal(rooms.scoreRegularAnswer("room", "bob", true, 150).pointsEarned, 150);
    rooms.endRegularQuestion("room");
});

test("cannot activate during a regular question or hit self", () => {
    const { rooms, manager } = makeRoom();
    manager.grantPowerUp("alice", "BLUE_SHELL");
    assert.throws(() => rooms.activate("room", "alice", "alice"), /different player/);
    rooms.beginRegularQuestion("room");
    assert.throws(() => rooms.activate("room", "alice", "bob"), /between questions/);
    rooms.endRegularQuestion("room");
    assert.equal(manager.getPlayer("alice").inventory, "BLUE_SHELL");
});

test("unanswered players lose their one-question effects at round end", () => {
    const { rooms, manager } = makeRoom();
    manager.grantPowerUp("alice", "MULTIPLIER");
    rooms.activate("room", "alice");
    rooms.beginRegularQuestion("room");
    rooms.endRegularQuestion("room");
    assert.equal(manager.getPlayer("alice").multiplierQueued, false);
});

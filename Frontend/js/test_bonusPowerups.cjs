"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { BonusPowerups, POWER_UPS } = require("./bonusPowerups.js");

test("one of three game-defined power-ups awarded", () => {
    const picks = [0, 1 / 3, 2 / 3];
    for (let i = 0; i < picks.length; i++) {
        const preview = new BonusPowerups(() => picks[i]);
        assert.equal(preview.award().awarded, POWER_UPS[i]);
    }
});

test("a full inventory prevents a second award", () => {
    const preview = new BonusPowerups(() => 0.1);
    assert.deepEqual(preview.award(), { awarded: "MULTIPLIER" });
    assert.deepEqual(preview.award(), { awarded: null, reason: "inventory_full" });
    assert.equal(preview.inventory, "MULTIPLIER");
});

test("different players can have separate preview inventories", () => {
    const alice = new BonusPowerups(() => 0.2);
    const bob = new BonusPowerups(() => 0.9);
    alice.award(); bob.award();
    assert.equal(alice.inventory, "MULTIPLIER");
    assert.equal(bob.inventory, "BLUE_SHELL");
});

test("a random generator outside [0,1) is rejected", () => {
    for (const bad of [-0.01, 1, NaN, Infinity]) {
        assert.throws(() => new BonusPowerups(() => bad).award(), /Random generator/);
    }
});

test("labels exist for all three power-ups", () => {
    const preview = new BonusPowerups();
    for (const type of POWER_UPS) assert.notEqual(preview.displayName(type), "Unknown power-up");
});

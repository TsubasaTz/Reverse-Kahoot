"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { BonusPowerups } = require("./bonusPowerups.js");

test("multiplayer inventory is controlled by server state", () => {
    const inventory = new BonusPowerups(() => 0);
    inventory.syncInventory("SHIELD");
    assert.equal(inventory.inventory, "SHIELD");
    inventory.syncInventory("BLUE_SHELL");
    assert.equal(inventory.inventory, "BLUE_SHELL");
    inventory.syncInventory(null);
    assert.equal(inventory.inventory, null);
});

test("invalid server inventory cannot be displayed", () => {
    const inventory = new BonusPowerups();
    assert.throws(() => inventory.syncInventory("UNKNOWN"), /Unknown power-up/);
    assert.equal(inventory.inventory, null);
});

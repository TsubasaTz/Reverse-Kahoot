"use strict";

// Browser inventory display: the real multiplayer server awards items.
// The legacy award() method is retained for earlier standalone tests,
// but gameplay.js must display inventory received from game-state.
(function (root) {
    const POWER_UPS = Object.freeze(["MULTIPLIER", "SHIELD", "BLUE_SHELL"]);
    const DETAILS = Object.freeze({
        MULTIPLIER: Object.freeze({
            name: "✖️ Multiplier",
            description: "Changes the points you earn on your next correct answer."
        }),
        SHIELD: Object.freeze({
            name: "🛡️ Point Deduction Shield",
            description: "Blocks the next Blue Shell sent your way."
        }),
        BLUE_SHELL: Object.freeze({
            name: "🐚 Blue Shell",
            description: "Choose another player to halve their next regular question's points."
        })
    });

    class BonusPowerups {
        constructor(random = Math.random) {
            if (typeof random !== "function") throw new TypeError("random must be a function");
            this.random = random;
            this.inventory = null;
        }

        award() {
            // A player may hold only one unused power-up.
            if (this.inventory !== null) {
                return { awarded: null, reason: "inventory_full" };
            }

            const sample = this.random();
            if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
                throw new Error("Random generator must return a value in [0, 1)");
            }

            this.inventory = POWER_UPS[Math.floor(sample * POWER_UPS.length)];
            this.render();
            return { awarded: this.inventory };
        }

        displayName(type) {
            return DETAILS[type]?.name || "Unknown power-up";
        }

        // Synchronize the inventory received from the server (also on reconnect).
        syncInventory(type) {
            if (type !== null && !POWER_UPS.includes(type)) {
                throw new Error("Unknown power-up type from server");
            }
            this.inventory = type;
            this.render();
        }

        render() {
            if (typeof document === "undefined") return;
            const nameElement = document.getElementById("powerup-name");
            const descriptionElement = document.getElementById("powerup-description");
            const panel = document.getElementById("powerup-panel");
            if (!nameElement || !descriptionElement || !panel) return;

            if (this.inventory === null) {
                nameElement.textContent = "None yet";
                descriptionElement.textContent = "Answer a bonus question correctly to earn an item.";
                panel.classList.remove("has-item");
                return;
            }

            const item = DETAILS[this.inventory];
            nameElement.textContent = item.name;
            descriptionElement.textContent = item.description;
            panel.classList.add("has-item");
        }
    }

    // Browser script (loaded before gameplay.js).
    if (typeof document !== "undefined") {
        root.bonusPowerups = new BonusPowerups();
        root.bonusPowerups.render();
    }
    // Node's built-in test runner can test the same core module.
    if (typeof module !== "undefined" && module.exports) {
        module.exports = { BonusPowerups, POWER_UPS };
    }
})(typeof window !== "undefined" ? window : globalThis);

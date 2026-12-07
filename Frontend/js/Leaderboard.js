const MAX_LEADERBOARD_SIZE = 5;

// Match Python's casefold() when comparing player names.
function fold_name(name) {
    return Array.from(name, letter => {
        if (letter === "ı") return letter;
        if (letter === "ẞ") return "ss";
        if (/\p{Script=Cherokee}/u.test(letter)) return letter.toUpperCase();
        return letter.toUpperCase().toLowerCase();
    }).join("");
}

// Compare strings in Unicode code-point order, as Python does.
function compare_text(left, right) {
    const a = Array.from(left);
    const b = Array.from(right);
    const length = Math.min(a.length, b.length);

    for (let i = 0; i < length; i++) {
        if (a[i] !== b[i]) {
            return a[i].codePointAt(0) - b[i].codePointAt(0);
        }
    }
    return a.length - b.length;
}

function get_top_five(players) {
    const entries = [];
    const records = players instanceof Map
        ? players.entries()
        : Object.entries(players);

    for (const [player_id, player] of records) {
        entries.push({
            player_id,
            name: String(Object.hasOwn(player, "name") ? player.name : player_id),
            points: Object.hasOwn(player, "points") ? player.points : 0
        });
    }

    entries.sort((a, b) => {
        const by_score = b.points - a.points;
        if (by_score !== 0) return by_score;

        const by_name = compare_text(fold_name(a.name), fold_name(b.name));
        if (by_name !== 0) return by_name;

        return compare_text(String(a.player_id), String(b.player_id));
    });

    return entries.slice(0, MAX_LEADERBOARD_SIZE);
}

function print_top_five(players) {
    const standings = get_top_five(players);
    console.log("Leaderboard - Top 5");

    if (standings.length === 0) {
        console.log("No players have scores yet");
        return;
    }

    standings.forEach((entry, index) => {
        console.log(`${index + 1}. ${entry.name} - ${entry.points} points`);
    });
}

export {
    MAX_LEADERBOARD_SIZE,
    fold_name,
    compare_text,
    get_top_five,
    print_top_five
};
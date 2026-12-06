const players = new Map();

function add_player(playerId, name = playerId, points = 0) {
    if (!players.has(playerId)) {
        players.set(playerId, {
            name: String(name),
            points: Number(points) || 0,
            multiplier: 1
        });
    } else {
        const player = players.get(playerId);
        player.name = String(name);
        player.points = Number(points) || 0;
    }
}

function award_points(
    scoreMap,
    playerId,
    isCorrect,
    secondsLeft,
    totalSeconds,
    questionValue = 100
) {
    if (totalSeconds <= 0) {
        throw new RangeError("Total seconds need to be greater than zero.");
    }

    if (!isCorrect || secondsLeft < 0) {
        return 0;
    }

    const player = scoreMap.get(playerId);
    if (!player) {
        throw new Error(`Unknown player ID: ${playerId}`);
    }

    secondsLeft = Math.min(secondsLeft, totalSeconds);
    const basePoints = questionValue * player.multiplier;
    const timeBonus = (questionValue / totalSeconds) * secondsLeft;
    const pointsEarned = Math.trunc(basePoints + timeBonus);

    player.points += pointsEarned;
    return pointsEarned;
}

function load_final_scores(entries) {
    players.clear();

    entries.forEach((entry, index) => {
        const name = String(entry.name || `Player ${index + 1}`);
        add_player(`final-${index}`, name, entry.points);
    });
}

export { players, add_player, award_points, load_final_scores };
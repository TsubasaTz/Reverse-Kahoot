#Utilities for displaying the top 5 players
from typing import Any, Mapping

MAX_LEADERBOARD_SIZE = 5

def get_top_five(players: Mapping[Any, Mapping[str, Any]]) -> list[dict[str, Any]]:
    """Return the top 5 players from highest to lowest scores

    Each entry must contain the following:
    player_id
    name
    points

    If player record does not contain *name*:
        Use player ID as display name
    """

    entries = []
    for player_id, player in players.items():
        entries.append(
            {
                "player_id": player_id,
                "name": str(player.get("name", player_id)),
                "points": player.get("points", 0),
            }
        )

    entries.sort(
        key=lambda entry: (
            -entry["points"],
            entry["name"].casefold(),
            str(entry["player_id"]),
        )
    )
    return entries[:MAX_LEADERBOARD_SIZE]

def print_top_five(players: Mapping[Any, Mapping[str, Any]]) -> None:
    """Print top five players and their individual scores."""
    standings = get_top_five(players)
    print("Leaderboard - Top 5")
    if not standings:
        print("No players have scores yet")
        return
    
    for rank, entry in enumerate(standings, start=1):
        print(f"{rank}. {entry['name']} - {entry['points']} points")
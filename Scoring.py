players = {}

def add_player(player_id):
    #Create score entry if player is new
    if player_id not in players:
        players[player_id] = {
            "points": 0,
            "multiplier": 1
        }

def award_points(players, 
                 player_id, 
                 is_correct,
                 seconds_left,
                 total_seconds, 
                 question_value = 100):
    if total_seconds <= 0:
        raise ValueError("Total seconds need to be greater than zero.")

    #If player selects the incorrect answer or runs out of time:
    if not is_correct or seconds_left < 0:
        return 0

    #Remaining time cannot exceed the question's time limit
    seconds_left = min(seconds_left, total_seconds)

    players = players[player_id] 

    base_points = question_value * player["multiplier"]
    time_bonus = (question_value / total_seconds) * seconds_left

    #Remove decimal portion {Ex: 133.333... --> 133}
    points_earned = int(base_points + time_bonus)

    #Add points earned to player's total points
    player["points"] += points_earned

    return points_earned
    

    
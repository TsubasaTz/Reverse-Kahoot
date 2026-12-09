const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");
const { createQuestionRouter } = require("./question-routes");
const { getPool } = require("./db");
const { PowerUpRooms } = require("./powerupRooms");

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: "512kb" }));
app.use("/api", createQuestionRouter());
app.use(express.static(path.join(__dirname, "..", "Frontend"), { index: false }));

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const rooms = {};
const powerUpRooms = new PowerUpRooms();

function generateRoomCode() {
    let code;

    do {
        code = Math.floor(100000 + Math.random() * 900000).toString();
    } while (rooms[code]);

    return code;
}

function getPlayerList(room) {
    return room.players.map((player, index) => ({
        id: player.token,
        name: player.name,
        isHost: player.isHost
    }));
}

function getLeaderboard(room, limit = 5) {
    return [...room.scores.entries()]
        .map(([playerId, score]) => {
            const player = room.players.find(entry => entry.token === playerId);
            return {
                name: player?.name || "Unknown player",
                points: score
            };
        })
        .sort((left, right) => right.points - left.points || left.name.localeCompare(right.name))
        .slice(0, limit);
}

// Load the quiz chosen by the host once for the entire room.
async function loadGameQuestions(quizId) {
    const [rows] = await getPool().execute(`
        SELECT q.question_id, q.question_text, q.question_kind,
            COALESCE(q.time_seconds, z.default_time_seconds) AS time_seconds,
            o.option_id, o.option_text, o.is_correct
        FROM questions q
        JOIN quizzes z ON z.quiz_id = q.quiz_id
        LEFT JOIN answer_options o ON o.question_id = q.question_id
        WHERE q.quiz_id = ? AND z.is_published = 1
        ORDER BY q.question_order, o.option_order, o.option_id
    `, [quizId]);

    const loaded = new Map();

    for (const row of rows) {
        if (!loaded.has(row.question_id)) {
            loaded.set(row.question_id, {
                question: row.question_text,
                isBonus: row.question_kind === "BONUS",
                timeLimit: Number(row.time_seconds),
                answers: [],
                correctAnswer: -1,
                correctCount: 0
            });
        }

        const question = loaded.get(row.question_id);

        if (row.option_id != null) {
            if (Number(row.is_correct) === 1) {
                question.correctAnswer = question.answers.length;
                question.correctCount++;
            }

            question.answers.push(row.option_text);
        }
    }

    const all = [...loaded.values()];

    if (all.some(question =>
        question.answers.length < 2 ||
        question.answers.length > 4 ||
        question.correctCount !== 1 ||
        !Number.isInteger(question.timeLimit) ||
        question.timeLimit < 5 ||
        question.timeLimit > 300
    )) {
        throw new Error("A database question is invalid.");
    }

    all.forEach(question => delete question.correctCount);

    const regular = all.filter(question => !question.isBonus);
    const bonus = all.filter(question => question.isBonus);

    if (!regular.length) {
        throw new Error("The selected quiz has no published regular questions.");
    }

    return regular.flatMap((question, index) => {
        const sequence = [question];

        if ((index + 1) % 3 === 0 && bonus[(index + 1) / 3 - 1]) {
            sequence.push(bonus[(index + 1) / 3 - 1]);
        }

        return sequence;
    });
}

// Build a player's view without exposing the answer key during the question.
function getGameState(room, player) {
    const current = room.questions[room.questionIndex];

    const itemState = powerUpRooms.playerState(room.roomCode, player.token);
    const canActivate = room.phase === "feedback" &&
        room.questions.slice(room.questionIndex + 1).some(question => !question.isBonus);

    return {
        quizId: room.quizId,
        quizTitle: room.quizTitle,
        phase: room.phase,
        questionIndex: room.questionIndex,
        totalQuestions: room.questions.length,
        deadline: room.deadline,
        serverNow: Date.now(),
        submitted: room.answers.has(player.token),
        isCorrect: room.answers.get(player.token) ?? null,
        leaderboard: getLeaderboard(
            room,
            room.phase === "finished" ? 5 : room.players.length
        ),
        // Private to this player: never broadcast another player's inventory.
        powerUp: {
            inventory: itemState.inventory,
            shieldRoundsLeft: itemState.shieldRoundsLeft,
            multiplierQueued: itemState.multiplierQueued,
            nextMultiplier: itemState.multiplierQueued ? itemState.nextMultiplier : null,
            debuffNextQuestion: itemState.debuffNextQuestion,
            canActivate,
            targets: room.players
                .filter(other => other.token !== player.token)
                .map(other => ({ id: other.token, name: other.name }))
        },

        question: current ? {
            question: current.question,
            answers: current.answers,
            isBonus: current.isBonus,
            timeLimit: current.timeLimit
        } : null,

        correctAnswer: room.phase === "feedback"
            ? current.correctAnswer
            : null
    };
}

function sendGameState(room) {
    room.players.forEach(player => {
        if (player.socketId) {
            io.to(player.socketId).emit("game-state", getGameState(room, player));
        }
    });
}

function everyoneAnswered(room) {
    return room.players.length > 0 &&
        room.players.every(player => room.answers.has(player.token));
}

function startQuestion(room) {
    clearTimeout(room.gameTimeout);
    room.answers = new Map();

    const question = room.questions[room.questionIndex];

    if (!question) {
        room.phase = "finished";
        room.deadline = null;
    } else {
        // Bonus questions award items; power-up effects are reserved for REGULAR questions.
        if (!question.isBonus) {
            powerUpRooms.beginRegularQuestion(room.roomCode);
        }
        room.phase = "question";
        room.deadline = Date.now() + question.timeLimit * 1000;

        room.gameTimeout = setTimeout(() => {
            endQuestion(room);
        }, question.timeLimit * 1000);
    }

    sendGameState(room);
}

function endQuestion(room) {
    if (room.phase !== "question") return;

    clearTimeout(room.gameTimeout);
    const completed = room.questions[room.questionIndex];
    if (!completed.isBonus) {
        // Consumes queued effects for unanswered players and advances shield duration.
        powerUpRooms.endRegularQuestion(room.roomCode);
    }
    room.phase = "feedback";
    sendGameState(room);

    // Leave time to activate items and choose a Blue Shell target between rounds.
    room.gameTimeout = setTimeout(() => {
        room.questionIndex++;
        startQuestion(room);
    }, completed.isBonus ? 12000 : 8000);
}

app.get("/", (req, res) => {
    res.send("Reverse Kahoot server is running!");
});

io.on("connection", socket => {
    socket.on("create room", async (data, callback) => {
        // Older clients send only an acknowledgement callback.
        if (typeof data === "function") {
            callback = data;
            data = null;
        }
        if (typeof callback !== "function") return;
        const quizId = data?.quizId;
        if (!Number.isSafeInteger(quizId) || quizId < 1) {
            return callback({ ok: false, message: "Choose a quiz before creating a room." });
        }

        let quiz;
        try {
            const [quizzes] = await getPool().execute(`
                SELECT z.quiz_id, z.title FROM quizzes z
                WHERE z.quiz_id = ? AND z.is_published = 1
                    AND EXISTS (
                        SELECT 1 FROM questions q
                        WHERE q.quiz_id = z.quiz_id AND q.question_kind = 'NORMAL'
                    )
            `, [quizId]);
            quiz = quizzes[0];
        } catch (error) {
            console.error("Could not select quiz:", error.code || error.message);
            return callback({ ok: false, message: "Could not load the selected quiz. Please try again." });
        }
        if (!quiz) {
            return callback({ ok: false, message: "That quiz is unavailable or has no regular questions. Choose another quiz." });
        }

        const roomCode = generateRoomCode();
        const hostToken = require("crypto").randomUUID();

        powerUpRooms.createRoom(roomCode);
        rooms[roomCode] = {
            roomCode,
            hostToken,
            quizId: Number(quiz.quiz_id),
            quizTitle: quiz.title,
            players: [],
            started: false,
            starting: false,
            phase: "lobby",
            questions: [],
            questionIndex: 0,
            answers: new Map(),
            scores: new Map(),
            deadline: null,
            gameTimeout: null
        };

        callback({ ok: true, roomCode, hostToken, quizId: Number(quiz.quiz_id), quizTitle: quiz.title });
    });

    socket.on("join-room", (data, callback) => {
        const roomCode = String(data.roomCode || "").trim();
        const room = rooms[roomCode];

        if (!room) {
            return callback({ ok: false, message: "Room not found." });
        }

        if (typeof data.playerToken !== "string" || !data.playerToken) {
            return callback({
                ok: false,
                message: "Missing player session."
            });
        }

        if (socket.data.roomCode && socket.data.roomCode !== roomCode) {
            return callback({
                ok: false,
                message: "Reload before joining another room."
            });
        }

        const isHost = data.hostToken === room.hostToken;

        if (data.hostToken && !isHost) {
            return callback({
                ok: false,
                message: "Invalid host session."
            });
        }

        let player = room.players.find(
            player => player.token === data.playerToken
        );

        // Existing players may reconnect after the game starts.
        if (!player && (room.started || room.starting)) {
            return callback({
                ok: false,
                message: "This game has already started."
            });
        }

        if (player && player.isHost !== isHost) {
            return callback({
                ok: false,
                message: "Invalid player session."
            });
        }

        if (!player) {
            player = {
                token: data.playerToken,
                name: `Player ${room.players.length + 1}`,
                isHost
            };

            room.players.push(player);
            room.scores.set(player.token, 0);
            powerUpRooms.addPlayer(roomCode, player.token);
        }

        clearTimeout(player.removalTimeout);
        player.socketId = socket.id;

        socket.data.roomCode = roomCode;
        socket.data.playerToken = player.token;
        socket.join(roomCode);

        callback({
            ok: true,
            roomCode,
            quizId: room.quizId,
            quizTitle: room.quizTitle,
            players: getPlayerList(room),
            isHost: player.isHost,
            gameState: room.started ? getGameState(room, player) : null
        });

        if (!room.started) {
            io.to(roomCode).emit("lobby updated", {
                roomCode,
                players: getPlayerList(room)
            });
        }
    });

    socket.on("start game", async (data, callback) => {
        const roomCode = String(data.roomCode || "").trim();
        const room = rooms[roomCode];

        if (!room) {
            return callback({ ok: false, message: "Room not found." });
        }

        const host = room.players.find(player => player.socketId === socket.id && player.isHost);

        if (!host) {
            return callback({
                ok: false,
                message: "Only the host can start the game."
            });
        }

        if (room.started || room.starting) {
            return callback({
                ok: false,
                message: "The game is already starting or started."
            });
        }

        room.starting = true;

        try {
            const questions = await loadGameQuestions(room.quizId);

            if (rooms[roomCode] !== room) {
                return callback({
                    ok: false,
                    message: "Room expired."
                });
            }

            room.questions = questions;
            room.started = true;

            startQuestion(room);
            io.to(roomCode).emit("game-started");

            callback({ ok: true });
        } catch (error) {
            console.error("Could not start quiz:", error.code || error.message);

            callback({
                ok: false,
                message: "Could not load the quiz. Check the database connection and published questions."
            });
        } finally {
            room.starting = false;
        }
    });

    socket.on("submit-answer", (data, callback) => {
        const room = rooms[socket.data.roomCode];
        const player = room?.players.find(player => player.socketId === socket.id);

        if (!player || room.phase !== "question") {
            return callback({
                ok: false,
                message: "Question is not accepting answers."
            });
        }

        if (Date.now() >= room.deadline) {
            endQuestion(room);
            return callback({ ok: false, message: "Time is up." });
        }

        if (data.questionIndex !== room.questionIndex || room.answers.has(player.token)) {
            return callback({
                ok: false,
                message: "Old or duplicate answer."
            });
        }

        const question = room.questions[room.questionIndex];

        if (!Number.isInteger(data.answerIndex) || data.answerIndex < 0 || data.answerIndex >= question.answers.length) {
            return callback({
                ok: false,
                message: "Invalid answer."
            });
        }

        const isCorrect = data.answerIndex === question.correctAnswer;
        room.answers.set(player.token, isCorrect);

        // Award only after the SERVER verifies a correct bonus answer.
        // Inventory remains one item max; grantRandomBonus safely returns
        // inventory_full when the player already holds an item.
        if (isCorrect && question.isBonus) {
            powerUpRooms.grantRandomBonus(room.roomCode, player.token);
        }

        let earned = 0;
        if (isCorrect) {
            const secondsLeft = Math.max(0, (room.deadline - Date.now()) / 1000);
            const basePoints = 100;
            const timeBonus = (basePoints / question.timeLimit) * secondsLeft;
            earned = Math.trunc(basePoints + timeBonus);
        }

        if (!question.isBonus) {
            // ONE authoritative scoreboard: the manager modifies the team's base score.
            // Also process wrong answers to consume one-question effects consistently.
            earned = powerUpRooms.scoreRegularAnswer(
                room.roomCode, player.token, isCorrect, earned
            ).pointsEarned;
        }
        if (earned > 0) {
            room.scores.set(player.token, (room.scores.get(player.token) || 0) + earned);
        }

        callback({ ok: true });

        if (everyoneAnswered(room)) {
            endQuestion(room);
        } else {
            sendGameState(room);
        }
    });

    socket.on("activate-powerup", (data, callback) => {
        if (typeof callback !== "function") return;
        const room = rooms[socket.data.roomCode];
        const player = room?.players.find(entry => entry.socketId === socket.id);

        if (!player || room.phase !== "feedback") {
            return callback({ ok: false, message: "Activate between questions, while connected to your room." });
        }
        if (!room.questions.slice(room.questionIndex + 1).some(q => !q.isBonus)) {
            return callback({ ok: false, message: "There are no regular questions left for this item." });
        }

        const targetId = typeof data?.targetId === "string" ? data.targetId : null;
        try {
            // Never accept actor or room IDs from client input; use socket ownership.
            const outcome = powerUpRooms.activate(room.roomCode, player.token, targetId);
            callback({ ok: true, outcome });
            sendGameState(room);
        } catch (error) {
            callback({ ok: false, message: error.message });
        }
    });

    socket.on("disconnect", () => {
        const roomCode = socket.data.roomCode;
        const room = rooms[roomCode];
        const player = room?.players.find(player => player.socketId === socket.id);

        if (!player) return;

        player.socketId = null;

        // Preserve the player while their browser changes pages.
        player.removalTimeout = setTimeout(() => {
            if (player.socketId || rooms[roomCode] !== room) return;

            room.players = room.players.filter(p => p !== player);
            room.answers.delete(player.token);
            powerUpRooms.removePlayer(roomCode, player.token);

            if (!room.players.length) {
                clearTimeout(room.gameTimeout);
                powerUpRooms.removeRoom(roomCode);
                delete rooms[roomCode];
            } else if (!room.started) {
                io.to(roomCode).emit("lobby updated", {
                    roomCode,
                    players: getPlayerList(room)
                });
            } else if (
                room.phase === "question" &&
                everyoneAnswered(room)
            ) {
                endQuestion(room);
            } else {
                sendGameState(room);
            }
        }, 15000);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Reverse Kahoot server running on port ${PORT}`);
});

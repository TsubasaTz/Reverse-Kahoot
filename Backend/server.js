
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");
const { createQuestionRouter } = require("./question-routes");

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

function generateRoomCode() {
    let code;

    do {
        code = Math.floor(100000 + Math.random() * 900000).toString();
    } while (rooms[code]);

    return code;
}

function getPlayerList(room) {
    return room.players.map((player, index) => ({
        id: player.id,
        name: `Player ${index + 1}`,
        isHost: player.isHost
    }));
}

app.get("/", (req, res) => {
    res.send("Reverse Kahoot server is running!");
});

io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    socket.on("create room", (callback) => {
        const roomCode = generateRoomCode();
        const hostToken = Math.random().toString(36).slice(2) +
                          Math.random().toString(36).slice(2);

        rooms[roomCode] = {
            hostToken,
            players: [],
            started: false,
            hostSocketId: null
        };

        console.log("Room created:", roomCode);

        callback({
            ok: true,
            roomCode,
            hostToken
        });
    });

    socket.on("join-room", (data, callback) => {
        const roomCode = String(data.roomCode || "").trim();
        const room = rooms[roomCode];

        if (!room) {
            return callback({ ok: false, message: "Room not found." });
        }

        if (room.started) {
            return callback({ ok: false, message: "This game has already started." });
        }

        const isHost = data.hostToken === room.hostToken;

        if (data.hostToken && !isHost) {
            return callback({ ok: false, message: "Invalid host session." });
        }

        let player = room.players.find(
            p => p.token === data.playerToken
        );

        if (!player) {
            player = {
                id: data.playerToken,
                token: data.playerToken,
                socketId: socket.id,
                isHost
            };

            room.players.push(player);
        } else {
            player.socketId = socket.id;
        }

        if (isHost) {
            room.hostSocketId = socket.id;
        }

        socket.data.roomCode = roomCode;
        socket.data.playerToken = data.playerToken;

        socket.join(roomCode);

        const players = getPlayerList(room);

        io.to(roomCode).emit("lobby updated", {
            roomCode,
            players,
            isHost: false
        });

        callback({
            ok: true,
            roomCode,
            players,
            isHost
        });

        console.log(`${player.id} joined room ${roomCode}`);
    });

    socket.on("start game", (data, callback) => {
        const roomCode = String(data.roomCode || "").trim();
        const room = rooms[roomCode];

        if (!room) {
            return callback({ ok: false, message: "Room not found." });
        }

        if (socket.id !== room.hostSocketId) {
            return callback({ ok: false, message: "Only the host can start the game." });
        }

        if (room.started) {
            return callback({ ok: false, message: "The game has already started." });
        }

        room.started = true;

        io.to(roomCode).emit("game-started");

        callback({ ok: true });

        console.log("Game started in room:", roomCode);
    });

    socket.on("disconnect", () => {
        const roomCode = socket.data.roomCode;

        if (roomCode && rooms[roomCode]) {
            const room = rooms[roomCode];

            room.players = room.players.filter(
                player => player.socketId !== socket.id
            );

            if (room.hostSocketId === socket.id) {
                room.hostSocketId = null;
            }

            io.to(roomCode).emit("lobby updated", {
                roomCode,
                players: getPlayerList(room)
            });

            if (room.players.length === 0) {
                delete rooms[roomCode];
                console.log("Deleted empty room:", roomCode);
            }
        }

        console.log("Player disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Reverse Kahoot server running on port ${PORT}`);
});

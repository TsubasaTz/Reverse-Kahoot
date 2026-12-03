(() => {
    const socket = window.socket;
    const createRoomButton = document.getElementById("create-room-button");
    const statusMessage = document.getElementById("status-message");

    function createRoom() {
        statusMessage.textContent = "Creating room...";
        console.log("Sending create room event...");

        socket.timeout(10000).emit("create room", (error, response) => {
            if (error) {
                console.error("Create room timed out:", error);
                statusMessage.textContent = "Server did not respond. Please try again.";
                createRoomButton.disabled = false;
                return;
            }

            console.log("Create room response:", response);

            if (!response || !response.ok) {
                console.error("Room creation failed:", response);
                statusMessage.textContent =
                    response?.message || "Could not create room. Please try again.";
                createRoomButton.disabled = false;
                return;
            }

            console.log("Room created successfully:", response.roomCode);

            sessionStorage.setItem("roomCode", response.roomCode);
            sessionStorage.setItem("hostToken", response.hostToken);
            sessionStorage.setItem("isHost", "true");

            window.location.href = "lobby.html";
        });
    }

    createRoomButton.addEventListener("click", () => {
        if (!socket) {
            console.error("window.socket is undefined.");
            statusMessage.textContent = "Could not connect to the room server.";
            return;
        }

        createRoomButton.disabled = true;

        if (socket.connected) {
            createRoom();
            return;
        }

        statusMessage.textContent = "Connecting to server...";

        let connectionTimeout;

        const cleanup = () => {
            clearTimeout(connectionTimeout);
            socket.off("connect", handleConnect);
            socket.off("connect_error", handleConnectionError);
        };

        const handleConnect = () => {
            cleanup();
            console.log("Connected. Now creating room...");
            createRoom();
        };

        const handleConnectionError = (error) => {
            cleanup();
            console.error("Socket connection error:", error);

            statusMessage.textContent =
                "Could not connect to the room server. Please try again.";

            createRoomButton.disabled = false;
        };

        socket.once("connect", handleConnect);
        socket.once("connect_error", handleConnectionError);

        connectionTimeout = setTimeout(() => {
            handleConnectionError(new Error("Connection timed out"));
        }, 10000);

        socket.connect();
    });
})();
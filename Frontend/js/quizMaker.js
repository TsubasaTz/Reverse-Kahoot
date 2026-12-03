(() => {
    const socket = window.socket;
    const createRoomButton = document.getElementById("create-room-button");
    const statusMessage = document.getElementById("status-message");

    function createRoom() {
        statusMessage.textContent = "Creating room...";

        socket.timeout(10000).emit("create room", (error, response) => {
            if (error || !response || !response.ok) {
                statusMessage.textContent = "Could not create room. Please try again.";
                createRoomButton.disabled = false;
                return;
            }

            sessionStorage.setItem("roomCode", response.roomCode);
            sessionStorage.setItem("hostToken", response.hostToken);
            sessionStorage.setItem("isHost", "true");
            window.location.href = "lobby.html";
        });
    }

    createRoomButton.addEventListener("click", () => {
        if (!socket) {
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
            createRoom();
        };
        const handleConnectionError = () => {
            cleanup();
            statusMessage.textContent =
                "Could not connect to the room server. Please try again.";
            createRoomButton.disabled = false;
        };

        socket.once("connect", handleConnect);
        socket.once("connect_error", handleConnectionError);
        connectionTimeout = setTimeout(handleConnectionError, 10000);
        socket.connect();
    });
})();

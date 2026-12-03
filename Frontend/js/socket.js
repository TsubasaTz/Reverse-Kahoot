(() => {
    const socket = io("https://cs4440--reverse-kahoot--dkjmpzy2sfbg.code.run");
    window.socket = socket;

    socket.on("connect_error", (error) => {
        console.error("Socket connection failed:", error.message);
    });
})();

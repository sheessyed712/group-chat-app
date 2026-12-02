export const registerPersonalChatHandlers=async(io,socket)=>{

    socket.on("join-room",(roomId)=>{
    if (!roomId) return;

        socket.join(roomId);
        console.log(`${socket.user.name} (${socket.id}) joined room: ${roomId}`);
    });
    socket.on("leave_room",(roomId)=>{
        if(!roomId) return ;
        socket.leave(roomId);
        console.log(`${socket.user.name} (${socket.id}) left room ${roomId}`);
        
    })
    socket.on("new_message", (data) => {
        const { roomId, message } = data || {};
        if (!roomId || !message || !message.trim()) return;

        const payload = {
        roomId,
        message: message.trim(),
        userId: socket.user.userId,
        senderName: socket.user.name,
        createdAt: new Date().toISOString()
        };

        io.to(roomId).emit("new_message", payload);
    });
}
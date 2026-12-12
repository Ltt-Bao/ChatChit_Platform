import {Server} from "socket.io";
import http from "http";
import express from "express";
import { socketAuthMiddleware } from "../middlewares/socketMiddleware.js";
import { getUserConversationsForSocketIo } from "../controllers/conversationController.js";
import User from "../models/User.js";

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL,
        credentials: true,
    }
});

io.use(socketAuthMiddleware);

const connectedUsers = new Map();

const visibleOnlineUsers = () => Array.from(connectedUsers)
    .filter(([, presence]) => presence.showOnlineStatus === true)
    .map(([userId]) => userId);

export const refreshOnlineStatus = async (userId) => {
    const id = userId.toString();
    const presence = connectedUsers.get(id);
    if (!presence) return;

    const lookup = User.findById(id).select('showOnlineStatus').lean().exec();
    presence.lookup = lookup;
    try {
        const user = await lookup;
        const showOnlineStatus = !!user && user.showOnlineStatus !== false;
        if (connectedUsers.get(id) === presence && presence.lookup === lookup) {
            presence.showOnlineStatus = showOnlineStatus;
            io.to(id).emit('online-status-visibility-updated', { _id: id, showOnlineStatus });
            io.emit('online-users', visibleOnlineUsers());
        }
        return showOnlineStatus;
    } catch (error) {
        console.error('Lỗi khi đọc cài đặt hiển thị trạng thái online', error);
        if (connectedUsers.get(id) === presence && presence.lookup === lookup) {
            presence.showOnlineStatus = undefined;
            io.emit('online-users', visibleOnlineUsers());
        }
    }
};

io.on("connection", async (socket) => {
    const user = socket.user;
    const userId = user._id.toString();
    console.log(`${user.displayName} online với socket ${socket.id}`)

    const presence = connectedUsers.get(userId) ?? { connections: 0 };
    presence.connections += 1;
    connectedUsers.set(userId, presence);
    socket.join(userId);
    socket.emit('online-users', visibleOnlineUsers());
    if (presence.connections === 1) void refreshOnlineStatus(userId);

    socket.on("disconnect", () => {
        presence.connections -= 1;
        if (presence.connections === 0) {
            connectedUsers.delete(userId);
            if (presence.showOnlineStatus) io.emit('online-users', visibleOnlineUsers());
        }
        console.log(`socket disconnected: ${socket.id}`);
    });

    const conversationIds = await getUserConversationsForSocketIo(user._id);
    conversationIds.forEach((id) => {
        socket.join(id);
    })

    socket.on("join-conversation", async (conversationId) => {
        if (typeof conversationId !== "string") return;
        const allowedRooms = await getUserConversationsForSocketIo(user._id);
        if (allowedRooms.includes(conversationId)) socket.join(conversationId);
    })

    socket.on("leave-conversation", (conversationId) => {
        socket.leave(conversationId);
    })

});

export {io, app , server};

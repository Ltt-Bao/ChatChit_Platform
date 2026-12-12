import { create } from "zustand";
import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "./useAuthStore";
import type { SocketState } from "@/type/store";
import type { ProfileFields, User } from "@/type/user";
import { useChatStore } from "./useChatStore";
import { useFriendStore } from "./useFriendStore";
import { toast } from "sonner";

const baseUrl = import.meta.env.VITE_SOCKET_URL;

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  onlineUsers: [],
  connectSocket: () => {
    const accessToken = useAuthStore.getState().accessToken;
    const existingSocket = get().socket;

    if (existingSocket) return; //tránh tạo nhiều socket

    const socket: Socket = io(baseUrl, {
      auth: { token: accessToken },
      transports: ["websocket"],
    });

    set({ socket });

    let hasConnected = false;
    socket.on("connect", () => {
      console.log("Đã kết nối với socket");
      if (hasConnected) {
        void useFriendStore.getState().getFriend();
        void useChatStore.getState().fetchConversations();
      }
      hasConnected = true;
    });

    const updateParticipantName = ({ _id, displayName }: Pick<User, "_id" | "displayName">) => {
      useChatStore.setState(({ conversations }) => ({
        conversations: conversations.map((conversation) => ({
          ...conversation,
          participants: conversation.participants.map((participant) =>
            participant._id === _id ? { ...participant, displayName } : participant,
          ),
        })),
      }));
    };

    socket.on("participant-name-updated", updateParticipantName);
    socket.on("profile-updated", (profile: ProfileFields & Pick<User, "_id">) => {
      const { user, setUser } = useAuthStore.getState();
      if (user?._id === profile._id) {
        setUser({ ...user, ...profile });
      }
      useFriendStore.setState(({ friends }) => ({
        friends: friends.map((friend) => friend._id === profile._id ? { ...friend, ...profile } : friend),
      }));
      updateParticipantName(profile);
    });
    // online users
    socket.on("online-users", (userIds) => {
      set({ onlineUsers: userIds });
    });
    socket.on("online-status-visibility-updated", ({ _id, showOnlineStatus }: { _id: string; showOnlineStatus: boolean }) => {
      const { user, setUser } = useAuthStore.getState();
      if (user?._id === _id && user.showOnlineStatus !== showOnlineStatus) {
        setUser({ ...user, showOnlineStatus });
      }
    });
    socket.on("disconnect", () => set({ onlineUsers: [] }));
    //new message
    socket.on("new-message", ({ message, conversation, unreadCounts }) => {
      useChatStore.getState().addMessage(message);

      const lastMessage = {
        _id: conversation.lastMessage._id,
        content: conversation.lastMessage.content,
        createdAt: conversation.lastMessage.createdAt,
        sender: {
          _id: conversation.lastMessage.senderId,
          displayName: "",
          avatarUrl: null,
        },
      };

      const updatedConversation = {
        ...conversation,
        lastMessage,
        unreadCounts,
      };
      if (
        useChatStore.getState().activeConversationId === message.conversationId
      ) {
        useChatStore.getState().markAsSeen();
      }

      useChatStore.getState().updateConversation(updatedConversation);
    });

    //read message
    socket.on("read-message", ({ conversation, lastMessage }) => {
      const updated = {
        _id: conversation._id,
        lastMessage,
        lastMessageAt: conversation.lastMessageAt,
        unreadCounts: conversation.unreadCounts,
        seenBy: conversation.seenBy,
      };

      useChatStore.getState().updateConversation(updated);
    });

    // new group chat
    socket.on("new-group", (conversation) => {
      useChatStore.getState().addConvo(conversation);
      socket.emit("join-conversation", conversation._id);
    });

    // update conversation
    socket.on("update-conversation", (conversation) => {
      useChatStore.getState().updateConversation(conversation);
    });

    // removed from group
    socket.on("removed-from-group", ({ conversationId }) => {
      const { conversations, activeConversationId } = useChatStore.getState();
      const newConversations = conversations.filter(c => c._id !== conversationId);
      useChatStore.setState({ 
        conversations: newConversations,
        activeConversationId: activeConversationId === conversationId ? null : activeConversationId
      });
      socket.emit("leave-conversation", conversationId);
    });

    // deleted conversation
    socket.on("deleted-conversation", ({ conversationId }) => {
      const { conversations, activeConversationId } = useChatStore.getState();
      const newConversations = conversations.filter(c => c._id !== conversationId);
      useChatStore.setState({ 
        conversations: newConversations,
        activeConversationId: activeConversationId === conversationId ? null : activeConversationId
      });
    });

    // friend requests
    socket.on("new-friend-request", () => {
      useFriendStore.getState().setHasNewRequest(true);
      // Optional: automatically refresh the list if needed
      useFriendStore.getState().getAllFriendRequests();
    });

    socket.on("friend-request-accepted", ({ newFriend }) => {
      useFriendStore.setState((state) => ({
        friends: [...state.friends, newFriend]
      }));
      toast.success(`${newFriend.displayName} đã chấp nhận lời mời kết bạn!`);
    });
  },
  disconnectSocket: () => {
    const socket = get().socket;
    if (socket) {
      socket.disconnect();
      set({ socket: null });
    }
  },
}));

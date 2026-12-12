import { userService } from "@/services/userService";
import type { UserState } from "@/type/store";
import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";
import { toast } from "sonner";
import { useChatStore } from "./useChatStore";

export const useUserStore = create<UserState>(() => ({
  updateAvatarUrl: async (formData) => {
    try {
      const userId = useAuthStore.getState().user?._id;
      const data = await userService.uploadAvatar(formData);
      const { user, setUser } = useAuthStore.getState();

      if (user && user._id === userId) {
        setUser({
          ...user,
          avatarUrl: data.avatarUrl,
        });
        useChatStore.getState().fetchConversations();
      }
    } catch (error) {
      console.error("Lỗi khi updateAvatarUrl", error);
      toast.error("Update avatar không thành công!");
    }
  },
}));

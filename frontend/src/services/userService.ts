import api from "@/lib/axios";
import type { ProfileFields, User } from "@/type/user";

export const userService = {
  updateProfile: async (values: ProfileFields) => {
    const { data } = await api.patch<{ profile: ProfileFields & Pick<User, "_id"> }>("/users/me", values);
    return data.profile;
  },
  updateOnlineStatus: async (showOnlineStatus: boolean) => {
    const { data } = await api.patch<{ showOnlineStatus: boolean }>("/users/me/online-status", { showOnlineStatus });
    return data.showOnlineStatus;
  },
  uploadAvatar: async (formData: FormData) => {
    const res = await api.post("/users/uploadAvatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    if (res.status === 400) {
      throw new Error(res.data.message);
    }
    return res.data;
  },
  changePassword: async (oldPassword: string, newPassword: string) => {
    const res = await api.post("/users/changePassword", { oldPassword, newPassword });
    return res.data;
  },
};

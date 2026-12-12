import { Heart, Lock } from "lucide-react";
import { isAxiosError } from "axios";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { userService } from "@/services/userService";
import { useAuthStore } from "@/stores/useAuthStore";
import type { ProfileFields, User } from "@/type/user";

const EDITABLE_NAMES = [
  { key: "displayName", label: "Tên hiển thị" },
  { key: "username", label: "Tên người dùng" },
] as const;

const CONTACT_FIELDS = [
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Số điện thoại", type: "tel" },
] as const;

const PersonalInfoForm = ({ userInfo }: { userInfo: User }) => {
  const { register, handleSubmit, reset, setError, formState } = useForm<ProfileFields>({
    values: {
      displayName: userInfo.displayName,
      username: userInfo.username,
      bio: userInfo.bio ?? "",
    },
    resetOptions: { keepDirtyValues: true },
  });
  const { dirtyFields, errors, isDirty, isSubmitting } = formState;
  const hasChanges = isDirty && Object.keys(dirtyFields).length > 0;

  const saveProfile = async (values: ProfileFields) => {
    try {
      const profile = await userService.updateProfile(values);
      const { user, setUser } = useAuthStore.getState();
      if (user?._id === profile._id) {
        setUser({ ...user, ...profile });
      }
      reset({ displayName: profile.displayName, username: profile.username, bio: profile.bio });
      toast.success("Đã lưu thông tin cá nhân.");
    } catch (error) {
      const message = (isAxiosError<{ message?: string }>(error) && error.response?.data?.message)
        || "Không thể lưu thông tin cá nhân. Vui lòng thử lại.";
      setError("root", { message });
    }
  };

  return (
    <Card className="glass-strong border-border/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="size-5 text-primary" />
          Thông tin cá nhân
        </CardTitle>
        <CardDescription>
          Cập nhật chi tiết cá nhân và thông tin hồ sơ của bạn
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(saveProfile)}>
          <fieldset disabled={isSubmitting} className="min-w-0 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EDITABLE_NAMES.map(({ key, label }) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={key}>{label}</Label>
                  <Input
                    id={key}
                    required
                    aria-invalid={!!errors[key]}
                    aria-describedby={errors[key] ? `${key}-error` : undefined}
                    {...register(key, { validate: (value) => !!value.trim() || `Vui lòng nhập ${label.toLowerCase()}.` })}
                    className="glass-light border-border/30"
                  />
                  {errors[key] && <p id={`${key}-error`} className="text-sm text-destructive">{errors[key].message}</p>}
                </div>
              ))}
              {CONTACT_FIELDS.map(({ key, label, type }) => (
                <div
                  key={key}
                  className="space-y-2"
                >
                  <Label htmlFor={key}>{label}</Label>
                  <div className="relative">
                    <Input
                      id={key}
                      type={type}
                      value={userInfo[key] ?? ""}
                      readOnly
                      title="Chỉ đọc"
                      className="glass-light border-border/30 pr-9 text-muted-foreground"
                    />
                    <Lock
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Giới thiệu</Label>
              <Textarea
                id="bio"
                rows={3}
                maxLength={500}
                {...register("bio")}
                className="glass-light border-border/30 resize-none"
              />
            </div>

            {errors.root?.message && <p role="alert" className="text-sm text-destructive">{errors.root.message}</p>}
            <Button type="submit" disabled={!hasChanges || isSubmitting} className="w-full md:w-auto bg-gradient-primary hover:opacity-90 transition-opacity">
              {isSubmitting ? "Đang lưu…" : "Lưu thay đổi"}
            </Button>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
};

export default PersonalInfoForm;

import { Sun, Moon } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useThemeStore } from "@/stores/useThemeStore";
import { useState } from "react";
import { toast } from "sonner";
import { userService } from "@/services/userService";
import { useAuthStore } from "@/stores/useAuthStore";

const PreferencesForm = () => {
  const { isDark, toggleTheme } = useThemeStore();
  const user = useAuthStore((state) => state.user);
  const [savingOnlineStatus, setSavingOnlineStatus] = useState(false);

  const saveOnlineStatus = async (showOnlineStatus: boolean) => {
    if (!user || savingOnlineStatus) return;

    setSavingOnlineStatus(true);
    try {
      const savedStatus = await userService.updateOnlineStatus(showOnlineStatus);
      const { user: currentUser, setUser } = useAuthStore.getState();
      if (currentUser?._id === user._id && currentUser.showOnlineStatus !== savedStatus) {
        setUser({ ...currentUser, showOnlineStatus: savedStatus });
      }
    } catch {
      toast.error("Không thể lưu cài đặt hiển thị trạng thái online. Vui lòng thử lại.");
    } finally {
      setSavingOnlineStatus(false);
    }
  };

  return (
    <Card className="glass-strong border-border/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sun className="h-5 w-5 text-primary" />
          Tuỳ chỉnh ứng dụng
        </CardTitle>
        <CardDescription>Cá nhân hoá trải nghiệm trò chuyện của bạn</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Dark Mode */}
        <div className="flex items-center justify-between">
          <div>
            <Label
              htmlFor="theme-toggle"
              className="text-base font-medium"
            >
              Chế độ tối
            </Label>
            <p className="text-sm text-muted-foreground">
              Chuyển đổi giữa giao diện sáng và tối
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-muted-foreground" />
            <Switch
              id="theme-toggle"
              checked={isDark}
              onCheckedChange={toggleTheme}
            />
            <Moon className="h-4 w-4 text-muted-foreground" />
          </div>
        </div>

        {/* Online Status */}
        <div className="flex items-center justify-between">
          <div>
            <Label
              htmlFor="online-status"
              className="text-base font-medium"
            >
              Hiển thị trạng thái online
            </Label>
            <p id="online-status-description" className="text-sm text-muted-foreground">
              Cho phép người khác thấy khi bạn đang online
            </p>
          </div>
          <Switch
            id="online-status"
            checked={!!user && user.showOnlineStatus !== false}
            disabled={!user || savingOnlineStatus}
            aria-describedby="online-status-description"
            onCheckedChange={saveOnlineStatus}
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default PreferencesForm;

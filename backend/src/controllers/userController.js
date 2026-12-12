import { upLoadImageFromBuffer } from '../middlewares/uploadMiddleWare.js';
import User from '../models/User.js'
import Friend from '../models/Friend.js';
import { getUserConversationsForSocketIo } from './conversationController.js';
import { io, refreshOnlineStatus } from '../socket/index.js';
import bcrypt from 'bcrypt';
export const authMe = async (req, res) => {
    try {
        const user = req.user; // lấy từ middleware
        return res.status(200).json({user});
    } catch (error) {
        console.error("Lỗi khi gọi authMe", error)
        return res.status(500).json({message: "Lỗi hệ thống"})
    }
}

export const updateProfile = async (req, res) => {
    const { displayName, username, bio } = req.body ?? {};
    if (typeof displayName !== 'string' || !displayName.trim() ||
        typeof username !== 'string' || !username.trim() ||
        typeof bio !== 'string' || bio.trim().length > 500) {
        return res.status(400).json({ message: 'Vui lòng nhập tên hiển thị, tên người dùng và giới thiệu tối đa 500 ký tự.' });
    }

    try {
        const userId = req.user._id;
        const [friendships, conversationRooms] = await Promise.all([
            Friend.find({ $or: [{ userA: userId }, { userB: userId }] }).select('userA userB').lean(),
            getUserConversationsForSocketIo(userId),
        ]);
        const friendRooms = friendships.map(({ userA, userB }) =>
            (userA.equals(userId) ? userB : userA).toString(),
        );
        const profile = await User.findByIdAndUpdate(userId, {
            $set: { displayName: displayName.trim(), username: username.trim().toLowerCase(), bio: bio.trim() },
        }, { new: true, runValidators: true }).select('displayName username bio').lean();

        if (!profile) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        const profileRooms = [...friendRooms, userId.toString()];
        io.to(profileRooms).emit('profile-updated', profile);
        if (conversationRooms.length) {
            io.to(conversationRooms).except(profileRooms).emit('participant-name-updated', {
                _id: profile._id,
                displayName: profile.displayName,
            });
        }

        return res.status(200).json({ profile });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'Tên người dùng đã được sử dụng.' });
        }
        console.error('Lỗi khi cập nhật thông tin cá nhân', error);
        return res.status(500).json({ message: 'Lỗi hệ thống' });
    }
};

export const updateOnlineStatus = async (req, res) => {
    const { showOnlineStatus } = req.body ?? {};
    if (typeof showOnlineStatus !== 'boolean') {
        return res.status(400).json({ message: 'Trạng thái hiển thị online phải là true hoặc false.' });
    }

    try {
        const result = await User.updateOne({ _id: req.user._id }, { $set: { showOnlineStatus } });
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: 'Người dùng không tồn tại' });
        }

        const currentStatus = await refreshOnlineStatus(req.user._id);
        return res.status(200).json({ showOnlineStatus: currentStatus ?? showOnlineStatus });
    } catch (error) {
        console.error('Lỗi khi cập nhật hiển thị trạng thái online', error);
        return res.status(500).json({ message: 'Lỗi hệ thống' });
    }
};

export const searchUserByUsername = async (req, res) => {
    try {
        const {username} = req.query;
        if (!username || username.trim() === ""){
            return res.status(400).json({message: "Cần cung cấp username trong query"});
        }

        const user = await User.findOne({username}).select("_id displayName username avatarUrl");
        return res.status(200).json({user})
    } catch (error) {
        console.error("Lỗi xảy ra khi searchUserByUsername");
        return res.status(500).json({message: "Lỗi hệ thống"});
    }
}

export const uploadAvatar = async (req, res) => {
    try {
        const file = req.file;
        const userId = req.user._id;

        if(!file) {
            return res.status(400).json({message: "Không tìm thấy file"});
        }

        const result = await upLoadImageFromBuffer(file.buffer);
        const updatedUser = await User.findByIdAndUpdate(userId, {
            avatarUrl: result.secure_url,
            avatarID: result.public_id,
        },
        {new: true} 
    ).select("avatarUrl");
        if(!updatedUser.avatarUrl) {
            return res.status(400).json({message: "Cập nhật avt thất bại"});
        }
        return res.status(200).json({avatarUrl: updatedUser.avatarUrl});
    } catch (error) {
        console.error("Lỗi khi upload avatar", error);
        return res.status(500).json({message: "Lỗi hệ thống"});
    }
}

export const changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;
        const userId = req.user._id;

        if (!oldPassword || !newPassword) {
            return res.status(400).json({ message: "Vui lòng cung cấp mật khẩu cũ và mật khẩu mới" });
        }

        // Fetch user from DB explicitly to get hashedPassword (since auth middleware excludes it)
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "Người dùng không tồn tại" });
        }

        // Compare old password
        const isMatch = await bcrypt.compare(oldPassword, user.hashedPassword);
        if (!isMatch) {
            return res.status(400).json({ message: "Mật khẩu hiện tại không chính xác" });
        }

        // Hash new password and update
        const hashedNewPassword = await bcrypt.hash(newPassword, 10);
        user.hashedPassword = hashedNewPassword;
        await user.save();

        return res.status(200).json({ message: "Đổi mật khẩu thành công" });
    } catch (error) {
        console.error("Lỗi khi đổi mật khẩu", error);
        return res.status(500).json({ message: "Lỗi hệ thống" });
    }
}

import mongoose from "mongoose";
import User from "../models/User.js";
import bcrypt from "bcrypt";

const initAdmin = async () => {
    const password = process.env.INITIAL_ADMIN_PASSWORD;
    const email = process.env.INITIAL_ADMIN_EMAIL;

    // Only create the initial admin when both deployment secrets are configured.
    if (!password && !email) return;
    if (!password || password.length < 12 || !email) {
        throw new Error("Set INITIAL_ADMIN_PASSWORD (at least 12 characters) and INITIAL_ADMIN_EMAIL together");
    }

    const existingAdmin = await User.findOne({ username: "admin" });
    if (existingAdmin) return;

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
        username: "admin",
        hashedPassword,
        email,
        displayName: "Admin",
        role: "admin",
        isActive: true,
        isVerified: true
    });
    console.log("Tạo admin thành công");
};

export const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_CONNECTION_STRING);
        await initAdmin();
        console.log("Connected to MongoDB");
    } catch (error) {
        console.error("Error connecting to MongoDB:", error);
        process.exit(1);
    }
};

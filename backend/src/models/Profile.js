import mongoose from "mongoose";

// The administrator profile (name, role, bio, contact, photo). Single document, key = "admin".
const profileSchema = new mongoose.Schema(
  {
    key: { type: String, default: "admin", unique: true },
    name: { type: String, default: "Samra Amir", trim: true, maxlength: 60 },
    role: { type: String, default: "Administrator", trim: true, maxlength: 40 },
    email: { type: String, default: "", trim: true, maxlength: 80 },
    phone: { type: String, default: "", trim: true, maxlength: 30 },
    department: { type: String, default: "", trim: true, maxlength: 60 },
    bio: { type: String, default: "", trim: true, maxlength: 300 },
    photoData: { type: Buffer, default: undefined },
    photoContentType: { type: String, default: null },
  },
  { timestamps: true }
);

profileSchema.set("toJSON", {
  transform: (_d, r) => ({
    name: r.name, role: r.role, email: r.email || "", phone: r.phone || "", department: r.department || "", bio: r.bio || "",
    updatedAt: r.updatedAt, photoUrl: r.photoContentType ? `/api/profile/photo?v=${new Date(r.updatedAt).getTime()}` : null,
  }),
});

export default mongoose.model("Profile", profileSchema);

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const UserRoles = require("../enum/userRoles");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      validate: {
        validator: function (v) {
          return /\S+@\S+\.\S+/.test(v);
        },
        message: (props) => `${props.value} is not a valid email!`,
      },
    },
    phone: {
      type: String,
      required: true,
      validate: {
        validator: function (v) {
          return /^\d{10}$/.test(v);
        },
        message: "Phone number must be 10 digits!",
      },
    },
    password: {
      type: String,
      required: true,
      // Never loaded unless asked for — login uses .select("+password")
      select: false,
    },
    role: {
      type: String,
      required: true,
      enum: Object.values(UserRoles),
    },
  },
  { timestamps: true }
);

// Never send the password hash to the browser
userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

// Hash the password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model("User", userSchema);

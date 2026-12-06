// Creates an Admin login. Public sign-up is disabled, so use this for the
// first admin of a new database (later accounts: Dashboard → User Accounts).
//
//   npm run create-admin -- "Full Name" admin@example.com 0771234567
//
// The password is asked for interactively so it doesn't end up in shell history.
require("dotenv").config();
const { createInterface } = require("readline/promises");
const mongoose = require("mongoose");
const User = require("../models/userModel");
const UserRoles = require("../enum/userRoles");

const main = async () => {
  const [name, email, phone] = process.argv.slice(2);
  if (!name || !email || !phone) {
    console.error('Usage: npm run create-admin -- "Full Name" email phone');
    process.exitCode = 1;
    return;
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = (await rl.question("Password for the new admin: ")).trim();
  rl.close();
  if (!password) {
    console.error("A password is required.");
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    if (await User.exists({ email })) {
      throw new Error(`A user with the email ${email} already exists.`);
    }
    const user = await User.create({ name, email, phone, password, role: UserRoles.ADMIN });
    console.log(`Admin account created for ${user.email}.`);
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

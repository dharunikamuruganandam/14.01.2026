import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import { initDB, userDB, contactsDB } from "./couchdb.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const SALT_ROUNDS = 10;

/* ---------------- SIGNUP ---------------- */
app.post("/signup", async (req, res) => {
  try {
    const { first_name, last_name, username, password, age, gender } = req.body;

    if (!first_name || !username || !password || !age || !gender)
      return res.status(400).json({ message: "Mandatory fields missing" });

    // Check if username exists
    const existing = await userDB.find({ selector: { username } });
    if (existing.docs.length > 0)
      return res.status(400).json({ message: "Username already exists" });

    // HASH PASSWORD 🔐
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // _id = username
    await userDB.insert({
      _id: username,
      username,
      first_name,
      last_name,
      password: hashedPassword, // 🔐 hashed
      age,
      gender,
    });

    res.json({ message: "Signup successful!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------- LOGIN ---------------- */
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const result = await userDB.find({ selector: { username } });
    if (!result.docs.length)
      return res.status(400).json({ message: "Invalid credentials" });

    const user = result.docs[0];

    // COMPARE PASSWORD 🔐
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    // Remove password before sending user
    delete user.password;

    res.json({ message: "Login successful", user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------- ADD CONTACT ---------------- */
app.post("/contacts/add", async (req, res) => {
  try {
    const { user_id, name, phone, alt_phone, description } = req.body;

    if (!name || !phone)
      return res.status(400).json({ message: "Name and phone required" });

    // Phone validation (10 digits)
    if (!/^\d{10}$/.test(phone))
      return res.status(400).json({ message: "Phone number must be exactly 10 digits" });

    let userContacts;
    try {
      userContacts = await contactsDB.get(user_id);
    } catch {
      userContacts = { _id: user_id, contacts: [] };
    }

    // Duplicate check
    const duplicate = userContacts.contacts.find(
      (c) => c.name === name || c.phone === phone
    );
    if (duplicate)
      return res.status(400).json({ message: "Name or phone already exists" });

    userContacts.contacts.push({ name, phone, alt_phone, description });
    await contactsDB.insert(userContacts);

    res.json({ message: "Contact added" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------- GET CONTACTS ---------------- */
app.get("/contacts/:user_id", async (req, res) => {
  try {
    const user_id = req.params.user_id;
    let userContacts;
    try {
      userContacts = await contactsDB.get(user_id);
    } catch {
      userContacts = { _id: user_id, contacts: [] };
    }
    res.json({ contacts: userContacts.contacts });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------- UPDATE CONTACT ---------------- */
app.put("/contacts/:user_id/:index", async (req, res) => {
  try {
    const { user_id, index } = req.params;
    const { name, phone, alt_phone, description } = req.body;

    if (!/^\d{10}$/.test(phone))
      return res.status(400).json({ message: "Phone number must be exactly 10 digits" });

    const userContacts = await contactsDB.get(user_id);

    const duplicate = userContacts.contacts.find(
      (c, i) => i !== Number(index) && (c.name === name || c.phone === phone)
    );
    if (duplicate)
      return res.status(400).json({ message: "Name or phone already exists" });

    userContacts.contacts[index] = { name, phone, alt_phone, description };
    await contactsDB.insert(userContacts);

    res.json({ message: "Contact updated" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------- DELETE CONTACT ---------------- */
app.delete("/contacts/:user_id/:index", async (req, res) => {
  try {
    const { user_id, index } = req.params;
    const userContacts = await contactsDB.get(user_id);

    userContacts.contacts.splice(index, 1);
    await contactsDB.insert(userContacts);

    res.json({ message: "Contact deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------- START SERVER ---------------- */
initDB().then(() => {
  app.listen(process.env.PORT, () =>
    console.log(`🚀 Server running on port ${process.env.PORT}`)
  );
});

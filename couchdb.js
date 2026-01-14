import nano from "nano";
import dotenv from "dotenv";
import https from "https";

dotenv.config();

const agent = new https.Agent({
  rejectUnauthorized: false, // 🔥 allow self-signed cert
});

const couch = nano({
  url: process.env.COUCHDB_URL,
  requestDefaults: {
    agent,
    auth: {
      username: process.env.COUCHDB_USER,
      password: process.env.COUCHDB_PASSWORD,
    },
  },
});

const userDBName = process.env.USER_DB;
const contactsDBName = process.env.CONTACT_DB;

let userDB;
let contactsDB;

export async function initDB() {
  try {
    const dbList = await couch.db.list();

    if (!dbList.includes(userDBName)) await couch.db.create(userDBName);
    if (!dbList.includes(contactsDBName)) await couch.db.create(contactsDBName);

    userDB = couch.db.use(userDBName);
    contactsDB = couch.db.use(contactsDBName);

    console.log("✅ CouchDB connected (HTTPS)");
  } catch (err) {
    console.error("❌ CouchDB connection failed:", err.reason || err.message);
    process.exit(1);
  }
}

export { userDB, contactsDB };

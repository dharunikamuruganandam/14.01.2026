process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

import nano from "nano";

const couch = nano("https://ruler:ruler@192.168.57.254:5984");

async function test() {
  try {
    const info = await couch.db.list();
    console.log("CONNECTED. DBS:", info);
  } catch (err) {
    console.error("FAILED:", err);
  }
}

test();

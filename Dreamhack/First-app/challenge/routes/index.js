const crypto = require("crypto");
const express = require("express");
const fs = require("fs");
const router = express.Router();
const config = require("../config");
const redisStore = require("../lib/redisStore");
const { customFetch } = require("../lib/customFetch");

function readFlag() {
  try {
    return fs.readFileSync("flag", "utf8").trim();
  } catch (err) {
    return "FLAG{redacted}";
  }
}

function isAllowedProfileUrl(value) {
  const target = new URL(value);
  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return false;
  }
  return target.host === config.HOST;
}

function publicUser(user) {
  return {
    name: user.name,
    email: user.email,
    profile: {
      isRender: Boolean(user.profile && user.profile.isRender)
    }
  };
}

function storedProfile(user) {
  return {
    name: user.name,
    email: user.email,
    profile: "private"
  };
}

router.get("/", async (req, res) => {
  const sess = req.session;
  if (!sess.user) {
    return res.redirect("/login");
  }

  const logined = sess.user.name;
  let rendered = "Profile rendering is disabled.";
  let error = false;

  try {
    if (!sess.user.profile || !isAllowedProfileUrl(sess.user.profile.url)) {
      error = "Nope!";
    } else if (sess.user.profile.isRender) {
      const fetched = await customFetch(sess.user.profile.url);
      rendered = fetched.response || "(empty response)";
    }
  } catch (err) {
    error = err.message;
  }

  return res.render("index", {
    e: error,
    logined,
    r: rendered,
    u: publicUser(sess.user)
  });
});

router.get("/login", (req, res) => {
  if (req.session.user) {
    return res.redirect(302, "/");
  }
  return res.render("index", { logined: false, e: false });
});

router.post("/login", async (req, res) => {
  if (req.session.user) {
    return res.redirect(302, "/");
  }

  const { username, password, email } = req.body;
  if (!username || !password || !email) {
    return res.render("index", {
      logined: false,
      e: "Missing fields"
    });
  }

  const uid = crypto.randomUUID();
  const user = config.login(username, password, email, uid);

  try {
    await redisStore.set(config.roleKey(uid), "user");
    await redisStore.set(config.profileKey(uid), JSON.stringify(storedProfile(user)));
  } catch (err) {
    return res.render("index", {
      logined: false,
      e: "Redis is not ready"
    });
  }

  req.session.user = user;
  return res.redirect(302, "/");
});

router.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.status(200).redirect("/");
  });
});

router.get("/profile/:uid", async (req, res) => {
  if (!config.isLocalhost(req.socket.remoteAddress)) {
    return res.status(403).send("only localhost is available.");
  }

  const profile = await redisStore.get(config.profileKey(req.params.uid)).catch(() => null);
  if (!profile) {
    return res.status(404).send("profile not found");
  }

  const data = JSON.parse(profile);

  res.type("application/json");
  return res.send(JSON.stringify(data, null, 2));
});

router.get("/flag", async (req, res) => {
  if (!req.session.user) {
    return res.redirect("/login");
  }

  const role = await redisStore.get(config.roleKey(req.session.user.uid)).catch(() => null);
  if (role !== "admin") {
    return res.status(403).send("admin only");
  }

  return res.type("text/plain").send(readFlag());
});

router.post("/add", (req, res) => {
  const sess = req.session;
  if (!sess.user) {
    return res.redirect("/login");
  }

  if (!Object.prototype.hasOwnProperty.call(req.body, "key") ||
      !Object.prototype.hasOwnProperty.call(req.body, "value")) {
    return res.redirect("/");
  }

  const { key, value } = req.body;
  const filter = /[_\\/\|'"` \n\r()]/;

  if (typeof key !== "string" || key.length === 0 || key.length >= 24) {
    return res.json({
      c: -1,
      e: "Invalid key"
    });
  }

  if (value && value.length >= 25) {
    return res.json({
      c: -1,
      e: "Too long"
    });
  }

  if (key.length >= 5 && filter.test(key)) {
    return res.json({
      c: -1,
      e: "Invalid char"
    });
  }

  sess.user = config.addSessionData(sess.user, key, value);
  return res.json({
    c: 0
  });
});

module.exports = router;

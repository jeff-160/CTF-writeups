const express = require("express");
const session = require("express-session");
const crypto = require("crypto");
const cookieParser = require("cookie-parser");
const routes = require("./routes/index");
const path = require("path");
const redisStore = require("./lib/redisStore");

const secret = crypto.randomBytes(64).toString("hex");
const app = express();

app.disable("x-powered-by");
app.set("views", __dirname + "/views");
app.set("view engine", "ejs");
app.engine("html", require("ejs").renderFile);
app.use(express.static(path.join(__dirname, "static")));

app.use(express.json({ limit: "64kb" }));
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser(secret));
app.use(
  session({
    name: "sid",
    saveUninitialized: true,
    resave: false,
    secret
  })
);

redisStore.ping()
  .then(() => console.log("Redis ready"))
  .catch((err) => console.log(`Redis unavailable at boot: ${err.message}`));

app.use("/", routes);

app.listen(8000, function() {
  console.log("Started");
});

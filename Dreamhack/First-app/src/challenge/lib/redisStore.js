const net = require("net");

const REDIS_HOST = process.env.REDIS_HOST || "redis";
const REDIS_PORT = Number(process.env.REDIS_PORT || 6379);
const TIMEOUT_MS = 1500;

function encodeCommand(args) {
  const parts = [`*${args.length}\r\n`];

  for (const arg of args) {
    const value = Buffer.from(String(arg));
    parts.push(`$${value.length}\r\n`);
    parts.push(value);
    parts.push("\r\n");
  }

  return Buffer.concat(parts.map((part) => Buffer.isBuffer(part) ? part : Buffer.from(part)));
}

function readLine(text, offset) {
  const end = text.indexOf("\r\n", offset);
  if (end === -1) {
    throw new Error("Invalid Redis response");
  }
  return [text.slice(offset, end), end + 2];
}

function parseValue(text, offset = 0) {
  const type = text[offset];

  if (type === "+") {
    return readLine(text, offset + 1);
  }

  if (type === "-") {
    const [message] = readLine(text, offset + 1);
    throw new Error(message);
  }

  if (type === ":") {
    const [value, next] = readLine(text, offset + 1);
    return [Number(value), next];
  }

  if (type === "$") {
    const [lengthText, start] = readLine(text, offset + 1);
    const length = Number(lengthText);
    if (length === -1) {
      return [null, start];
    }
    return [text.slice(start, start + length), start + length + 2];
  }

  if (type === "*") {
    const [countText, start] = readLine(text, offset + 1);
    const count = Number(countText);
    const values = [];
    let cursor = start;

    for (let i = 0; i < count; i += 1) {
      const [value, next] = parseValue(text, cursor);
      values.push(value);
      cursor = next;
    }

    return [values, cursor];
  }

  throw new Error("Unknown Redis response type");
}

function parseResponse(buffer) {
  const text = buffer.toString("utf8");
  const [value] = parseValue(text);
  return value;
}

function command(args) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: REDIS_HOST, port: REDIS_PORT });
    const chunks = [];
    let settled = false;

    const finish = (err, value) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      if (err) {
        reject(err);
      } else {
        resolve(value);
      }
    };

    const timer = setTimeout(() => finish(new Error("Redis timeout")), TIMEOUT_MS);

    socket.on("connect", () => {
      socket.end(encodeCommand(args));
    });

    socket.on("data", (chunk) => {
      chunks.push(chunk);
    });

    socket.on("error", (err) => finish(err));

    socket.on("close", () => {
      if (settled) {
        return;
      }

      try {
        finish(null, parseResponse(Buffer.concat(chunks)));
      } catch (err) {
        finish(err);
      }
    });
  });
}

async function get(key) {
  return command(["GET", key]);
}

async function set(key, value) {
  return command(["SET", key, value]);
}

async function del(key) {
  return command(["DEL", key]);
}

async function ping() {
  return command(["PING"]);
}

module.exports = {
  command,
  del,
  get,
  ping,
  set
};

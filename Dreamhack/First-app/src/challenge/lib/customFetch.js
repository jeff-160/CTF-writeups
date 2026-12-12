const net = require("net");
const tls = require("tls");

const MAX_SEGMENTS = 6;
const MAX_RESPONSE = 8192;
const SOCKET_TIMEOUT_MS = 1600;

function normalizePath(rawPath) {
  if (/%0d|%0a/i.test(rawPath)) {
    throw new Error("raw CRLF is blocked");
  }

  let decoded;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch (err) {
    decoded = rawPath;
  }

  if (/[\r\n]/.test(decoded)) {
    throw new Error("decoded CRLF is blocked");
  }

  return decoded || "/";
}

function encodeForLegacyProxy(text) {
  return Buffer.from(text, "binary").toString("binary");
}

function buildPacket(target) {
  const rawPath = `${target.pathname || "/"}${target.search || ""}`;
  const path = normalizePath(rawPath);

  const packet = [
    `GET ${path} HTTP/1.1`,
    `Host: ${target.host}`,
    "User-Agent: raw-profile-fetch/2.0",
    "Accept: */*",
    "Connection: close",
    "Content-Length: 0",
    "",
    ""
  ].join("\r\n");

  return encodeForLegacyProxy(packet);
}

function parseHeaders(headerBlock) {
  const lines = headerBlock.split("\r\n");
  const headers = {};

  for (const line of lines.slice(1)) {
    const index = line.indexOf(":");
    if (index === -1) {
      continue;
    }
    headers[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim();
  }

  return {
    requestLine: lines[0],
    headers
  };
}

function splitPacket(packet, fallbackHost, fallbackProtocol) {
  const segments = [];
  let cursor = 0;

  while (cursor < packet.length && segments.length < MAX_SEGMENTS) {
    while (packet.startsWith("\r\n", cursor)) {
      cursor += 2;
    }

    if (cursor >= packet.length) {
      break;
    }

    const headerEnd = packet.indexOf("\r\n\r\n", cursor);
    if (headerEnd === -1) {
      break;
    }

    const headerBlock = packet.slice(cursor, headerEnd);
    const parsed = parseHeaders(headerBlock);
    const contentLength = Number.parseInt(parsed.headers["content-length"] || "0", 10);
    const bodyLength = Number.isFinite(contentLength) && contentLength > 0 ? contentLength : 0;
    const end = Math.min(packet.length, headerEnd + 4 + bodyLength);
    const host = parsed.headers.host || fallbackHost;
    const protocol = parsed.headers["x-scheme"] === "https" ? "https:" : fallbackProtocol;

    segments.push({
      bodyLength,
      host,
      protocol,
      requestLine: parsed.requestLine,
      payload: packet.slice(cursor, end)
    });

    cursor = end;
  }

  return segments;
}

function parseHost(hostHeader, protocol) {
  const value = String(hostHeader || "").trim();
  let host = value;
  let port = protocol === "https:" ? 443 : 80;

  if (value.startsWith("[")) {
    const close = value.indexOf("]");
    if (close !== -1) {
      host = value.slice(1, close);
      if (value[close + 1] === ":") {
        port = Number(value.slice(close + 2));
      }
    }
  } else {
    const index = value.lastIndexOf(":");
    if (index > -1 && /^[0-9]+$/.test(value.slice(index + 1))) {
      host = value.slice(0, index);
      port = Number(value.slice(index + 1));
    }
  }

  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid upstream host");
  }

  return {
    host,
    port,
    useTls: protocol === "https:" || port === 443
  };
}

function sendRaw(upstream, payload) {
  return new Promise((resolve) => {
    const chunks = [];
    let settled = false;

    const onConnect = () => {
      socket.end(Buffer.from(payload, "binary"));
    };

    const socket = upstream.useTls
      ? tls.connect({
        host: upstream.host,
        port: upstream.port,
        rejectUnauthorized: false,
        servername: upstream.host
      }, onConnect)
      : net.createConnection({
        host: upstream.host,
        port: upstream.port
      }, onConnect);

    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve(Buffer.concat(chunks).toString("utf8").slice(0, MAX_RESPONSE));
    };

    const timer = setTimeout(() => {
      chunks.push(Buffer.from("[socket timeout]"));
      socket.destroy();
      finish();
    }, SOCKET_TIMEOUT_MS);

    socket.on("data", (chunk) => {
      chunks.push(chunk);
    });

    socket.on("error", (err) => {
      chunks.push(Buffer.from(`[socket error: ${err.message}]`));
    });

    socket.on("close", finish);
  });
}

function decodeChunkedBody(body) {
  const chunks = [];
  let cursor = 0;

  while (cursor < body.length) {
    const lineEnd = body.indexOf("\r\n", cursor);
    if (lineEnd === -1) {
      return null;
    }

    const sizeText = body.slice(cursor, lineEnd).split(";", 1)[0].trim();
    const size = Number.parseInt(sizeText, 16);
    if (!Number.isFinite(size) || size < 0) {
      return null;
    }

    cursor = lineEnd + 2;
    if (size === 0) {
      return chunks.join("");
    }

    if (cursor + size > body.length || body.slice(cursor + size, cursor + size + 2) !== "\r\n") {
      return null;
    }

    chunks.push(body.slice(cursor, cursor + size));
    cursor += size + 2;
  }

  return null;
}

function parseHttpResponse(response) {
  if (!/^HTTP\/1\.[01] [1-5][0-9]{2}(?: [^\r\n]*)?\r\n/.test(response)) {
    return null;
  }

  const marker = "\r\n\r\n";
  const index = response.indexOf(marker);
  if (index === -1) {
    return null;
  }

  const { headers } = parseHeaders(response.slice(0, index));
  const body = response.slice(index + marker.length);

  if ((headers["transfer-encoding"] || "").toLowerCase().split(",").map((value) => value.trim()).includes("chunked")) {
    return decodeChunkedBody(body);
  }

  if (Object.prototype.hasOwnProperty.call(headers, "content-length")) {
    const length = Number.parseInt(headers["content-length"], 10);
    if (!Number.isFinite(length) || length < 0 || body.length < length) {
      return null;
    }
    return body.slice(0, length);
  }

  return body;
}

async function customFetch(urlString) {
  const target = new URL(urlString);
  const packet = buildPacket(target);
  const segments = splitPacket(packet, target.host, target.protocol);
  const responses = [];

  for (let i = 0; i < segments.length; i += 1) {
    const segment = segments[i];
    const upstream = parseHost(segment.host, segment.protocol);
    const response = await sendRaw(upstream, segment.payload);
    const parsed = parseHttpResponse(response);
    if (parsed !== null) {
      responses.push(parsed);
    }
  }

  return {
    response: responses.join("\n")
  };
}

module.exports = {
  customFetch,
  encodeForLegacyProxy,
  normalizePath
};

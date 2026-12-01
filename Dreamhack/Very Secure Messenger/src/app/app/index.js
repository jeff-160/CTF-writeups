const express = require('express');
const crypto = require('crypto');
const http = require('http');
const { WebSocketServer } = require('ws');
const { execSync } = require('child_process');
const path = require('path');

const app = express();
const server = http.createServer(app);

const wss = new WebSocketServer({ server });

const Users = new Map();
app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/check-connectivity', (req, res) => {
    const host = req.query?.ip ?? '1.1.1.1';

    const command = `ping -c 1 ${host}`;
    const result = execSync(command);

    return res.json({
        result: result.toString(),
    });
});

wss.on('connection', (ws) => {
    const socketId = crypto.randomBytes(32).toString('hex');

    Users.set(socketId, ws);
    ws.send(JSON.stringify({ type: 'login', data: socketId }));

    ws.on('message', (message) => {
        try {
            const json = JSON.parse(message);

            if (json.type === 'send') {
                const targetUser = Users.get(json.target);
                if (targetUser) {
                    targetUser.send(JSON.stringify({
                        type: 'receive',
                        sender: socketId,
                        data: json.data,
                    }));
                }
            }
        } catch {}
    });

    ws.on('close', () => {
        Users.delete(socketId);
    });
});

server.listen(3000, () => {
    console.log('Server is running on port 3000');
});

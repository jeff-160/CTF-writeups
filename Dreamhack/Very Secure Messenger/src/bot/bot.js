const WebSocket = require('ws');

const FLAG = "DH{fakeflag}";

setTimeout(() => {
    const bot1Ws = new WebSocket(`ws://server:3000/`);
    const bot2Ws = new WebSocket(`ws://server:3000/`);

    let bot2Id = null;

    bot1Ws.on('open', () => {
        setInterval(() => {
            if (bot2Id) {
                bot1Ws.send(JSON.stringify({
                    type: 'send',
                    target: bot2Id,
                    data: `Here is the flag: ${FLAG}`,
                }));
            }
        }, 1000 * 10);
    });

    bot2Ws.on('message', (data) => {
        const json = JSON.parse(data);

        if (json.type === 'login') {
            bot2Id = json.data;
        }
    });
}, 10000);

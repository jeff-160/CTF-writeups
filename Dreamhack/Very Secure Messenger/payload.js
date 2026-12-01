const http = require('http')
const fs = require('fs')

const OUT = '/tmp/leak.log'
const BREAKPOINT_LINE = 37

const WebSocket = require('/usr/src/app/node_modules/ws')

function log(line) {
    fs.appendFileSync(OUT, `[${new Date().toISOString()}] ${line}\n`)
}

function main() {
    http.get('http://127.0.0.1:9229/json', (res) => {
        let body = ''

        res.on('data', d => body += d)
        
        res.on('end', () => {
            let target = JSON.parse(body)[0]
            
            attach(target.webSocketDebuggerUrl)
        })
    }).on('error', (e) => log(`HTTP server error: ${e.message}`))
}

function attach(wsUrl) {
    const ws = new WebSocket(wsUrl, { perMessageDeflate: false })
    let nextId = 0
    const pendingEval = new Set()

    function send(method, params = {}) {
        const id = ++nextId
        
        ws.send(JSON.stringify({ id, method, params }))
        
        return id
    }

    ws.on('open', () => {
        send('Runtime.enable')
        send('Debugger.enable')
    })

    ws.on('message', (raw) => {
        const msg = JSON.parse(raw)

        if (msg.method === 'Debugger.scriptParsed' && msg.params.url.endsWith('index.js')) {
            send('Debugger.setBreakpointByUrl', {
                lineNumber: BREAKPOINT_LINE,
                url: msg.params.url,
            })
        }

        if (msg.method === 'Debugger.paused') {
            const callFrameId = msg.params.callFrames[0].callFrameId

            const evalId = send('Debugger.evaluateOnCallFrame', {
                callFrameId,
                expression: 'message.toString()',
                returnByValue: true,
            })
            
            pendingEval.add(evalId)
        }

        if (msg.id && pendingEval.has(msg.id)) {
            pendingEval.delete(msg.id)
            
            const value = msg.result && msg.result.result && msg.result.result.value
            
            if (value !== undefined) {
                log(`MESSAGE: ${value}`)
            }
            
            send('Debugger.resume')
        }
    })

    ws.on('error', (e) => log(`Error: ${e.message}`))
}

main()
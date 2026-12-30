import { Request, Response } from 'express';
import HandlersClass from '../interfaces/handlers.interface.js';
import { RedisCommandDto } from '../lib/dto/redis.dto.js';

export default new HandlersClass({
    post: async (req: Request, res: Response) => {
        let clientIp = req.socket.remoteAddress;

        function normalizeIp(ip: string) {
            if (ip && ip.startsWith('::ffff:')) {
                return ip.split('::ffff:')[1];
            }
            return ip;
        }
        
        clientIp = normalizeIp(clientIp);

        if (clientIp !== '127.0.0.1') {
            return res.status(400).json({
                c: 400,
                d: null,
                m: "Bad Request"
            });
        }
        
        const redis = req.redis;
        let m = null;

        const { command, key, value } = req.body.validate;

        try {
            // if Admin use all commands
            if (req.user.isAdmin) {
                m = await redis.query<string[] | string>(command, [key, value].filter(Boolean));
            }
            // Command: GET
            else if ((command as string).toLowerCase() === "get") {
                m = await redis.query<string | string[]>("GET", [key]);
            }
            // Command: SET
            else if ((command as string).toLowerCase() === "set") {
                if (!key || !value) {
                    return res.status(400).json({
                        c: 400,
                        d: null,
                        m: "Bad Request"
                    });
                }
                m = await redis.query<string>("SET", [key, value]);
            }
            return res.status(200).json({
                c: 200,
                d: null,
                m: m
            });
        } catch (e: any) {
            return res.status(400).json({
                c: 400,
                d: null,
                m: "Bad Request"
            });
        }
    },
    path: '/redis',
    dto: RedisCommandDto,
    isAuth: false
});

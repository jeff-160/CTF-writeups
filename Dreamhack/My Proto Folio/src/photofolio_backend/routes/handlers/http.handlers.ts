import { Request, Response } from 'express';
import axios from 'axios';
import HandlersClass from '../interfaces/handlers.interface.js';
import { HttpDto } from '../lib/dto/http.dto.js';
import dns from 'dns/promises';

export default new HandlersClass({
    post: async (req: Request, res: Response) => {
        try {
            const { url, body } = req.body.validate;

            if (!url) {
                return res.status(400).json({
                    c: 400,
                    d: null,
                    m: "Bad Request: No URL provided"
                });
            }

            const parsedUrl = new URL(url);
            const resolvedIPs = await dns.resolve4(parsedUrl.hostname);

            const isLocalIP = (ipAddress: any)=> {
                return (
                    ipAddress === '127.0.0.1' ||
                    ipAddress.startsWith('192.168.') ||
                    ipAddress.startsWith('10.') ||
                    (ipAddress.startsWith('172.') && (ipAddress.split('.')[1] >= 16 && ipAddress.split('.')[1] <= 31))
                );
            };

            if (resolvedIPs.some(isLocalIP)) {
                return res.status(400).json({
                    c: 400,
                    d: null,
                    m: "Bad Request: Local network URLs are not allowed"
                });
            }

            const response = await axios.post(parsedUrl.href, {...body});

            return res.status(200).json({
                c: 200,
                d: response.data,
                m: "Fetch Success"
            });
        } catch (e: any) {
            if (axios.isAxiosError(e)) {
                return res.status(500).json({
                    c: 500,
                    d: null,
                    m: "Internal Server Error: Failed to fetch data"
                });
            } else {
                return res.status(400).json({
                    c: 400,
                    d: null,
                    m: "Bad Request: Invalid input"
                });
            }
        }
    },
    path: '/http',
    dto: HttpDto,
    isAuth: true
});
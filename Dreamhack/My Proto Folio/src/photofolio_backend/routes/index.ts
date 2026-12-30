import 'dotenv/config';
import express, { Application, Request, Response, NextFunction, Router } from 'express';
import path from 'path';
import dns from 'dns';
import { fileURLToPath } from 'url';
import { readdirSync } from 'fs';
import MysqlConn from './controllers/db.controller.js';
import RedisConn from './controllers/redis.controller.js';
import validate from "./guards/validator.guards.js";
import crypto from "crypto";
import { randomUUID } from 'crypto';

let isMysqlConnected = false;
let isRedisConnected = false;

async function connectMySQL(mysql: MysqlConn) {
    try {
        await new Promise((resolve, reject) => {
            mysql.init(process.env.DB_USER, process.env.DB_PASSWORD, (error: any) => {
                if (error) {
                    console.error("MySQL initialization error:", error.message);
                    reject(error);
                } else {
                    isMysqlConnected = true;
                    console.log("MySQL connected successfully");

                    mysql.query<string>("CREATE DATABASE IF NOT EXISTS PHOTOFOLIO").then(() => {
                        console.log("PHOTOFOLIO database checked/created");

                        mysql.query<any>("USE PHOTOFOLIO").then(() => {
                            console.log("Using PHOTOFOLIO database");
                            
                            mysql.query<string>("SHOW TABLES LIKE 'USER'").then(async (r: any) => {
                                if (!r || (r && !r.length)) {
                                    await mysql.query(`
                                        CREATE TABLE USER (
                                            UUID VARCHAR(64) PRIMARY KEY, 
                                            userEmail VARCHAR(256), 
                                            userID VARCHAR(64) UNIQUE, 
                                            userPW VARCHAR(64), 
                                            userName VARCHAR(32), 
                                            userAvatar VARCHAR(512), 
                                            userBD VARCHAR(32), 
                                            userSEX INT, 
                                            userVerified INT DEFAULT 0
                                        )
                                    `).then(() => {
                                        console.log("USER table created");
                                    }).catch(e => {
                                        console.error("Error creating USER table:", e.message);
                                        reject(e);
                                    });
                                }

                                mysql.query<any>("SELECT * FROM USER WHERE userID = 'admin'").then(async (admin: any) => {
                                    if (!admin || (admin && !admin.length)) {
                                        const adminUUID = crypto.createHash("sha256")
                                            .update(`${randomUUID()}/uuid/${(new Date()).toISOString()}`)
                                            .digest("hex");
                                        const adminPassword = crypto.createHash("sha256")
                                            .update(`${randomUUID()}/password/${(new Date()).toISOString()}`)
                                            .digest("hex");
                                        const hashPassword = crypto.createHash("sha256")
                                            .update(`${adminPassword}/photofolio`)
                                            .digest("hex");

                                        await mysql.query(`
                                            INSERT INTO USER (UUID, userEmail, userID, userPW, userName, userAvatar, userBD, userSEX, userVerified) 
                                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                                        `, [
                                            adminUUID,
                                            'admin@example.com',
                                            'admin',
                                            hashPassword,
                                            'Admin',
                                            '',
                                            '',
                                            0,
                                            1
                                        ]).then(() => {
                                            console.log(`Admin(${adminUUID}) account created with password: ${adminPassword}`);
                                        }).catch(e => {
                                            console.error("Error inserting admin account:", e.message);
                                            reject(e);
                                        });
                                    } else {
                                        console.log("Admin account already exists");
                                    }
                                }).catch(e => {
                                    console.error("Error querying admin user:", e.message);
                                    reject(e);
                                });
                            }).catch(e => {
                                console.error("Error querying USER table:", e.message);
                                reject(e);
                            });

                        }).catch(e => {
                            console.error("Error using PHOTOFOLIO database:", e.message);
                            reject(e);
                        });

                    }).catch(e => {
                        console.error("Error creating PHOTOFOLIO database:", e.message);
                        reject(e);
                    });

                    resolve(0);
                }
            });
        });
    } catch (error) {
        isMysqlConnected = false;
        console.error("Failed to connect to MySQL. Retrying...");
        setTimeout(() => connectMySQL(mysql), 5000);
    }
}

async function connectRedis(redis: RedisConn) {
    try {
        await redis.init(() => {
            isRedisConnected = true;
        });
    } catch (error) {
        isRedisConnected = false;
        console.error("Failed to connect to Redis. Retrying...");
        setTimeout(() => connectRedis(redis), 5000);
    }
}

export default async function prepare(app: Application): Promise<void> {
    const __dirname: string = path.dirname(fileURLToPath(import.meta.url));

    const mysql = new MysqlConn({ config: null, sql: null });
    const redis = new RedisConn({ config: null, redisClient: null });

    dns.setServers(['1.1.1.1', '8.8.8.8']);

    await connectMySQL(mysql);
    await connectRedis(redis);

    app.disable("x-powered-by");

    app.use((req: Request, res: Response, next: NextFunction) => {
        if (!isRedisConnected && !isMysqlConnected) {
            return res.status(503).json({ message: "mysql and Redis Is not connected, Please wait...", info: `mysql: ${isMysqlConnected}, redis : ${isRedisConnected}` });
        }
        if (!isRedisConnected) {
            return res.status(503).json({ message: "Redis Is not connected, Please wait...", info: `mysql: ${isMysqlConnected}, redis : ${isRedisConnected}` });
        }
        if (!isMysqlConnected) {
            return res.status(503).json({ message: "Mysql Is not connected, Please wait...", info: `mysql: ${isMysqlConnected}, redis : ${isRedisConnected}` });
        }

        req.mysql = mysql;
        req.redis = redis;

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,HEAD,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

        if (req.method === 'OPTIONS') {
            return res.status(204).send();
        }

        next();
    });

    app.use(express.json());

    const handlers: string[] = readdirSync(path.join(__dirname, "handlers/")) as string[];
    for (const name of handlers) {
        const handler: any = (await import(path.join(__dirname, `handlers/${name}`))).default as any;
        const router = Router();

        if (handler?.post && handler?.dto) {
            router.post(handler.path, (req: Request, res: Response, next: NextFunction) => {
                validate.execute(req, res, next, handler.isAuth, handler.dto);
            }, handler.post);
        } else if (handler?.get && handler?.dto) {
            router.get(handler.path, (req: Request, res: Response, next: NextFunction) => {
                validate.execute(req, res, next, handler.isAuth, handler.dto);
            }, handler.get);
        } else if (handler?.post) {
            router.post(handler.path, handler.post);
        } else if (handler?.get) {
            router.get(handler.path, handler.get);
        }

        app.use('/api', router);

        console.log(`Imported API: /api${handler.path}, isAuth: ${handler.isAuth}`);
    }

    app.use((req: Request, res: Response, next: NextFunction) => {
        return res.status(404).json({
            c: 404,
            d: "Not Found",
        });
    });

    app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
        console.log(`err: ${err}`);
        if (!res.headersSent) {
            return res.status(500).json({
                c: 500,
                d: "Internal Server Error",
            });
        }
    });
}
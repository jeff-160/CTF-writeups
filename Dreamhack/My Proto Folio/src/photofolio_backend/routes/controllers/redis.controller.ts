import { createClient, RedisClientType } from 'redis';
import { NextFunction } from 'express';

export default class RedisConn {
    config: object | string[];
    redisClient: RedisClientType | null;

    constructor(options: {
        config: object | string[],
        redisClient?: RedisClientType
    }) {
        this.config = options.config;
        this.redisClient = options.redisClient || null;
    }

    async init(callback: NextFunction): Promise<void | NextFunction> {
        this.config = {
            socket: {
                host: 'redis',
                port: 6379,
            }
        };

        this.redisClient = createClient(this.config);
        
        try {
            await this.redisClient.connect();
            console.log("Redis client successfully connected");
            if (callback) callback(this);
        } catch (error: any) {
            console.error("Error connecting Redis client:", error.message);
            throw new Error(`Redis connection failure: ${error.message}`);
        }
    }

    async query<T>(command: string, params?: string[]): Promise<T> {
        if (!this.redisClient) throw new Error("Redis not connected. Initialize the client first.");

        try {
            const result = await this.redisClient.sendCommand([command, ...params || []]);
            return result as T;
        } catch (err: any) {
            throw new Error(`Redis command failed: ${err?.message}`);
        }
    }

    async disconnect(): Promise<void> {
        if (this.redisClient) {
            await this.redisClient.quit();
        }
    }
}

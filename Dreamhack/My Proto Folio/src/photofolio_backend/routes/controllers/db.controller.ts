import mysql, { Pool } from 'mysql2';
import ControllerClass from '../interfaces/controllers.interface.js';

export default class MysqlConn extends ControllerClass {
    config: object;
    sql: Pool | null;
    isConnected: boolean;

    constructor(options: {
        config: object,
        sql: Pool | null
    }) {
        super({ config: options.config });
        this.sql = options.sql || null;
        this.isConnected = false;
    }

    init(user: string, pass: string, callback: (error?: Error) => void): void {
        this.config = {
            host: 'mysql', 
            user: user,
            password: pass,
            charset: 'utf8mb4',
            connectTimeout: 10000 
        };

        this.sql = mysql.createPool(this.config);

        this.sql.getConnection((err: any, connection) => {
            if (err) {
                callback(err);
            } else {
                connection.release();
                this.isConnected = true;
                callback();
            }
        });
    }

    query<T>(query: string, params?: string[] | object): Promise<T> {
        if (!this.sql || !this.isConnected) throw new Error("MySQL not connected");

        return new Promise<T>((resolve, reject) => {
            this.sql.query(query, params, (err, result) => {
                if (err) reject(err);
                resolve(result as T);
            });
        });
    }
}


import express from "express"
import MysqlConn from "../../controllers/db.controller"
import RedisConn from "../../controllers/redis.controller"

declare global {
    namespace Express {
        interface Request {
            mysql: MysqlConn,
            redis: RedisConn
            user: Object<any>
        }
    }
}
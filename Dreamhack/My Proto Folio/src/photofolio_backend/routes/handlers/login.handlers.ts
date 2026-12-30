import "dotenv/config";
import { Response, Request } from "express";
import HandlersClass from "../interfaces/handlers.interface.js";
import crypto from 'crypto';
import { LoginDto } from "../lib/dto/login.dto.js";
import jwt from "jsonwebtoken";

export default new HandlersClass({
    post: async (req: Request, res: Response) => {
        const mysql = req.mysql;

        const Unauthorized = () => {
            return res.status(401).json({
                c: 401,
                d: "Unauthorized",
                m: "사용자 이름, 이메일 또는 비밀번호가 잘못되었습니다."
            });
        }

        try {
            const { user, pass } = req.body.validate;

            var _r: any = await mysql.query<any>("SELECT * FROM USER WHERE userEmail=? OR userID=?", [user, user]);
            if (!_r.length) return Unauthorized();

            const userInfo: any = _r[0] as any;

            const hashPassword = crypto.createHash("sha256")
                .update(`${pass}/photofolio`)
                .digest("hex")
    
            if (userInfo.userPW != hashPassword) return Unauthorized();
    
            const accessToken = jwt.sign(
                { userId: userInfo.userID, userEmail: userInfo.userEmail }, 
                process.env.JWT_SECRET, 
                { expiresIn: '1h' }
            );
    
            return res.status(200).json({
                c: 200,
                d: {
                    accessToken: accessToken
                },
                m: "Login Success"
            });
        } catch (error) {
            return res.status(400).json({
                c: 400,
                d: null,
                m: "Bad Request",
            });

        }
    },
    path: "/auth/login",
    dto: LoginDto,
    isAuth: false
});

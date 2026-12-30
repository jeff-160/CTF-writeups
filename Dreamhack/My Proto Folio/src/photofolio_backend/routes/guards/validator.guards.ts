import "dotenv/config";
import { NextFunction, Request, Response } from "express";
import { classToPlainFromExist, plainToClass } from "class-transformer";
import { validateOrReject } from "class-validator";
import GuardsClass from "../interfaces/guards.interface.js";
import jwt from "jsonwebtoken";

export default new GuardsClass({
    execute: async (req: Request, res: Response, next: NextFunction, isAuth: boolean, dto: any) => {
        try {
            const data = req.method === "GET" ? req.query : req.body;
            const instance = plainToClass(dto, data);

            await validateOrReject(instance);

            req.body.validate = classToPlainFromExist(data, {});

            if (isAuth) {
                const authHeader = req.headers["authorization"];
                if (!authHeader || !authHeader.startsWith("Bearer ")) {
                    return res.status(401).json({
                    c: 401,
                    d: "Unauthorized",
                    m: "Authorization token is missing or invalid",
                    });
                }
    
                const token = authHeader.split(" ")[1]; 
                const secretKey = process.env.JWT_SECRET as string;
    
                try {
                    const decoded = jwt.verify(token, secretKey) as any;
    
                    req.user = {
                        userId: decoded.userId,
                        userEmail: decoded.userEmail,
                    };
                } catch (error) {
                    return res.status(401).json({
                    c: 401,
                    d: "Unauthorized",
                    m: "Invalid or expired token",
                    });
                }
            }

            next();
        } catch (e: any) {
            if (Array.isArray(e)) {
                return res.status(400).json({
                    c: 400,
                    d: "Validation Failed",
                    m: e.map(err => Object.values(err.constraints)),
                });
            }
            return res.status(400).json({
                c: 400,
                d: null,
                m: "Bad Request",
            });
        }
    }
});

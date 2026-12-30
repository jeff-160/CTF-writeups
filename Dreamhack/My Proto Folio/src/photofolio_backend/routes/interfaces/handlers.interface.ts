

import { NextFunction, Request, Response } from 'express';

/**
 * handlers class
 */
export default class HandlersClass {
    path: string;
    isAuth?: boolean;
    dto?: any;
    post?: (req?: Request, res?: Response, next?: NextFunction) => Promise<any>;
    get?: (req?: Request, res?: Response, next?: NextFunction) => Promise<any>;

    constructor(options: {
        path: string;
        isAuth?: boolean;
        dto?: any;
        post?: (req?: Request, res?: Response, next?: NextFunction) => Promise<any>;
        get?: (req?: Request, res?: Response, next?: NextFunction) => Promise<any>;
    }) {
        this.path = options.path;
        this.isAuth = options.isAuth ?? false;
        this.dto = options.dto;
        this.post = options.post;
        this.get = options.get;
    }
}
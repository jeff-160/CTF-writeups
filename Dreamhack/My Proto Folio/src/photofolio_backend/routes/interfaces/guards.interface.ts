import { NextFunction, Request, Response } from 'express';

/**
 * Guards class to define middleware logic with an optional dto parameter.
 */
export default class GuardsClass {
    execute: (req?: Request, res?: Response, next?: NextFunction, isAuth?: boolean, dto?: any) => Promise<Response> | void;
    dto?: any;

    /**
     * Constructor initializing the guard with an execute function and an optional dto.
     * 
     * @param options - Object containing the execute function definition and optional dto.
     */
    constructor(options: {
        execute: (req?: Request, res?: Response, next?: NextFunction, isAuth?: boolean, dto?: any) => Promise<Response> | void;
        dto?: any;
    }) {
        this.execute = options.execute;
        this.dto = options.dto;
    }
}
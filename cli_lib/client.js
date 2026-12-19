// Talks to a running node's HTTP API (see initHttpServer in p2p.js).
import * as logger from './logger.js';

// p2p.js takes the first free HTTP port from 8000 up, so the first node is on 8000.
export const DEFAULT_PORT = '8000';

export const portOption = {
    type: 'string',
    short: 'p',
    description: `HTTP port of the node (default ${DEFAULT_PORT})`,
};

export const parsePort = (port = DEFAULT_PORT) => {
    if (!/^\d+$/.test(port) || Number(port) > 65535) throw new Error(`invalid port '${port}'`);
    return port;
};

export const parseIndex = (index) => {
    if (index === undefined) throw new Error('missing block index, e.g. `cli block --get 1`');
    if (!/^\d+$/.test(index)) throw new Error(`invalid block index '${index}'`);
    return index;
};

// GET a path from the node and return the parsed JSON body (null if empty)
export const get = async (port, pathname) => {
    const url = `http://localhost:${port}${pathname}`;
    logger.debug(`GET ${url}`);

    let res;
    try {
        res = await fetch(url);
    } catch {
        throw new Error(`no node is listening on port ${port}. Start one with 'npm start'.`);
    }

    const body = await res.text();
    if (!res.ok) throw new Error(`node answered ${res.status} ${res.statusText}: ${body}`);
    if (!body) return null;
    try {
        return JSON.parse(body);
    } catch {
        return body;
    }
};

export const print = (data) => logger.log(typeof data === 'string' ? data : JSON.stringify(data, null, 2));

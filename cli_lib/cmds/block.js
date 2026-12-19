/*
 * Based on Elad Elrom's blockchain CLI (BSD License).
 */
import { get, parseIndex, parsePort, portOption, print } from '../client.js';

export default {
    alias: 'b',
    description: 'Read blocks from a running node.',
    usage: [
        'block --all [port]          all blocks in the node\'s chain',
        'block --get [port] <index>  one block from memory',
        'block --db [port] <index>   one block from the node\'s database',
    ],
    options: {
        all: { type: 'boolean', short: 'a', description: 'list all blocks' },
        get: { type: 'boolean', short: 'g', description: 'get the block at <index>' },
        db: { type: 'boolean', short: 'd', description: 'get the block at <index> from the database' },
        port: portOption,
    },

    // The port can be given with -p or, as in the book, as the first argument.
    run: async ({ values, positionals }) => {
        const args = [...positionals],
            wantsIndex = values.get || values.db,
            index = wantsIndex ? parseIndex(args.pop()) : undefined,
            port = parsePort(values.port ?? args[0]);

        if (values.all) {
            print(await get(port, '/blocks'));
        } else if (values.get) {
            const block = await get(port, `/getBlock?index=${index}`);
            if (!block) throw new Error(`no block at index ${index}`);
            print(block);
        } else if (values.db) {
            const block = await get(port, `/getDBBlock?index=${index}`);
            if (block?.error) throw new Error(`no block at index ${index} in the database`);
            print(block);
        } else {
            throw new Error("choose --all, --get or --db. Run 'cli help block' for usage.");
        }
    },
};

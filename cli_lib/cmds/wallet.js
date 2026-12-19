/*
 * Based on Elad Elrom's blockchain CLI (BSD License).
 */
import { get, parsePort, portOption, print } from '../client.js';

export default {
    alias: 'w',
    description: "Show the node's wallet (created on first use).",
    usage: ['wallet --create [port]  create the wallet if needed and show its public key'],
    options: {
        create: { type: 'boolean', short: 'c', description: 'create or load the wallet' },
        port: portOption,
    },

    run: async ({ values, positionals }) => {
        if (!values.create) throw new Error("use --create. Run 'cli help wallet' for usage.");
        print(await get(parsePort(values.port ?? positionals[0]), '/getWallet'));
    },
};

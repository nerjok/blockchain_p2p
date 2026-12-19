/*
 * Command dispatcher. Originally based on node-gh (BSD License,
 * https://github.com/node-gh/gh/blob/master/LICENSE.md) via Elad Elrom's
 * blockchain CLI; rewritten to use Node's built-in modules.
 *
 * Every file in cmds/ is a command. It default-exports:
 *   { alias, description, usage: [..], options: { name: { type, short, description } }, run }
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import * as logger from './logger.js';

const cmdDir = path.join(import.meta.dirname, 'cmds');

// Flags that work with every command; removed before a command parses its own.
const GLOBAL_FLAGS = ['--no-color', '--verbose'];
const HELP_FLAGS = ['-h', '--help'];

export const loadCommands = async () => {
    const files = fs.readdirSync(cmdDir).filter((file) => file.endsWith('.js')).sort();
    return Promise.all(
        files.map(async (file) => {
            const { default: command } = await import(pathToFileURL(path.join(cmdDir, file)));
            return { name: path.basename(file, '.js'), options: {}, usage: [], ...command };
        })
    );
};

export const findCommand = (commands, name) =>
    commands.find((command) => command.name === name || command.alias === name);

export const run = async (argv) => {
    if (argv.includes('--verbose')) process.env.CLI_VERBOSE = '1';
    argv = argv.filter((arg) => !GLOBAL_FLAGS.includes(arg));

    const commands = await loadCommands();
    let name = argv[0],
        args = argv.slice(1);

    if (name === '--version' || name === '-v') {
        name = 'version';
    } else if (!argv.length || argv.some((arg) => HELP_FLAGS.includes(arg))) {
        // `cli block -h` shows help for block
        name = 'help';
        args = argv.filter((arg) => !HELP_FLAGS.includes(arg) && arg !== 'help');
    }

    const command = findCommand(commands, name);
    if (!command) {
        return logger.error(`unknown command '${name}'. Run 'cli help' to list commands.`);
    }

    let parsed;
    try {
        parsed = parseArgs({ args, options: command.options, allowPositionals: true, strict: true });
    } catch (e) {
        return logger.error(`${e.message}\nRun 'cli help ${command.name}' for usage.`);
    }

    try {
        await command.run({ values: parsed.values, positionals: parsed.positionals, commands });
    } catch (e) {
        logger.error(e.message);
        logger.debug(e.stack);
    }
};

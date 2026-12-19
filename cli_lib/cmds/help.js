import { findCommand } from '../cmd.js';
import * as logger from '../logger.js';

const describeOptions = (options) =>
    Object.entries(options).map(([name, { type, short, description = '' }]) => {
        const flag = (short ? `-${short}, ` : '    ') + `--${name}` + (type === 'string' ? ' <value>' : '');
        return `      ${flag.padEnd(24)}${description}`;
    });

const describe = (command, detailed) => {
    const names = command.alias ? `${command.alias}, ${command.name}` : command.name,
        lines = [`  ${logger.color('magenta', names.padEnd(14))}${command.description}`];

    if (detailed) {
        command.usage.forEach((usage) => lines.push(`      cli ${usage}`));
        if (Object.keys(command.options).length) lines.push(...describeOptions(command.options));
        lines.push('');
    }
    return lines.join('\n');
};

export default {
    description: 'List commands. `cli help <command>` shows its options.',
    options: {
        all: { type: 'boolean', short: 'a', description: 'show options of every command' },
    },

    run: async ({ values, positionals, commands }) => {
        const filter = positionals[0];

        if (filter) {
            const command = findCommand(commands, filter);
            if (!command) throw new Error(`no command '${filter}'. Run 'cli help' to list commands.`);
            logger.log(`usage:\n${describe(command, true)}`);
            return;
        }

        logger.log(
            [
                'usage: cli <command> [options] [--verbose] [--no-color]',
                '',
                'Commands:',
                ...commands.map((command) => describe(command, values.all)),
                '',
                "'cli help <command>' shows a command's options, 'cli help -a' shows all.",
                'Without npm link, run it as: node bin/cli.js <command>',
            ].join('\n')
        );
    },
};

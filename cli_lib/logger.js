import { styleText } from 'node:util';

// styleText already skips colors when output is not a terminal or NO_COLOR is set
const colorsOn = !process.argv.includes('--no-color');

export const color = (style, text) => (colorsOn ? styleText(style, text) : text);

export const log = (...args) => console.log(...args);

export const warn = (message) => console.error(color('yellow', 'warning: ') + message);

// Sets the exit code instead of exiting, so pending output is still written
export const error = (message) => {
    console.error(color('red', 'error: ') + message);
    process.exitCode = 1;
};

// Printed only with --verbose
export const debug = (...args) => {
    if (process.env.CLI_VERBOSE) console.error(color('gray', 'debug:'), ...args);
};

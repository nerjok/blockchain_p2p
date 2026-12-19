#!/usr/bin/env node
// Command-line client for a running p2p node. Run `cli help` for usage.
import { run } from '../cli_lib/cmd.js';

await run(process.argv.slice(2));

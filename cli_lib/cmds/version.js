import fs from 'node:fs';
import path from 'node:path';
import * as logger from '../logger.js';

export default {
    alias: 'v',
    description: 'Show the version.',

    run: async () => {
        const pkgPath = path.join(import.meta.dirname, '..', '..', 'package.json'),
            pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        logger.log(`${pkg.name} ${pkg.version}`);
    },
};

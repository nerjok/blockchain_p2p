import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { secp256k1 } from '@noble/curves/secp256k1.js';

const privateKeyLocation = import.meta.dirname + '/wallet/private_key';

export const initWallet = () => {
    let privateKey;
    if (fs.existsSync(privateKeyLocation)) {
        // padStart: keys saved by older code could be missing leading zeros
        privateKey = fs.readFileSync(privateKeyLocation, 'utf8').trim().padStart(64, '0');
    } else {
        privateKey = generatePrivateKey();
        fs.mkdirSync(path.dirname(privateKeyLocation), { recursive: true });
        fs.writeFileSync(privateKeyLocation, privateKey, { mode: 0o600 }); // owner read/write only
    }

    // Uncompressed public key: "04" + x + y, 130 hex chars
    const publicKey = Buffer.from(secp256k1.getPublicKey(Buffer.from(privateKey, 'hex'), false)).toString('hex');
    return({'privateKeyLocation': privateKeyLocation, 'publicKey': publicKey});
};

const generatePrivateKey = () => {
    return Buffer.from(secp256k1.utils.randomSecretKey()).toString('hex'); // 64 hex chars
};

// Only when run directly (`node wallet.js`), not when imported by p2p.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    console.log(JSON.stringify(initWallet()));
}

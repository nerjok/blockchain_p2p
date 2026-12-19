import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import elliptic from 'elliptic';

const ec = new elliptic.ec('secp256k1'),
    privateKeyLocation = import.meta.dirname + '/wallet/private_key';

export const initWallet = () => {
    let privateKey;
    if (fs.existsSync(privateKeyLocation)) {
        const buffer = fs.readFileSync(privateKeyLocation, 'utf8');
        privateKey = buffer.toString();
    } else {
        privateKey = generatePrivateKey();
        fs.mkdirSync(path.dirname(privateKeyLocation), { recursive: true });
        fs.writeFileSync(privateKeyLocation, privateKey, { mode: 0o600 }); // owner read/write only
    }

    const key = ec.keyFromPrivate(privateKey, 'hex');
    const publicKey = key.getPublic().encode('hex');
    return({'privateKeyLocation': privateKeyLocation, 'publicKey': publicKey});
};

const generatePrivateKey = () => {
    const keyPair = ec.genKeyPair();
    const privateKey = keyPair.getPrivate();
    return privateKey.toString(16, 64); // always 64 hex chars (keeps leading zeros)
};

// Only when run directly (`node wallet.js`), not when imported by p2p.js
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    console.log(JSON.stringify(initWallet()));
}

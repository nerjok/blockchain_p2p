let EC = require('elliptic').ec,
    fs = require('fs'),
    path = require('path');

const ec = new EC('secp256k1'),
    privateKeyLocation = __dirname + '/wallet/private_key';

exports.initWallet = () => {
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

let wallet = this;
let retVal = wallet.initWallet();
console.log(JSON.stringify(retVal));
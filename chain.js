const { Block, BlockHeader } = require("./block.js");
const moment = require("moment"),
  CryptoJS = require("crypto-js"),
  { Level } = require("level"),
  fs = require("fs");

let db;

let createDb = (peerId) => {
  const dir = __dirname + "/db/" + peerId;
  const isNew = !fs.existsSync(dir);
  fs.mkdirSync(dir, { recursive: true });
  db = new Level(dir);
  if (isNew) storeBlock(getGenesisBlock());
};

// Current time as a Unix timestamp in seconds (same as moment().unix())
const now = () => Math.floor(Date.now() / 1000);

const getGenesisBlock = () => {
  const blockHeader = new BlockHeader(
    1,
    null,
    "0x1bc3300000000000000000000000000000000000000000000",
    now(),
  );
  return new Block(blockHeader, 0, null);
};

const getLatestBlock = () => blockchain[blockchain.length - 1];

let storeBlock = (newBlock) => {
  db.put(newBlock.index, JSON.stringify(newBlock))
    .then(() => console.log("--- Inserting block index: " + newBlock.index))
    .catch((err) => console.log("Ooops!", err)); // some kind of I/O error
};

const addBlock = (newBlock) => {
  const prevBlock = getLatestBlock();
  if (
    prevBlock.index < newBlock.index &&
    newBlock.blockHeader.previousBlockHeader ===
      prevBlock.blockHeader.merkleRoot
  ) {
    blockchain.push(newBlock);
    storeBlock(newBlock);
  }
};

const getBlock = (index) => {
  if (blockchain.length - 1 >= index) return blockchain[index];
  else return null;
};

let getDbBlock = (index, res) => {
  db.get(index)
    .then((value) => res.send(value ?? JSON.stringify({ error: "Block not found" })))
    .catch((err) => res.send(JSON.stringify(err)));
};


const blockchain = [getGenesisBlock()];

const generateNextBlock = (txns) => {
  const prevBlock = getLatestBlock(),
    prevMerkleRoot = prevBlock.blockHeader.merkleRoot,
    nextIndex = prevBlock.index + 1,
    nextTime = moment().unix(),
    nextMerkleRoot = CryptoJS.SHA256(1 + prevMerkleRoot + nextTime).toString();

  const blockHeader = new BlockHeader(
    1,
    prevMerkleRoot,
    nextMerkleRoot,
    nextTime,
  );
  const newBlock = new Block(blockHeader, nextIndex, txns);
  blockchain.push(newBlock);
  storeBlock(newBlock);
  return newBlock;
};

module.exports = {
  addBlock,
  getBlock,
  blockchain,
  getLatestBlock,
  generateNextBlock,
  createDb,
  getDbBlock
};

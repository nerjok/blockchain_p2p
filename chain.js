import fs from "node:fs";
import crypto from "node:crypto";
import { Level } from "level";
import { Block, BlockHeader } from "./block.js";

let db;

export const createDb = (peerId) => {
  const dir = import.meta.dirname + "/db/" + peerId;
  const isNew = !fs.existsSync(dir);
  fs.mkdirSync(dir, { recursive: true });
  db = new Level(dir);
  if (isNew) storeBlock(getGenesisBlock());
};

// Current time as a Unix timestamp in seconds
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

export const getLatestBlock = () => blockchain[blockchain.length - 1];

let storeBlock = (newBlock) => {
  db.put(newBlock.index, JSON.stringify(newBlock))
    .then(() => console.log("--- Inserting block index: " + newBlock.index))
    .catch((err) => console.log("Ooops!", err)); // some kind of I/O error
};

export const addBlock = (newBlock) => {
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

export const getBlock = (index) => {
  if (blockchain.length - 1 >= index) return blockchain[index];
  else return null;
};

export const getDbBlock = (index, res) => {
  db.get(index)
    .then((value) => res.send(value ?? JSON.stringify({ error: "Block not found" })))
    .catch((err) => res.send(JSON.stringify(err)));
};


export const blockchain = [getGenesisBlock()];

export const generateNextBlock = (txns) => {
  const prevBlock = getLatestBlock(),
    prevMerkleRoot = prevBlock.blockHeader.merkleRoot,
    nextIndex = prevBlock.index + 1,
    nextTime = now(),
    nextMerkleRoot = crypto.createHash("sha256").update(1 + prevMerkleRoot + nextTime).digest("hex");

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

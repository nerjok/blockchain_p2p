import crypto from "node:crypto";
import Hyperswarm from "hyperswarm";
import getPort, { portNumbers } from "get-port";
import { CronJob } from "cron";
import express from "express";
import bodyParser from "body-parser";
import * as chain from "./chain.js";
import * as wallet from "./wallet.js";

// Channel setup
const peers = {};
let connSeq = 0;
let channel = "myBlockchain";
let registeredMiners = [];
let lastBlockMinedBy = null;

// Peer setup: Hyperswarm creates a keypair; its public key is our peer ID
const swarm = new Hyperswarm();
const myPeerId = swarm.keyPair.publicKey;
console.log("myPeerId: " + myPeerId.toString("hex"));

// Create DB
chain.createDb(myPeerId.toString("hex"));

// Server setup
let initHttpServer = (http_port) => {
  let app = express();
  app.use(bodyParser.json());
  app.get("/blocks", (req, res) => res.send(JSON.stringify(chain.blockchain)));
  app.get("/getBlock", (req, res) => {
    let blockIndex = req.query.index;
    res.send(chain.blockchain[blockIndex]);
  });
  app.get("/getDBBlock", (req, res) => {
    let blockIndex = req.query.index;
    chain.getDbBlock(blockIndex, res);
  });
  app.get("/getWallet", (req, res) => {
    res.send(wallet.initWallet());
  });
  app.listen(http_port, () =>
    console.log("Listening http on port: " + http_port),
  );
};

//Message type
let MessageType = {
  REQUEST_BLOCK: "requestBlock",
  RECEIVE_NEXT_BLOCK: "receiveNextBlock",
  RECEIVE_NEW_BLOCK: "receiveNewBlock",
  REQUEST_ALL_REGISTER_MINERS: "requestAllRegisterMiners",
  REGISTER_MINER: "registerMiner",
};

(async () => {
  // http server: first free port from 8000 up
  const httpPort = await getPort({ port: portNumbers(8000, 8099) });
  initHttpServer(httpPort);

  swarm.on("connection", (conn, info) => {
    const seq = connSeq;
    const peerId = info.publicKey.toString("hex");
    console.log(`Connected #${seq} to peer: ${peerId}`);

    // Without an error listener, a peer dropping the connection crashes the process
    conn.on("error", (err) => console.log(`Connection ${seq} error: ${err.message}`));

    // Then message received from peer
    // TCP is a byte stream: one "data" chunk can hold part of a message or
    // several messages. Every message ends with "\n", so split on that and
    // keep any incomplete tail for the next chunk.
    let received = "";
    conn.on("data", (chunk) => {
      received += chunk.toString();
      const lines = received.split("\n");
      received = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        let message;
        try {
          message = JSON.parse(line);
        } catch (e) {
          console.log("Bad message from " + peerId + ": " + e.message);
          continue;
        }
        handleMessage(message);
      }
    });

    const handleMessage = (message) => {
      console.log("----------- Received Message start -------------");
      console.log(
        "from: " + peerId.toString("hex"),
        "to: " + peerId.toString(message.to),
        "my: " + myPeerId.toString("hex"),
        "type: " + JSON.stringify(message.type),
      );
      console.log("----------- Received Message end -------------");

      // When message received, check the type of message and handle accordingly
      switch (message.type) {
        case MessageType.REQUEST_BLOCK:
          console.log("-----------REQUEST_BLOCK-------------");
          let requestedIndex = JSON.parse(JSON.stringify(message.data)).index;
          let requestedBlock = chain.getBlock(requestedIndex);
          if (requestedBlock)
            writeMessageToPeerToId(
              peerId.toString("hex"),
              MessageType.RECEIVE_NEXT_BLOCK,
              requestedBlock,
            );
          else console.log("No block found @ index: " + requestedIndex);
          console.log("-----------REQUEST_BLOCK-------------");
          break;
        case MessageType.RECEIVE_NEXT_BLOCK:
          console.log("-----------RECEIVE_NEXT_BLOCK-------------");
          chain.addBlock(JSON.parse(JSON.stringify(message.data)));
          console.log(JSON.stringify(chain.blockchain));
          let nextBlockIndex = chain.getLatestBlock().index + 1;
          console.log("-- request next block @ index: " + nextBlockIndex);
          writeMessageToPeers(MessageType.REQUEST_BLOCK, {
            index: nextBlockIndex,
          });
          console.log("-----------RECEIVE_NEXT_BLOCK-------------");
          break;
        case MessageType.RECEIVE_NEW_BLOCK:
          if (
            message.to === myPeerId.toString("hex") &&
            message.from !== myPeerId.toString("hex")
          ) {
            console.log(
              "-----------RECEIVE_NEW_BLOCK------------- " + message.to,
            );
            chain.addBlock(JSON.parse(JSON.stringify(message.data)));
            console.log(JSON.stringify(chain.blockchain));
            console.log(
              "-----------RECEIVE_NEW_BLOCK------------- " + message.to,
            );
          }
          break;
        case MessageType.REQUEST_ALL_REGISTER_MINERS:
          console.log(
            "-----------REQUEST_ALL_REGISTER_MINERS------------- " + message.to,
          );
          writeMessageToPeers(MessageType.REGISTER_MINER, registeredMiners);
          registeredMiners = JSON.parse(JSON.stringify(message.data));
          console.log(
            "-----------REQUEST_ALL_REGISTER_MINERS------------- " + message.to,
          );
          break;
        case MessageType.REGISTER_MINER:
          console.log("-----------REGISTER_MINER------------- " + message.to);
          let miners = JSON.stringify(message.data);
          registeredMiners = JSON.parse(miners);
          console.log(registeredMiners);
          console.log("-----------REGISTER_MINER------------- " + message.to);
          break;
      }
    };

    // Then connection closed with peer
    conn.on("close", () => {
      console.log(`Connection ${seq} closed, peerId: ${peerId}`);
      if (peers[peerId].seq === seq) {
        delete peers[peerId];
        console.log(
          "--- registeredMiners before: " + JSON.stringify(registeredMiners),
        );
        let index = registeredMiners.indexOf(peerId);
        if (index > -1) registeredMiners.splice(index, 1);
        console.log(
          "--- registeredMiners end: " + JSON.stringify(registeredMiners),
        );
      }
    });

    if (!peers[peerId]) {
      peers[peerId] = {};
    }
    peers[peerId].conn = conn;
    peers[peerId].seq = seq;
    connSeq++;
  });

  // The channel name is hashed into a 32-byte topic; peers on the same topic find each other
  const topic = crypto.createHash("sha256").update(channel).digest();
  const discovery = swarm.join(topic, { server: true, client: true });
  await discovery.flushed(); // announced on the DHT
  console.log("Joined channel: " + channel);
})();

// Leave the DHT cleanly on Ctrl+C
process.on("SIGINT", async () => {
  console.log("Shutting down...");
  await swarm.destroy();
  process.exit(0);
});


const writeMessageToPeers = (type, data) => {
  for (let id in peers) {
    console.log("-------- writeMessageToPeers start -------- ");
    console.log("type: " + type + ", to: " + id);
    console.log("-------- writeMessageToPeers end ----------- ");
    sendMessage(id, type, data);
  }
};

const writeMessageToPeerToId = (toId, type, data) => {
  for (let id in peers) {
    if (id === toId) {
      console.log("-------- writeMessageToPeerToId start-------- ");
      console.log("type: " + type + ", to: " + toId);

      console.log("-------- writeMessageToPeerToId end ----------- ");
      sendMessage(id, type, data);
    }
  }
};

const sendMessage = (id, type, data) => {
  peers[id].conn.write(
    JSON.stringify({
      to: id,
      from: myPeerId,
      type: type,
      data: data,
    }) + "\n",
  );
};

// configs
setTimeout(function () {
  writeMessageToPeers(MessageType.REQUEST_ALL_REGISTER_MINERS, null);
}, 5000);

setTimeout(function () {
  writeMessageToPeers(MessageType.REQUEST_BLOCK, {
    index: chain.getLatestBlock().index + 1,
  });
}, 5000);

setTimeout(function () {
  registeredMiners.push(myPeerId.toString("hex"));
  console.log("----------Register my miner --------------");
  console.log(registeredMiners);
  writeMessageToPeers(MessageType.REGISTER_MINER, registeredMiners);
  console.log("---------- Register my miner --------------");
}, 7000);

// Every minute at :30, the next registered miner (round-robin) creates a block
const job = CronJob.from({
  cronTime: "30 * * * * *",
  start: true,
  onTick: () => {
    let index = 0; // first block
    if (lastBlockMinedBy) {
      let newIndex = registeredMiners.indexOf(lastBlockMinedBy);
      index = newIndex + 1 > registeredMiners.length - 1 ? 0 : newIndex + 1;
    }
    lastBlockMinedBy = registeredMiners[index];
    console.log(
      "-- REQUESTING NEW BLOCK FROM: " +
        registeredMiners[index] +
        ", index: " +
        index,
    );
    console.log(JSON.stringify(registeredMiners));

    console.log("[allblocks] ", chain.blockchain.length);
    if (registeredMiners[index] === myPeerId.toString("hex")) {
      console.log("-----------create next block -----------------");
      let newBlock = chain.generateNextBlock(null);
      chain.addBlock(newBlock);
      console.log(JSON.stringify(newBlock));
      writeMessageToPeers(MessageType.RECEIVE_NEW_BLOCK, newBlock);
      console.log(JSON.stringify(chain.blockchain));
      console.log("-----------create next block -----------------");
    }
  },
});

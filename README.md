# p2p blockchain

A small peer-to-peer blockchain for learning how blockchains work. Each node:

- finds other nodes on the network and connects to them directly ([Hyperswarm](https://github.com/holepunchto/hyperswarm))
- keeps a chain of blocks in memory and saves each block to its own database ([LevelDB](https://github.com/Level/level))
- syncs the chain from other nodes when it joins
- takes turns with the other nodes to create a new block every minute
- has a wallet: a secp256k1 key pair, like Bitcoin and Ethereum use
- serves its chain and wallet over HTTP, so you can read them with the included command-line tool

The project builds on the example from Elad Elrom's book *The Blockchain Developer*, updated to current Node.js and libraries.

> This is a learning project, not a secure blockchain. There is no proof of work or consensus. Blocks carry no transactions yet, and their "merkle root" is just a hash of the previous root and the time. The wallet's private key is stored unencrypted.

## Requirements

- Node.js 22 or newer

## Start a node

```bash
npm install
npm start
```

The node prints its peer ID and HTTP port, then joins the `myBlockchain` channel:

```
myPeerId: 3d8a4646...
Listening http on port: 8000
Joined channel: myBlockchain
```

To build a network, start more nodes in other terminals or on other computers. Nodes on the same channel find each other through Hyperswarm's DHT, on your local network and across the internet. Each node on the same machine takes the next free HTTP port: 8000, 8001, 8002, and so on.

Stop a node with Ctrl+C.

### What happens after startup

| When | What the node does |
|---|---|
| On connect | Opens an encrypted connection to each peer it finds |
| After 5 s | Asks peers for their list of miners, and for the next block it doesn't have yet. It keeps asking until it has the whole chain. |
| After 7 s | Adds itself to the list of miners and sends the list to its peers |
| Every minute at :30 | The next miner on the list, taking turns, creates a block and sends it to everyone |

## Command-line tool

The CLI talks to a running node over HTTP. Give the node's HTTP port as the first argument or with `-p`. Without one it uses 8000.

```bash
node bin/cli.js help                    # list commands
node bin/cli.js block --all 8000        # every block in the chain
node bin/cli.js block --get 8000 1      # block 1, from memory
node bin/cli.js block --db 8000 1       # block 1, from the node's database
node bin/cli.js wallet --create 8000    # create or load the wallet and show its public key
```

To use it as `cli` instead of `node bin/cli.js`, run `npm link` once in this folder:

```bash
cli block --all
cli b -g 1          # short form of: block --get 1
cli help block      # options of one command
```

Add `--verbose` to see the URL each command calls, or `--no-color` to turn off colors.

## HTTP API

Each node also answers these requests directly. You can use them from a browser or with `curl`:

| Endpoint | Returns |
|---|---|
| `GET /blocks` | The whole chain |
| `GET /getBlock?index=N` | Block `N` from memory |
| `GET /getDBBlock?index=N` | Block `N` from the database |
| `GET /getWallet` | The wallet's public key and key file location. Creates the wallet on first use. |

## Project layout

| Path | What it is |
|---|---|
| `p2p.js` | The node: networking, message handling, mining schedule and HTTP server |
| `chain.js` | The chain: genesis block, adding and creating blocks, the database |
| `block.js` | `Block` and `BlockHeader` classes |
| `wallet.js` | Creates or loads the wallet key. Run `node wallet.js` to print the public key. |
| `bin/cli.js` | Entry point of the command-line tool |
| `cli_lib/` | CLI code. Each file in `cli_lib/cmds/` is one command. |
| `db/<peer-id>/` | One LevelDB database per node run. Ignored by git. |
| `wallet/private_key` | The wallet's private key. Created on first use. |

## Peer messages

Nodes send each other newline-delimited JSON messages: `{ to, from, type, data }`.

| Type | Meaning |
|---|---|
| `requestBlock` | "Send me block `data.index`" |
| `receiveNextBlock` | Reply to `requestBlock` with the block. The receiver adds it and asks for the next one. |
| `receiveNewBlock` | A freshly created block |
| `requestAllRegisterMiners` | "Send me your list of miners" |
| `registerMiner` | The current list of miners |

## Good to know

- **Every run is a new node.** The peer ID is random on each start, so each run creates a new `db/<peer-id>/` folder. Old ones can be deleted.
- **Pick your own channel name.** Discovery works across the internet, so any node in the world that joins `myBlockchain` joins your network. For a private network, change `channel` in `p2p.js` to something unique.
- **Keep the private key out of git.** `wallet/private_key` holds the private key in plain text. Add `wallet/` to `.gitignore` before pushing this repository anywhere.

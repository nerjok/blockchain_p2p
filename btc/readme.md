Followed by 

https://medium.com/@barrylavides/bitcoin-cli-part-1-running-a-bitcoin-full-node-withdocker-2fe7cf7ad64d


docker run -d --name bitcoind --network bitcoin-net \
  -v ~/Downloads/bitcoin-data:/home/bitcoin/.bitcoin \
  -p 18443:18443 \
  ruimarinho/bitcoin-core \
  -regtest=1 -server=1 -rpcbind=0.0.0.0 -rpcallowip=0.0.0.0/0 -printtoconsole



  docker logs bitcoind | head -20

  docker stop bitcoind


  alias bitcoin-cli='docker run --rm --network bitcoin-net -v ~/Downloads/bitcoin-data:/home/bitcoin/.bitcoin ruimarinho/bitcoin-core bitcoin-cli -regtest -rpcconnect=bitcoind'



  bitcoin-cli createwallet "testwallet"

  bitcoin-cli -rpcwallet=testwallet getnewaddress

  bitcoin-cli loadwallet "testwallet"

  bitcoin-cli -rpcwallet=testwallet getaddressinfo bcrt1q9rszymgmfjrhn8jsx6xgevwv47f6nd90sk35qa

bitcoin-cli -rpcwallet=testwallet dumpwallet "/home/bitcoin/.bitcoin/testwallet-dump.txt"

bitcoin-cli -rpcwallet=testwallet getbalance
#!/bin/bash

if [[ "$1" ]];then
  DNS_NAME=$1
  mkdir -p certs

  if [[ -f certs/server.crt ]];then
    echo "Skipping cert creation".
  else
    echo "Creating nginx certs for DNS name $DNS_NAME"
    # https://letsencrypt.org/docs/certificates-for-localhost/
    # openssl req -x509 -out certs/server.crt -keyout certs/server.key \
    #   -newkey rsa:2048 -nodes -sha256 \
    #   -subj "/CN=$DNS_NAME" -extensions EXT -config <( \
    #   printf "[dn]\nCN=$DNS_NAME\n[req]\ndistinguished_name = dn\n[EXT]\nsubjectAltName=DNS:$DNS_NAME\nkeyUsage=digitalSignature\nextendedKeyUsage=serverAuth")

    # 4096 RSA key
    openssl req -subj "/CN=$DNS_NAME/OU=Department of Corrections and Rehabilitation/O=State of California/L=Sacramento/ST=California/C=US" \
    -days 1825 -nodes -x509 -sha256 -newkey rsa:4096 \
    -keyout certs/server.key -out certs/server.crt


    sudo chmod -R 775 certs
  fi
  exit 0
else
  echo "DNS Doman name is missing. Please pass the name to this script."
  exit 1
fi
#!/bin/bash
echo "."
echo "Stop All Testing Services"
echo "."
# Save curent location
CWD=$(pwd)
# Make sure we're in the frontend folder
if [[ $(pwd) != *"scripts"* ]]; then
  cd scripts
fi
#
# Set env variables to be passed into the docker compose tool
set -o allexport
# Set temporary env filename
svcEnvFile="$(pwd)/temp_env"
# Load variables (containing text-substitution expressions)
. test_env
# Export vars to a file to remove all text-substitution expressions
declare -x | grep -E '*' | sed 's/declare -x //'  >  ${svcEnvFile}
# Replace previous var load with vars containing only values (docker compose needs this)
. ${svcEnvFile}
set +o allexport
#
# Cleanup the keycloak host in for another server
# keycloak_hostname=$(node ./parse_url.js $KEYCLOAK_HOST_URL hostname)
# ./alterhost.sh removehost $keycloak_hostname
#
#
# run docker commands from the root
cd ..
# Stop test services
docker compose --file ./docker-compose.dev.yml down
#
echo "."
echo "All Test services should now be stopped...waiting a few seconds to make sure:"
sleep 4s
echo "."
echo docker ps -a
docker ps -a
#
echo "."
echo "Testing Services stopped"
echo "."
# Remove temp var file
rm ${svcEnvFile}
#
# Return from whence we came
cd "$CWD"
